# NexusFlow - Backend

NexusFlow's backend serves as the high-throughput ingestion and reactive stream-processing engine for industrial IoT telemetry.
- **Week 1**: Ingestion API, device registry, and storage in **MongoDB Time-Series Collections**.
- **Week 2**: Visual graph parsing, DAG cycle detection, and dynamic **RxJS Stream Pipeline Compilation** (`Sensor` &rarr; `Filter / Math` &rarr; `Condition` &rarr; `Action`).
- **Week 3**: **Real-Time Execution** via WebSockets (Socket.IO), streaming incoming telemetry into active RxJS pipelines and broadcasting live updates to connected frontends.
- **Week 4**: **Alerts & Final Polish**: Webhook integration, Mock SMS dispatching, cooldown deduplication, and pipeline execution step broadcasting for glowing wire visual feedback.

---

## 🛠️ Architecture & Tech Stack

- **Runtime**: Node.js (v18+)
- **API Framework**: Express.js & Node.js HTTP server
- **Database**: MongoDB (v6.0+) with **native Time-Series Collections** (`telemetries`)
- **Real-Time Communication**: Socket.IO (bidirectional WebSocket server)
- **Reactive Stream Engine**: RxJS (`Subject`, `filter`, `map`, `scan`, `tap`)
- **Graph Compilation**: Topological Sorting (Kahn's Algorithm) & DAG cycle detection
- **Alert Dispatching**: Cooldown management, Mock SMS formatting, and Axios HTTP Webhook posting
- **Simulation**: Configurable multi-device mock IoT simulator (`simulator/mockSensor.js`)

---

## 📁 Project Structure

```
backend/
├── config/
│   └── database.js             # MongoDB connection & Time-Series collection initializer
├── controllers/
│   ├── telemetryController.js  # Ingestion, batch writes, queries & pipeline streaming
│   ├── deviceController.js     # Device registry & status tracking
│   ├── workflowController.js   # Graph validation, test compilation & CRUD
│   ├── alertController.js      # Alert history, acknowledge, resolve, and webhook test
│   └── userController.js       # User profile sync & Admin RBAC role/status management
├── middleware/
│   └── authMiddleware.js       # @clerk/express JWT auth, RBAC guards & device x-api-key check
├── models/
│   ├── Telemetry.js            # Mongoose Time-Series schema (timeField: timestamp, metaField: metadata)
│   ├── Device.js               # IoT device registry schema
│   ├── Workflow.js             # Serialized workflow schema (nodes, edges, isActive, createdBy)
│   ├── Alert.js                # Dispatched alert log schema
│   └── User.js                 # Clerk-synced user profile & RBAC role schema
├── routes/
│   ├── telemetryRoutes.js      # /api/telemetry routes
│   ├── deviceRoutes.js         # /api/devices routes
│   ├── workflowRoutes.js       # /api/workflows routes
│   ├── alertRoutes.js          # /api/alerts routes
│   └── userRoutes.js           # /api/users routes
├── scripts/
│   ├── testAuth.js             # Clerk authentication, user provisioning & RBAC test suite
│   ├── testDeviceDeletion.js   # Device deletion protection & cascade purge tests
│   ├── testRealtimeAndAlerts.js # Week 3 & 4: Socket.IO, cooldown, SMS & Webhook tests
│   ├── testCompiler.js         # Week 2: Graph parser & RxJS compilation test suite
│   ├── testStorage.js          # Week 1: Automated storage verification script
│   └── benchmarkIngestion.js   # Mid-Project: 5,000 writes/sec benchmark tool
├── services/
│   ├── streamCompiler.js       # Graph validation, DAG sorting & RxJS pipeline compiler
│   ├── ruleEngine.js           # Central active pipeline manager & telemetry dispatcher
│   └── alertService.js         # Cooldown deduplication, mock SMS & webhook dispatcher
├── simulator/
│   └── mockSensor.js           # Configurable IoT device simulator (with x-api-key header)
├── sockets/
│   └── socketHandler.js        # Authenticated Socket.IO server & event broadcaster
├── .env.example                # Environment variables template
├── package.json                # Backend dependencies and scripts
└── server.js                   # Express + Socket.IO server entrypoint
```

---

## ⚙️ Environment Variables

Create a `.env` file in the `backend/` directory:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/nexusflow
NODE_ENV=development
CLERK_PUBLISHABLE_KEY=pk_test_your_publishable_key
CLERK_SECRET_KEY=sk_test_your_secret_key
INGESTION_API_KEY=nexusflow-device-ingest-key-2026
```

---

## 📡 REST API Reference

### 1. Telemetry Ingestion (Week 1)
- **`POST /api/telemetry`**: Ingest a single reading, persist to Time-Series, and feed to active RxJS pipelines.
- **`POST /api/telemetry/batch`**: Bulk write ingestion using `insertMany`.
- **`GET /api/telemetry`**: Query historical telemetry (`deviceId`, date range, `limit`, `sort`).
- **`GET /api/telemetry/latest`**: Retrieve the most recent reading for each device.
- **`GET /api/telemetry/stats`**: Get collection stats (count, active devices, storage engine).

### 2. Logic Engine & Workflows (Week 2)
- **`POST /api/workflows/validate`**: Validates a visual graph JSON without saving. Verifies DAG cycle freedom using Kahn's algorithm.
- **`POST /api/workflows/compile-test`**: Compiles an RxJS pipeline and runs mock sensor readings through it, returning step-by-step traces and triggered alerts.
- **`GET /api/workflows`**: List all saved workflows.
- **`POST /api/workflows`**: Create and deploy a new workflow.
- **`GET /api/workflows/:id`**: Get workflow details by ID.
- **`PUT /api/workflows/:id`**: Update workflow and reload in the rule engine.
- **`DELETE /api/workflows/:id`**: Delete workflow and unregister its pipeline.
- **`PATCH /api/workflows/:id/toggle`**: Toggle active/inactive deployment state.
- **`GET /api/workflows/engine/status`**: View all currently deployed pipelines and execution metrics.

### 3. Alerts & Notifications (Week 3 & 4)
- **`GET /api/alerts`**: Query alerts (`deviceId`, `workflowId`, `status`, `limit`).
- **`PATCH /api/alerts/:id/acknowledge`**: Mark alert as acknowledged.
- **`PATCH /api/alerts/:id/resolve`**: Mark alert as resolved.
- **`DELETE /api/alerts/:id`**: Remove an alert record.
- **`POST /api/alerts/test-webhook`**: Test external webhook delivery (`target`, `samplePayload`).

### 4. Device Management & Deletion Protection
- **`GET /api/devices`**: List all registered IoT devices.
- **`POST /api/devices`**: Register or update an IoT device.
- **`DELETE /api/devices/:deviceId`**: Safely delete a registered device.
  - **Workflow Protection**: Prevents deletion if the device is referenced in any active or saved workflow, returning `400 Bad Request` with the conflicting workflow names.
  - **Cascade Cleanup**: When safe to delete, automatically purges the device record and all associated records from both the `telemetries` (Time-Series) and `alerts` collections.

### 5. Authentication & User Management (Clerk SDK + RBAC)
- **`GET /api/users/me`**: *(Authenticated)* Syncs the Clerk user into MongoDB (`User` collection) and returns profile + RBAC permissions. First user provisioned automatically receives `admin`.
- **`GET /api/users`**: *(Admin only)* List all registered users and their assigned roles/status.
- **`PATCH /api/users/:id/role`**: *(Admin only)* Update a user's RBAC role (`admin`, `operator`, `viewer`) in MongoDB and sync to Clerk `publicMetadata`.
- **`PATCH /api/users/:id/status`**: *(Admin only)* Activate or deactivate a user account.

All `/api/telemetry`, `/api/devices`, `/api/workflows`, `/api/alerts`, and `/api/users` routes enforce `@clerk/express` JWT verification (`clerkMiddleware` + `getAuth`) and role checks, while `POST /api/telemetry` & `POST /api/telemetry/batch` also accept headless device `x-api-key` headers matching `INGESTION_API_KEY`. Socket.IO connections verify Clerk JWTs during the WebSocket handshake when Clerk keys are configured.

---

## 🔌 Socket.IO Real-Time Events (Week 3 & 4)

Connected WebSocket clients (`ws://localhost:5000`) receive the following real-time events:

| Event | Direction | Description | Payload |
|-------|-----------|-------------|---------|
| `telemetry:new` | Server &rarr; Client | Broadcast on every ingested sensor reading | `{ deviceId, temperature, pressure, vibration, timestamp }` |
| `alert:new` | Server &rarr; Client | Emitted when condition evaluates to true | `{ deviceId, value, threshold, conditionDescription, actionTaken, timestamp }` |
| `pipeline:step` | Server &rarr; Client | Emitted at each node transformation step (used for glowing wires) | `{ workflowId, nodeId, value, conditionMet, timestamp }` |
| `engine:status` | Server &rarr; Client | Emitted when workflows are deployed or toggled | `{ activeWorkflowsCount, activeWorkflows, stats }` |

---

## 🧪 Steps Needed to Test the Week 1 Implementation

1. **Verify MongoDB is running**:
   ```powershell
   Get-Service -Name MongoDB
   ```
2. **Run storage verification**:
   ```powershell
   cd backend
   npm run test:storage
   ```
3. **Start Express server**:
   ```powershell
   npm run dev
   ```
4. **Run IoT mock sensor simulator**:
   ```powershell
   npm run simulate
   ```

---

## 🧪 Steps Needed to Test the Week 2 Implementation

1. **Run compiler & graph validation tests**:
   ```powershell
   cd backend
   npm run test:compiler
   ```
   *Validates 17 automated checks across DAG cycle detection, topological sorting, and RxJS compilation.*
2. **Run mid-project review benchmark**:
   ```powershell
   npm run benchmark
   ```
   *Demonstrates 5,000+ writes/sec on native MongoDB Time-Series collections.*

---

## 🧪 Steps Needed to Test the Week 3 and Week 4 Requirements

Follow these steps to thoroughly test the Week 3 & 4 Real-Time Execution, WebSocket streaming, and Alert system:

### Step 1: Run the Dedicated Real-Time & Alerts Test Suite
Execute the automated test script:
```powershell
cd backend
npm run test:realtime
```
**What this validates**:
- **Socket.IO Connectivity**: Starts ephemeral HTTP + WebSocket server and confirms client connection.
- **Real-Time Telemetry Event**: Emits telemetry reading through `ruleEngine.processReading(...)` and verifies receipt of `telemetry:new`.
- **Alert Cooldown & Deduplication**: Dispatches an alert, verifies consecutive alerts within the cooldown window are suppressed, waits for the cooldown to expire, and verifies the subsequent alert is dispatched.
- **Mock SMS & Webhook Dispatching**: Tests messageSid generation and webhook HTTP POST delivery.
- **Wire Glow Pipeline Step Event**: Emits a `pipeline:step` event and verifies the client receives `conditionMet` for visual UI feedback.
- **Alert Lifecycle Management**: Tests database persistence and status transitions (`active` &rarr; `acknowledged` &rarr; `resolved`).

**Expected Result**: `TEST SUMMARY: 14 PASSED, 0 FAILED`.

### Step 2: Test End-to-End Test Suite (All Modules Combined)
Run the master test script covering storage, compiler, real-time & alerts, and device deletion in one command:
```powershell
npm test
```
**Expected Result**: All 4 test suites pass completely (`testCompiler.js`, `testStorage.js`, `testRealtimeAndAlerts.js`, and `testDeviceDeletion.js`).

### Step 3: Test Real-Time Telemetry and Alerting with the Server Running
1. Start the backend server:
   ```powershell
   npm run dev
   ```
   *Notice the console logs: `WebSocket Server : ws://localhost:5000`.*
2. Start the mock sensor in another terminal:
   ```powershell
   npm run simulate --interval 500
   ```
3. Test the Alert API via HTTP:
   ```powershell
   # Query active alerts
   Invoke-RestMethod -Uri "http://localhost:5000/api/alerts?status=active" -Method Get

   # Test external webhook dispatcher
   $webhookTest = @{
       target = "https://httpbin.org/post"
       samplePayload = @{
           deviceId = "TURBINE_001"
           conditionDescription = "temperature > 80"
           value = 88.5
           threshold = 80
       }
   } | ConvertTo-Json

   Invoke-RestMethod -Uri "http://localhost:5000/api/alerts/test-webhook" -Method Post -Body $webhookTest -ContentType "application/json"
   ```

### Step 4: Test Device Deletion & Workflow Protection
1. **Automated Verification**:
   ```powershell
   npm run test:device-deletion
   ```
   *Validates that:*
   - Attempting to delete a device used in an existing workflow returns HTTP 400 with a descriptive error naming the conflicting workflow.
   - Deleting an unreferenced device succeeds with HTTP 200.
   - Associated telemetry and alert records are cascaded and permanently purged from MongoDB.

2. **Manual REST Verification**:
   ```powershell
   # Attempt to delete TURBINE_001 (used in active workflow) -> Returns 400 Bad Request
   Invoke-RestMethod -Uri "http://localhost:5000/api/devices/TURBINE_001" -Method Delete
   ```

### Step 5: Test Clerk Authentication & Role-Based Access Control (RBAC)
1. **Configure Clerk Keys in `backend/.env`**:
   ```env
   CLERK_PUBLISHABLE_KEY=pk_test_...
   CLERK_SECRET_KEY=sk_test_...
   INGESTION_API_KEY=nexusflow-device-ingest-key-2026
   ```
2. **Run Automated Auth & RBAC Verification Suite**:
   ```powershell
   npm run test:auth
   ```
   **Expected Result**: `TEST SUMMARY: 21 PASSED, 0 FAILED`.
   *Validates:*
   - HTTP `503` guard if Clerk keys are unconfigured and HTTP `401` on unauthenticated calls.
   - First-user `admin` auto-provisioning & subsequent `viewer` role assignment in MongoDB `users` collection.
   - Strict `admin` / `operator` / `viewer` RBAC permissions across Devices, Workflows (including operator ownership checks on delete), Alerts, and Users.
   - Deactivated user blocking (`403`) and IoT device `x-api-key` ingestion authentication.
3. **Verify Protected API with `Invoke-RestMethod`**:
   ```powershell
   # Unauthenticated request returns 401 Unauthorized
   Invoke-RestMethod -Uri "http://localhost:5000/api/devices" -Method Get

   # Device simulator ingestion using x-api-key succeeds
   $body = @{ deviceId = "TURBINE_001"; temperature = 82.4 } | ConvertTo-Json
   Invoke-RestMethod -Uri "http://localhost:5000/api/telemetry" -Method Post -Headers @{ "x-api-key" = "nexusflow-device-ingest-key-2026" } -Body $body -ContentType "application/json"
   ```
