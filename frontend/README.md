# NexusFlow - Frontend

NexusFlow's frontend provides an intuitive drag-and-drop workflow canvas and real-time operations dashboard for industrial IoT telemetry and rule execution.
- **Week 1**: Visual React Flow canvas, node palette, draggable blocks, and telemetry storage explorer.
- **Week 2**: Custom Data Source, Math Operation, and Action Trigger nodes, graph JSON serialization, live backend DAG validation, interactive simulation runner, and cloud workflow saving/loading.
- **Week 3**: **Real-Time Execution Dashboard** with **Recharts** live time-series streaming, Socket.IO client, and live sensor tickers.
- **Week 4**: **Visual Execution Feedback**: Glowing animated connection wires when data traverses nodes, Device Fleet manager, Alert History audit log, and webhook testing tool.

---

## 🛠️ Tech Stack

- **Framework**: React 18+
- **Build Tool**: Vite 6+
- **Authentication & RBAC**: Clerk (`@clerk/clerk-react`)
- **Visual Graph Builder**: React Flow (`reactflow` 11.11+)
- **Charts & Visualization**: Recharts (ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid)
- **Live Communication**: Socket.IO Client (`socket.io-client` 4.8+)
- **Icons**: Lucide React
- **HTTP Client**: Axios (configured with Vite `/api` proxy to backend)
- **Styling**: Industrial Dark Theme CSS with reactive SVG handles and CSS glow drop-shadow filters

---

## 📁 Project Structure

```
frontend/
├── public/
├── src/
│   ├── components/
│   │   ├── Navbar.jsx               # Navigation bar across screens, role badge, Clerk UserButton & WebSocket badge
│   │   ├── Sidebar.jsx              # Draggable node palette with 5 node categories
│   │   └── CustomNodes/
│   │       ├── SensorNode.jsx       # Data Source node (Turbine, Boiler, Motor)
│   │       ├── FilterNode.jsx       # Stream filter node (Moving Average sliding window)
│   │       ├── MathNode.jsx         # Math operation node (Multiply, Add, Offset, Divide)
│   │       ├── ConditionNode.jsx    # Logical condition node (>, >=, <, <=, ==)
│   │       └── ActionNode.jsx       # Action trigger node (SMS Alert, Webhook, Incident Log)
│   ├── context/
│   │   └── AuthContext.jsx          # Clerk session & MongoDB RBAC role/permissions provider
│   ├── pages/
│   │   ├── AuthPage.jsx             # Clerk Sign-In / Sign-Up portal
│   │   ├── AccessControl.jsx        # Admin-only User & Role Management panel
│   │   ├── ClerkSetupNotice.jsx     # Setup guide shown if Clerk key is not configured yet
│   │   ├── Dashboard.jsx            # Week 3: Real-time Recharts dashboard, live feeds & KPI cards
│   │   ├── WorkflowBuilder.jsx      # Week 4: Canvas with glowing wires visual execution feedback
│   │   ├── Devices.jsx              # Device Fleet management & registration
│   │   ├── Telemetry.jsx            # Live telemetry storage & ingestion explorer
│   │   └── Alerts.jsx               # Alert History, acknowledge/resolve lifecycle & webhook tester
│   ├── services/
│   │   ├── api.js                   # API client with Clerk Bearer token interceptor
│   │   └── socket.js                # Socket.IO client with Clerk JWT auth handshake
│   ├── App.jsx                      # Auth-gated app shell (SignedIn / SignedOut) & view router
│   ├── index.css                    # Design system & dark theme overrides
│   └── main.jsx                     # Vite React entrypoint with ClerkProvider
├── index.html                       # HTML template
├── package.json                     # Frontend dependencies
└── vite.config.js                   # Vite config with backend API proxy
```

---

## 🖥️ Application Screens

1. **Live Dashboard (`Dashboard.jsx`)**:
   - High-level KPIs: Active IoT Devices, RxJS Active Pipelines, Active Alerts, and Total Ingested Readings.
   - Interactive live **Recharts** stream: Multi-device temperature, pressure, vibration, and humidity lines auto-scrolling smoothly as readings arrive over WebSockets.
   - Live Active Alerts drawer with 1-click **Acknowledge** action.
   - Live Telemetry Ingestion Activity scrolling table.
