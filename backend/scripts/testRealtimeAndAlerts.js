/**
 * NexusFlow Week 3 & 4 Verification Test Suite
 * Tests Socket.IO real-time event broadcasting, pipeline execution events,
 * alert cooldown / deduplication, mock SMS dispatching, and webhook delivery.
 */
require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const { io: Client } = require('socket.io-client');
const { connectDB } = require('../config/database');
const app = require('../server');
const socketHandler = require('../sockets/socketHandler');
const alertService = require('../services/alertService');
const ruleEngine = require('../services/ruleEngine');
const Alert = require('../models/Alert');

async function runRealtimeAndAlertsTest() {
  console.log('\n=============================================================');
  console.log('   NEXUSFLOW WEEK 3 & 4: REAL-TIME & ALERTS VERIFICATION     ');
  console.log('=============================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName, details = '') {
    if (condition) {
      console.log(`  ✅ PASS: ${testName} ${details ? '(' + details + ')' : ''}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName} ${details ? '(' + details + ')' : ''}`);
      failed++;
    }
  }

  let server;
  let clientSocket;

  try {
    await connectDB();

    // 1. Setup local test server with Socket.IO
    console.log('[Test 1] Starting HTTP + Socket.IO server on ephemeral port...');
    server = http.createServer(app);
    socketHandler.initSocket(server);

    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;
    console.log(`  Test server listening on port ${port}`);

    // Connect test client
    clientSocket = Client(`http://localhost:${port}`);
    await new Promise((resolve, reject) => {
      clientSocket.on('connect', resolve);
      clientSocket.on('connect_error', reject);
      setTimeout(() => reject(new Error('Socket.IO connection timeout')), 3000);
    });
    assert(clientSocket.connected === true, 'Socket.IO client connected successfully');

    // 2. Test Telemetry Broadcast via Socket.IO
    console.log('\n[Test 2] Testing real-time telemetry broadcast event (telemetry:new)...');
    const telemetryPromise = new Promise((resolve) => {
      clientSocket.on('telemetry:new', (data) => resolve(data));
    });

    ruleEngine.processReading({
      deviceId: 'TURBINE_RT_01',
      temperature: 88.5,
      pressure: 120.0,
      timestamp: new Date().toISOString()
    });

    const receivedTelemetry = await telemetryPromise;
    assert(receivedTelemetry.deviceId === 'TURBINE_RT_01', 'Client received broadcast telemetry reading');
    assert(receivedTelemetry.temperature === 88.5, 'Telemetry values match');

    // 3. Test Alert Cooldown & Deduplication
    console.log('\n[Test 3] Testing Alert Cooldown & Deduplication...');
    alertService.resetCooldowns();

    const actionConfig = {
      actionType: 'SMS Alert',
      target: '+15551234567',
      cooldownMs: 1500 // 1.5 seconds for test
    };

    const alertCtx = {
      workflowId: 'wf_test_101',
      workflowName: 'Turbine Safety Rule',
      deviceId: 'TURBINE_RT_01',
      metric: 'temperature',
      value: 92.0,
      operator: '>',
      threshold: 80
    };

    // First dispatch -> must fire
    const firstDispatch = await alertService.dispatch(actionConfig, alertCtx);
    assert(firstDispatch !== null, 'Initial alert fired successfully');

    // Immediate second dispatch -> must be suppressed by cooldown
    const secondDispatch = await alertService.dispatch(actionConfig, alertCtx);
    assert(secondDispatch === null, 'Consecutive alert within cooldown window was suppressed');

    // Wait for cooldown to expire (1.6s)
    console.log('  Waiting 1.6s for cooldown window to expire...');
    await new Promise(r => setTimeout(r, 1600));

    // Third dispatch -> must fire again
    const thirdDispatch = await alertService.dispatch(actionConfig, alertCtx);
    assert(thirdDispatch !== null, 'Alert fired again after cooldown expired');

    // 4. Test Mock SMS & Webhook dispatching
    console.log('\n[Test 4] Testing Mock SMS and Webhook channels...');
    const smsResult = alertService.dispatchMockSMS('+15559876543', {
      deviceId: 'BOILER_RT_02',
      conditionDescription: 'pressure > 140',
      value: 145
    }, {});
    assert(smsResult.status === 'sent', 'Mock SMS successfully formatted with simulated messageSid');
    assert(smsResult.messageSid.startsWith('SM_'), 'Generated valid message SID structure');

    const webhookResult = await alertService.dispatchWebhook('http://mock.internal/alert', {
      deviceId: 'PUMP_RT_03',
      value: 12.0
    }, {});
    assert(webhookResult.status === 200, 'Mock webhook dispatched with HTTP 200 simulation');

    // 5. Test Live Pipeline Wire Glow / Step Broadcast
    console.log('\n[Test 5] Testing Pipeline Step Broadcast for visual wire glow...');
    const stepPromise = new Promise((resolve) => {
      clientSocket.on('pipeline:step', (data) => resolve(data));
    });

    socketHandler.broadcastPipelineStep({
      workflowId: 'wf_glow_01',
      nodeId: 'node-3',
      value: 85.5,
      conditionMet: true
    });

    const stepData = await stepPromise;
    assert(stepData.nodeId === 'node-3', 'Client received live pipeline step broadcast');
    assert(stepData.conditionMet === true, 'Condition status transmitted for UI wire animation');

    // 6. Test Alert Database Persistence & Status Lifecycle
    console.log('\n[Test 6] Testing Alert Persistence & Lifecycle (active -> acknowledged -> resolved)...');
    const foundAlert = await Alert.findOne({ deviceId: 'TURBINE_RT_01' }).sort({ timestamp: -1 });
    assert(foundAlert !== null, 'Alert was persisted in MongoDB');

    if (foundAlert) {
      foundAlert.status = 'acknowledged';
      await foundAlert.save();
      const ackAlert = await Alert.findById(foundAlert._id);
      assert(ackAlert.status === 'acknowledged', 'Alert updated to acknowledged status');

      ackAlert.status = 'resolved';
      await ackAlert.save();
      const resAlert = await Alert.findById(foundAlert._id);
      assert(resAlert.status === 'resolved', 'Alert updated to resolved status');

      // Clean up test alerts
      await Alert.deleteMany({ deviceId: 'TURBINE_RT_01' });
    }

    console.log('\n=============================================================');
    console.log(`   TEST SUMMARY: ${passed} PASSED, ${failed} FAILED                 `);
    console.log('=============================================================\n');

    if (failed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('\n❌ FATAL TEST ERROR:', err);
    process.exit(1);
  } finally {
    if (clientSocket) clientSocket.disconnect();
    if (server) server.close();
    if (mongoose.connection.readyState === 1) await mongoose.disconnect();
  }
}

runRealtimeAndAlertsTest();
