/**
 * Device Deletion & Cascade Verification Test
 * Validates:
 * 1. Blocking device deletion when used in active/saved workflows.
 * 2. Successful device deletion when not referenced in workflows.
 * 3. Cascade cleanup of related telemetries and alerts.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/database');
const Device = require('../models/Device');
const Workflow = require('../models/Workflow');
const Telemetry = require('../models/Telemetry');
const Alert = require('../models/Alert');
const deviceController = require('../controllers/deviceController');

async function runDeviceDeletionTest() {
  console.log('\n=============================================================');
  console.log('   NEXUSFLOW: DEVICE DELETION & CASCADE VERIFICATION TEST   ');
  console.log('=============================================================\n');

  try {
    await connectDB();

    const testDeviceId = 'DEL_TEST_DEVICE_999';

    // Cleanup any prior test artifacts
    await Device.deleteMany({ deviceId: testDeviceId });
    await Telemetry.deleteMany({ 'metadata.deviceId': testDeviceId });
    await Telemetry.deleteMany({ deviceId: testDeviceId });
    await Alert.deleteMany({ deviceId: testDeviceId });
    await Workflow.deleteMany({ name: 'Device Deletion Test Rule' });

    // Step 1: Create registered device
    console.log('[Step 1] Creating test registered device...');
    const dev = await Device.create({
      deviceId: testDeviceId,
      name: 'Deletion Target Unit',
      type: 'Vibration Sensor',
      location: 'Test Zone Delta',
      status: 'online',
      telemetryCount: 10
    });
    console.log(`  Created device: ${dev.deviceId} (${dev.name})`);

    // Step 2: Create sample telemetry and alerts for this device
    console.log('[Step 2] Ingesting sample telemetries and alerts for device...');
    await Telemetry.create([
      {
        timestamp: new Date(),
        metadata: { deviceId: testDeviceId, deviceType: 'Vibration Sensor' },
        vibration: 8.4,
        temperature: 65.0
      },
      {
        timestamp: new Date(Date.now() - 5000),
        metadata: { deviceId: testDeviceId, deviceType: 'Vibration Sensor' },
        vibration: 9.1,
        temperature: 66.2
      }
    ]);
    await Alert.create({
      deviceId: testDeviceId,
      workflowName: 'Test High Vibration Rule',
      conditionDescription: 'vibration > 8.0',
      value: 8.4,
      threshold: 8.0,
      actionTaken: 'LOG',
      status: 'active',
      timestamp: new Date()
    });

    const telemCountBefore = await Telemetry.countDocuments({ 'metadata.deviceId': testDeviceId });
    const alertCountBefore = await Alert.countDocuments({ deviceId: testDeviceId });
    console.log(`  Telemetry count before: ${telemCountBefore}, Alert count before: ${alertCountBefore}`);

    // Step 3: Create a workflow referencing this device
    console.log('[Step 3] Creating a workflow referencing device in a sensor node...');
    const wf = await Workflow.create({
      name: 'Device Deletion Test Rule',
      nodes: [
        {
          id: 'node-sensor-1',
          type: 'sensor',
          data: { deviceId: testDeviceId, metric: 'vibration' }
        },
        {
          id: 'node-action-1',
          type: 'action',
          data: { actionType: 'email', recipient: 'admin@test.com' }
        }
      ],
      edges: [
        { id: 'e1-2', source: 'node-sensor-1', target: 'node-action-1' }
      ]
    });
    console.log(`  Created workflow ID: ${wf._id} ("${wf.name}") referencing ${testDeviceId}`);

    // Step 4: Attempt deletion while workflow is using the device -> Must be blocked
    console.log('\n[Step 4] Attempting to delete device while referenced in a workflow...');
    let blockedResponse = null;
    const mockRes1 = {
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        blockedResponse = { status: this.statusCode, data };
        return this;
      }
    };

    await deviceController.deleteDevice(
      { params: { deviceId: testDeviceId } },
      mockRes1
    );

    if (blockedResponse.status === 400 && blockedResponse.data.blocked) {
      console.log('  SUCCESS: Device deletion was BLOCKED as expected!');
      console.log(`    HTTP Status: ${blockedResponse.status}`);
      console.log(`    Message: ${blockedResponse.data.message}`);
      console.log(`    Conflicting Workflows: ${blockedResponse.data.conflictingWorkflows.join(', ')}`);
    } else {
      throw new Error(`Device deletion was NOT blocked! Status: ${blockedResponse?.status}, payload: ${JSON.stringify(blockedResponse)}`);
    }

    // Verify device still exists
    const stillExists = await Device.findOne({ deviceId: testDeviceId });
    if (!stillExists) throw new Error('Device was deleted despite being blocked!');
    console.log('  Confirmed: Device remains intact in database.');

    // Step 5: Delete the referencing workflow
    console.log('\n[Step 5] Deleting the referencing workflow...');
    await Workflow.findByIdAndDelete(wf._id);
    console.log('  Workflow deleted.');

    // Step 6: Attempt deletion now that no workflow uses it -> Must succeed with cascade
    console.log('\n[Step 6] Deleting device now that no workflow references it...');
    let successResponse = null;
    const mockRes2 = {
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        successResponse = { status: this.statusCode, data };
        return this;
      }
    };

    await deviceController.deleteDevice(
      { params: { deviceId: testDeviceId } },
      mockRes2
    );

    if (successResponse.status === 200 && successResponse.data.success) {
      console.log('  SUCCESS: Device deleted successfully!');
      console.log(`    HTTP Status: ${successResponse.status}`);
      console.log(`    Deleted telemetries: ${successResponse.data.deletedTelemetries}`);
      console.log(`    Deleted alerts: ${successResponse.data.deletedAlerts}`);
    } else {
      throw new Error(`Device deletion failed: ${JSON.stringify(successResponse)}`);
    }

    // Step 7: Confirm database cleanup
    console.log('\n[Step 7] Verifying database records...');
    const devAfter = await Device.findOne({ deviceId: testDeviceId });
    const telemAfter = await Telemetry.countDocuments({
      $or: [{ 'metadata.deviceId': testDeviceId }, { deviceId: testDeviceId }]
    });
    const alertAfter = await Alert.countDocuments({ deviceId: testDeviceId });

    if (devAfter) throw new Error('Device still exists in MongoDB!');
    if (telemAfter !== 0) throw new Error(`Residual telemetries found: ${telemAfter}`);
    if (alertAfter !== 0) throw new Error(`Residual alerts found: ${alertAfter}`);

    console.log('  SUCCESS: Device, telemetries, and alerts fully purged.');
    console.log('\nAll Device Deletion tests passed!\n');

    process.exit(0);
  } catch (err) {
    console.error('\nTEST FAILED:', err.message);
    process.exit(1);
  }
}

runDeviceDeletionTest();
