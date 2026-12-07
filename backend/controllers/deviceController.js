const Device = require('../models/Device');
const Workflow = require('../models/Workflow');
const Telemetry = require('../models/Telemetry');
const Alert = require('../models/Alert');

/**
 * Get all registered devices
 * GET /api/devices
 */
exports.getDevices = async (req, res) => {
  try {
    const devices = await Device.find().sort({ updatedAt: -1 }).lean();
    return res.json({
      success: true,
      count: devices.length,
      data: devices
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

/**
 * Register or update device
 * POST /api/devices
 */
exports.registerDevice = async (req, res) => {
  try {
    const { deviceId, name, type, location, status } = req.body;
    if (!deviceId || !name) {
      return res.status(400).json({
        success: false,
        error: 'deviceId and name are required'
      });
    }

    const device = await Device.findOneAndUpdate(
      { deviceId },
      {
        deviceId,
        name,
        type: type || 'Turbine Sensor',
        location: location || 'Factory Floor',
        status: status || 'online',
        registeredBy: req.user?.clerkId || 'system'
      },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Device registered / updated successfully',
      data: device
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

/**
 * Get single device by deviceId
 * GET /api/devices/:deviceId
 */
exports.getDeviceById = async (req, res) => {
  try {
    const device = await Device.findOne({ deviceId: req.params.deviceId }).lean();
    if (!device) {
      return res.status(404).json({
        success: false,
        error: 'Device not found'
      });
    }
    return res.json({
      success: true,
      data: device
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

/**
 * Delete a registered device
 * DELETE /api/devices/:deviceId
 * Prevents deletion if the device is currently used in any saved workflow.
 * Cascades deletion to all associated telemetries and alerts.
 */
exports.deleteDevice = async (req, res) => {
  try {
    const { deviceId } = req.params;

    // 1. Verify device exists
    const device = await Device.findOne({ deviceId });
    if (!device) {
      return res.status(404).json({
        success: false,
        error: `Device '${deviceId}' not found`
      });
    }

    // 2. Prevent deletion if device is being used in any workflow
    const allWorkflows = await Workflow.find().select('name nodes').lean();
    const workflowsUsingDevice = allWorkflows.filter(wf =>
      Array.isArray(wf.nodes) && wf.nodes.some(n => n.data && n.data.deviceId === deviceId)
    );

    if (workflowsUsingDevice.length > 0) {
      const workflowNames = workflowsUsingDevice.map(w => `'${w.name}'`).join(', ');
      return res.status(400).json({
        success: false,
        blocked: true,
        error: `Cannot delete device '${deviceId}'. It is currently used in workflow(s): ${workflowNames}. Please remove or reassign the device in those workflows first.`,
        message: `Cannot delete device '${deviceId}'. It is currently used in workflow(s): ${workflowNames}. Please remove or reassign the device in those workflows first.`,
        conflictingWorkflows: workflowsUsingDevice.map(w => w.name)
      });
    }

    // 3. Delete the registered device
    await Device.deleteOne({ deviceId });

    // 4. Delete all associated telemetry readings
    const telemetryDeleteResult = await Telemetry.deleteMany({
      $or: [
        { 'metadata.deviceId': deviceId },
        { deviceId: deviceId }
      ]
    });

    // 5. Delete all associated alerts
    const alertDeleteResult = await Alert.deleteMany({ deviceId: deviceId });

    return res.status(200).json({
      success: true,
      message: `Device '${deviceId}' was deleted successfully along with ${telemetryDeleteResult.deletedCount} telemetry records and ${alertDeleteResult.deletedCount} alerts.`,
      deletedCount: {
        device: 1,
        telemetries: telemetryDeleteResult.deletedCount,
        alerts: alertDeleteResult.deletedCount
      },
      deletedTelemetries: telemetryDeleteResult.deletedCount,
      deletedAlerts: alertDeleteResult.deletedCount
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