2. **Visual Workflow Builder (`WorkflowBuilder.jsx`)**:
   - Drag-and-drop node canvas with MiniMap, Controls, and background grid.
   - **Registered Devices Dropdown**: When modifying a Sensor node's Device ID in the Node Inspector, only registered devices are displayed in the selection dropdown, preventing typos and orphaned node bindings.
   - **Week 4 Glowing Connection Wires**: Edges visibly pulse and glow when data flows through them or when conditions are breached. Includes a **"Glow Wires"** manual pulse button for instant demonstration.
   - **Delete Saved Workflows**: Each workflow in the "Saved Workflows in MongoDB" modal has a **Delete** button that permanently removes it from the database and automatically undeploys it from the rule engine (decreasing `activeWorkflowsCount` instantly).
   - Backend DAG validation (**"Validate Graph"**) checking for acyclic structure and topological order.
   - In-browser interactive RxJS simulation runner (**"Run Simulation"**).
   - Cloud save and load from MongoDB.
   - Bidirectional JSON import and export.
3. **Device Fleet (`Devices.jsx`)**:
   - Grid of registered IoT sensors, online/standby status, and latest readings (Temp, Pressure, Vibration).
   - "Register New IoT Device" modal dialog.
   - **Safe Device Deletion**: Each device card features a Delete button with confirmation. Deletion is automatically prevented if the device is active in any workflow, with a warning naming the workflow. When safe, deletion cascades to clean up related telemetries and alerts.
4. **Telemetry Storage & Data (`Telemetry.jsx`)**:
   - Live single/batch ingestion tester pushing readings into MongoDB Time-Series.
   - **Registered Device Selection**: The Device ID field in the Ingestion Tester displays and selects exclusively from registered devices with their device type and location metadata.
   - Historical telemetry table with device filters.
5. **Alert History (`Alerts.jsx`)**:
   - Audit log of triggered alerts with timestamp, breached condition, value, and action taken.
   - Filter by status (`All`, `Active`, `Acknowledged`, `Resolved`).
   - Webhook Dispatcher tester: send test payloads to any external webhook URL.

6. **Access Control (`AccessControl.jsx`) — Admin Only**:
   - Displays all Clerk-authenticated users synced in MongoDB with email, avatar, role selector (`admin`, `operator`, `viewer`), and active/deactivated status toggle.
7. **Clerk Authentication Portal (`AuthPage.jsx`)**:
   - Powered by `@clerk/clerk-react` (`ClerkProvider`, `<SignedIn>`, `<SignedOut>`, `<SignIn />`, `<SignUp />`, `<UserButton />`) with dark industrial styling, automatic Bearer JWT attachment on Axios requests, and authenticated Socket.IO handshakes.

---

## 🧪 Steps Needed to Test the Week 1 Implementation

1. **Install and build**:
   ```powershell
   cd frontend
   npm install
   npm run build
   ```
2. **Start the frontend**:
   ```powershell
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.
3. **Test canvas**: Go to **Workflow Builder**, drag blocks from the left sidebar, and connect handles.
4. **Test telemetry explorer**: Click the **Telemetry Storage** tab to test single/batch ingestion.

---

## 🧪 Steps Needed to Test the Week 2 Implementation

1. Open **Workflow Builder**.
2. Drag a **Multiply (× 1.5)** block from "3. Math Operations" onto the canvas. Connect `Sensor` &rarr; `Math` &rarr; `Condition` &rarr; `Action`.
3. Click **"Validate Graph"** on the canvas toolbar to verify topological execution order (`DAG Valid`).
4. Click **"Run Simulation"** to run test readings through the compiled RxJS pipeline in the browser.
5. Enter a workflow name and click **"Save to Cloud"**, then test loading via **"Load"**.

---

## 🧪 Steps Needed to Test the Week 3 and Week 4 Requirements

Follow these steps in your browser (`http://localhost:3000`) with both frontend and backend running:

### Step 1: Verify Live WebSocket Connection in Navbar
1. Look at the top-right header in the Navbar.
2. Confirm the status pill displays: **`Live Socket.IO`** with a glowing green dot.

### Step 2: Test Live Recharts Dashboard (Week 3)
1. In the Navbar, click the **"Live Dashboard"** tab.
2. In your terminal, start the mock sensor simulator:
   ```powershell
   cd backend
   npm run simulate --interval 1000
   ```
3. Watch the **Real-Time Telemetry Stream** chart update live without refreshing the browser:
   - Colored lines for `TURBINE_001`, `TURBINE_002`, `MOTOR_102`, `PUMP_101`, and `BOILER_005` smoothly plot readings across the time axis.
   - Click the metric switcher buttons (`Temperature`, `Pressure`, `Vibration`, `Humidity`) to change chart views on the fly.
4. Watch the **Live Telemetry Ingestion Activity** table at the bottom update in real time with incoming readings.

### Step 3: Test Real-Time Alert Push Notifications (Week 3 & 4)
1. Keep the simulator running or send a reading with temperature > 80°C:
   ```powershell
   # In PowerShell
   $reading = @{ deviceId = "TURBINE_001"; temperature = 88.5; pressure = 110 } | ConvertTo-Json
   Invoke-RestMethod -Uri "http://localhost:5000/api/telemetry" -Method Post -Body $reading -ContentType "application/json"
   ```
