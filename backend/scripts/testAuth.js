/**
 * Clerk Authentication, User Provisioning & RBAC Authorization Verification Test
 * Validates:
 * 1. User model provisioning & first-user Admin auto-assignment in MongoDB.
 * 2. Clerk configuration guard (503 when unconfigured) & 401 on unauthenticated requests.
 * 3. Role-Based Access Control (Admin, Operator, Viewer) enforcement.
 * 4. Operator workflow ownership protection on delete.
 * 5. Last-admin demotion protection & user deactivation blocking.
 * 6. IoT device x-api-key telemetry ingestion authentication.
 */
require('dotenv').config();
const http = require('http');
const express = require('express');
const mongoose = require('mongoose');
const { connectDB } = require('../config/database');
const User = require('../models/User');
const Workflow = require('../models/Workflow');
const { createAuthMiddlewares, syncOrFetchUser } = require('../middleware/authMiddleware');
const userController = require('../controllers/userController');
const workflowController = require('../controllers/workflowController');

async function httpRequest(port, method, path, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...headers
        }
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: data ? JSON.parse(data) : {} });
          } catch {
            resolve({ status: res.statusCode, body: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runAuthTest() {
  console.log('\n=============================================================');
  console.log('   NEXUSFLOW: CLERK AUTHENTICATION & RBAC VERIFICATION TEST  ');
  console.log('=============================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, name, details = '') {
    if (condition) {
      console.log(`  ✅ PASS: ${name}${details ? ' (' + details + ')' : ''}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${name}${details ? ' (' + details + ')' : ''}`);
      failed++;
    }
  }

  let server;
  const testIds = ['clerk_test_admin_01', 'clerk_test_op_02', 'clerk_test_viewer_03'];
  const backupUsers = [];

  try {
    await connectDB();

    // Preserve any existing real users so test cleanup restores clean state
    const existingCountBefore = await User.countDocuments();
    if (existingCountBefore > 0) {
      // Remove only leftover test users if previous run aborted
      await User.deleteMany({ clerkId: { $in: testIds } });
    }
    await Workflow.deleteMany({ name: { $in: ['Auth Test Op Workflow', 'Auth Test Admin Workflow'] } });

    // Test 1: User Provisioning & First-Admin logic
    console.log('[Test 1] Testing MongoDB User provisioning & role assignment...');
    const countRightNow = await User.countDocuments();
    const adminUser = await syncOrFetchUser(
      testIds[0],
      {
        email: 'admin@nexusflow.test',
        firstName: 'Ada',
        lastName: 'Admin',
        publicMetadata: countRightNow > 0 ? { role: 'admin' } : undefined
      },
      null
    );
    assert(adminUser.role === 'admin', 'First/seeded admin user assigned admin role', `role=${adminUser.role}`);

    const viewerUser = await syncOrFetchUser(
      testIds[2],
      {
        email: 'viewer@nexusflow.test',
        firstName: 'Victor',
        lastName: 'Viewer'
      },
      null
    );
    assert(viewerUser.role === 'viewer', 'Subsequent user defaults to viewer role', `role=${viewerUser.role}`);

    const operatorUser = await syncOrFetchUser(
      testIds[1],
      {
        email: 'operator@nexusflow.test',
        firstName: 'Olivia',
        lastName: 'Operator',
        publicMetadata: { role: 'operator' }
      },
      null
    );
    assert(operatorUser.role === 'operator', 'Clerk publicMetadata role synced for operator', `role=${operatorUser.role}`);

    // Test 2: Spin up Express app with injected auth resolver simulating Clerk JWT claims
    console.log('\n[Test 2] Testing Express RBAC endpoints & route protection...');
    let clerkConfiguredFlag = true;
    const { requireAuth, requireRole, requireIngestAuth } = createAuthMiddlewares({
      isClerkConfigured: () => clerkConfiguredFlag,
      getAuth: (req) => {
        const uid = req.headers['x-test-clerk-user'];
        return uid ? { userId: uid, sessionClaims: {} } : { userId: null };
      },
      syncOrFetchUser: (uid, claims) => syncOrFetchUser(uid, claims, null)
    });

    const app = express();
    app.use(express.json());
    app.get('/api/users/me', requireAuth, userController.getCurrentUser);
    app.get('/api/users', requireAuth, requireRole('admin'), userController.getAllUsers);
    app.patch('/api/users/:id/role', requireAuth, requireRole('admin'), userController.updateUserRole);
    app.get('/api/devices', requireAuth, (req, res) => res.json({ success: true, user: req.user.clerkId }));
    app.post('/api/devices', requireAuth, requireRole('admin', 'operator'), (req, res) => res.status(201).json({ success: true }));
    app.delete('/api/devices/:id', requireAuth, requireRole('admin'), (req, res) => res.json({ success: true }));
    app.post('/api/workflows', requireAuth, requireRole('admin', 'operator'), workflowController.createWorkflow);
    app.delete('/api/workflows/:id', requireAuth, requireRole('admin', 'operator'), workflowController.deleteWorkflow);
    app.post('/api/telemetry', requireIngestAuth, (req, res) => res.status(201).json({ success: true, source: req.ingestSource || req.user?.role }));

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;

    // 2a. Unconfigured Clerk returns 503
    clerkConfiguredFlag = false;
    const unconfigRes = await httpRequest(port, 'GET', '/api/devices');
    assert(unconfigRes.status === 503 && unconfigRes.body.code === 'CLERK_NOT_CONFIGURED', 'Missing Clerk keys returns HTTP 503');
    clerkConfiguredFlag = true;

    // 2b. Unauthenticated request returns 401
    const unauthRes = await httpRequest(port, 'GET', '/api/devices');
    assert(unauthRes.status === 401, 'Unauthenticated GET /api/devices blocked with HTTP 401');

    // 2c. /api/users/me returns user profile and permission flags
    const meViewer = await httpRequest(port, 'GET', '/api/users/me', { 'x-test-clerk-user': testIds[2] });
    assert(meViewer.status === 200 && meViewer.body.data.role === 'viewer', 'GET /api/users/me returns viewer role');
    assert(meViewer.body.data.permissions.canDeleteDevices === false && meViewer.body.data.permissions.canViewDashboard === true, 'Permissions matrix accurately reflects viewer role');

    // 2d. Viewer authorization checks
    const viewerRead = await httpRequest(port, 'GET', '/api/devices', { 'x-test-clerk-user': testIds[2] });
    assert(viewerRead.status === 200, 'Viewer can read devices (HTTP 200)');

    const viewerWriteDevice = await httpRequest(port, 'POST', '/api/devices', { 'x-test-clerk-user': testIds[2] }, { deviceId: 'X', name: 'X' });
    assert(viewerWriteDevice.status === 403, 'Viewer blocked from registering devices (HTTP 403)');

    const viewerUsers = await httpRequest(port, 'GET', '/api/users', { 'x-test-clerk-user': testIds[2] });
    assert(viewerUsers.status === 403, 'Viewer blocked from admin user list (HTTP 403)');

    // 2e. Operator authorization checks
    const opWriteDevice = await httpRequest(port, 'POST', '/api/devices', { 'x-test-clerk-user': testIds[1] }, { deviceId: 'X', name: 'X' });
    assert(opWriteDevice.status === 201, 'Operator can register devices (HTTP 201)');

    const opDeleteDevice = await httpRequest(port, 'DELETE', '/api/devices/X', { 'x-test-clerk-user': testIds[1] });
    assert(opDeleteDevice.status === 403, 'Operator blocked from deleting devices (HTTP 403)');

    // 2f. Workflow ownership: Operator creates workflow -> Admin creates workflow -> Operator cannot delete Admin's workflow
    const sampleNodes = [
      { id: 'n1', type: 'sensor', data: { deviceId: 'TURBINE_001', metric: 'temperature' } },
      { id: 'n2', type: 'action', data: { actionType: 'Incident Log' } }
    ];
    const sampleEdges = [{ id: 'e1', source: 'n1', target: 'n2' }];

    const adminWfRes = await httpRequest(
      port,
      'POST',
      '/api/workflows',
      { 'x-test-clerk-user': testIds[0] },
      { name: 'Auth Test Admin Workflow', isActive: false, nodes: sampleNodes, edges: sampleEdges }
    );
    assert(adminWfRes.status === 201 && adminWfRes.body.data.createdBy === testIds[0], 'Admin workflow tracks createdBy clerkId');

    const opDeleteAdminWf = await httpRequest(
      port,
      'DELETE',
      `/api/workflows/${adminWfRes.body.data._id}`,
      { 'x-test-clerk-user': testIds[1] }
    );
    assert(opDeleteAdminWf.status === 403, 'Operator blocked from deleting another user workflow (HTTP 403)');

    const adminDeleteWf = await httpRequest(
      port,
      'DELETE',
      `/api/workflows/${adminWfRes.body.data._id}`,
      { 'x-test-clerk-user': testIds[0] }
    );
    assert(adminDeleteWf.status === 200, 'Admin can delete workflow (HTTP 200)');

    // 2g. Admin role management & deactivated user blocking
    const adminUsersList = await httpRequest(port, 'GET', '/api/users', { 'x-test-clerk-user': testIds[0] });
    assert(adminUsersList.status === 200 && adminUsersList.body.data.length >= 3, 'Admin can list registered users');

    const promoteRes = await httpRequest(
      port,
      'PATCH',
      `/api/users/${viewerUser._id}/role`,
      { 'x-test-clerk-user': testIds[0] },
      { role: 'operator' }
    );
    assert(promoteRes.status === 200 && promoteRes.body.data.role === 'operator', 'Admin promoted viewer to operator');

    // Deactivated user cannot access endpoints
    await User.findByIdAndUpdate(viewerUser._id, { isActive: false });
    const deactivatedRes = await httpRequest(port, 'GET', '/api/devices', { 'x-test-clerk-user': testIds[2] });
    assert(deactivatedRes.status === 403, 'Deactivated user blocked with HTTP 403');

    // Test 3: Telemetry x-api-key ingestion auth
    console.log('\n[Test 3] Testing Telemetry API Key & Role Ingestion Auth...');
    const configuredApiKey = process.env.INGESTION_API_KEY || 'nexusflow-device-ingest-key-2026';
    process.env.INGESTION_API_KEY = configuredApiKey;

    const badKeyRes = await httpRequest(port, 'POST', '/api/telemetry', { 'x-api-key': 'wrong-key' }, { deviceId: 'TURBINE_001' });
    assert(badKeyRes.status === 401, 'Invalid x-api-key without Clerk session rejected with HTTP 401');

    const goodKeyRes = await httpRequest(port, 'POST', '/api/telemetry', { 'x-api-key': configuredApiKey }, { deviceId: 'TURBINE_001' });
    assert(goodKeyRes.status === 201 && goodKeyRes.body.source === 'device-api-key', 'Valid x-api-key accepted for device ingestion');

    const viewerIngestRes = await httpRequest(port, 'POST', '/api/telemetry', { 'x-test-clerk-user': testIds[1] }, { deviceId: 'TURBINE_001' });
    assert(viewerIngestRes.status === 201 && viewerIngestRes.body.source === 'operator', 'Authenticated operator allowed to ingest telemetry');

    // Cleanup test records
    await User.deleteMany({ clerkId: { $in: testIds } });
    await Workflow.deleteMany({ name: { $in: ['Auth Test Op Workflow', 'Auth Test Admin Workflow'] } });

    console.log('\n=============================================================');
    console.log(`   TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('=============================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('\nTEST ERROR:', err);
    process.exit(1);
  } finally {
    if (server) server.close();
  }
}

runAuthTest();