2. On the **Live Dashboard**, observe:
   - An alert immediately appears under **Triggered Alerts** with device ID, breached condition, and timestamp.
   - The **Alert History** tab badge in the Navbar increments its counter automatically.
   - Click **"Acknowledge"** on the alert card to acknowledge it in real time.

### Step 4: Test Visual Wire Glow Feedback in Workflow Builder (Week 4)
1. Click the **"Workflow Builder"** tab in the Navbar.
2. On the canvas toolbar, click the yellow **"Glow Wires"** button (`Zap` icon).
3. **Observe the visual execution feedback**:
   - Connection wires light up with glowing drop-shadow pulses (`strokeWidth: 4`, bright blue/green glow) simulating data moving through the pipeline!
4. Additionally, whenever active workflows process live sensor readings from the backend, matching connection edges automatically glow in response to `pipeline:step` WebSocket events!

### Step 5: Test Device Fleet & Alert History Screens (Week 4)
1. Click **"Device Fleet"** in the Navbar:
   - View the active sensors and notice their "Last Seen" and "Latest Readings" updating live.
   - Click **"Register Device"**, enter `TURBINE_003`, and click Save.
2. Click **"Alert History"** in the Navbar:
   - View the complete audit log of alerts.
   - Filter by `Active`, `Acknowledged`, or `Resolved`.
   - Test the **Week 4 Webhook Dispatcher Tester**: Enter `https://httpbin.org/post` and click **"Dispatch Test Payload"**. Verify that a green confirmation reports `HTTP 200 (Dispatched successfully)`.

### Step 6: Test Device Deletion & Registered Device Dropdowns
1. **Registered Devices in Telemetry Ingestion Tester**:
   - Navigate to **"Telemetry Storage"**.
   - In the **"Telemetry Ingestion Tester"** panel on the left, locate the **"Device ID (Registered Devices Only)"** dropdown.
   - Verify that only registered devices from the Device Fleet appear as options (displaying ID, Name, and Sensor Type).
2. **Registered Devices in Workflow Builder Node Inspector**:
   - Navigate to **"Workflow Builder"**.
   - Click on the **Turbine Sensor** node (or drag a new sensor node onto the canvas).
   - In the **Node Inspector** sidebar on the right, observe the **Device ID (Registered Devices Only)** dropdown.
   - Verify that only registered devices appear in the dropdown. Changing the device updates the node label and metadata automatically.
3. **Safe Device Deletion in Device Fleet**:
   - Navigate to **"Device Fleet"**.
   - Click the red **Trash icon** on a device card that is currently used in a workflow (e.g. `TURBINE_001` in the sample turbine workflow). Confirm the deletion prompt.
   - **Observe**: Deletion is blocked! A red banner displays: `Cannot delete device 'TURBINE_001'. It is currently used in workflow(s)...`
   - Now register a new temporary device (e.g. `TEMP_SENSOR_99`) by clicking **"Register Device"**.
   - Send test telemetry for it or click its red **Trash icon**.
   - **Observe**: Deletion succeeds with a green banner confirming deletion of the device and cascade purge of related telemetries and alerts.

### Step 7: Test Clerk User Authentication & Role-Based Authorization
1. **Configure Clerk Key in `frontend/.env`**:
   ```env
   VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
   ```
   *(Make sure `CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` are also configured in `backend/.env`.)*
2. **Sign-Up & Sign-In Flow**:
   - Start the frontend (`npm run dev`) and open `http://localhost:3000`.
   - When signed out, confirm the NexusFlow Clerk Authentication portal loads with **Sign In** and **Create Account** tabs.
   - Register your first account — confirm you enter the dashboard with an **`ADMIN`** role badge, the Clerk `<UserButton />` in the Navbar, and the **`Access Control`** tab visible.
3. **Test RBAC Permissions & Role Switching**:
   - Sign up a second user in an incognito browser window; verify it defaults to **`VIEWER`**.
   - As `VIEWER`, verify:
     - **Live Dashboard**, **Device Fleet**, **Telemetry Storage**, **Workflow Builder** (Validate & Simulate), and **Alert History** are viewable.
     - Mutation controls (Register Device, Delete Device, Save/Update Workflow, Telemetry Ingestion buttons, Alert Ack/Resolve/Delete) are disabled/hidden and protected.
   - Switch back to your **Admin** browser session, open the **Access Control** tab, and change the second user's role from `viewer` to `operator` (or `admin`).
   - Refresh the second user's browser and verify the Navbar role badge and unlocked operational controls reflect the updated role immediately.

