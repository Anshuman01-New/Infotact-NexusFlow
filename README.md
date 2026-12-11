# NexusFlow
### Visual IoT Telemetry & Rule Engine

NexusFlow is a visual, no-code IoT telemetry processing platform that enables users to create monitoring and automation workflows using a drag-and-drop interface instead of writing code. Users can visually connect nodes such as sensors, filters, mathematical operations, conditions, and actions to build real-time processing pipelines for industrial telemetry data. 

---

## 🚀 Project Overview

Modern industrial environments generate large volumes of sensor data from turbines, motors, boilers, cooling systems, and other equipment. Traditional monitoring solutions often require business rules to be hardcoded by developers, making changes slow and costly.

NexusFlow solves this problem by allowing users to:

- Create workflows visually through drag-and-drop nodes.
- Store and query telemetry in MongoDB Time-Series Collections.
- Validate workflow structures using DAG validation.
- Compile visual workflows into executable RxJS stream pipelines.
- Simulate workflow execution before deployment.
- Trigger actions such as alerts when conditions are met.
- Save, load, and manage workflows from the cloud. 

---

## 🚀 4-Week Development Plan & Status

- **Week 1: Establish the Foundation** ✅ *(Completed)*
  - **Backend**: Node.js & Express server, MongoDB connection, native Time-Series collection (`telemetries`), ingestion endpoints (`/api/telemetry`, `/api/telemetry/batch`), query APIs, automated storage tests, and mock sensor simulator.
  - **Frontend**: Vite + React, React Flow integration, custom node types (Sensor, Filter, Condition, Action), draggable sidebar palette, interactive canvas, node inspector, JSON graph serialization, and live telemetry storage explorer.
  - **Result**: Mock readings can be stored into MongoDB Time-Series collections, and basic visual workflows can be constructed and serialized.

- **Week 2: Build the Logic Engine** ✅ *(Completed)*
  - **Backend**: Graph parser, DAG cycle detection, topological execution sorting (Kahn's algorithm), dynamic RxJS pipeline compiler (`Sensor` &rarr; `Moving Average / Math Operation` &rarr; `Condition` &rarr; `Action Trigger`), and in-memory rule engine dispatcher.
  - **Frontend**: Custom Data Source, Math Operation, and Action Trigger nodes, backend DAG graph validation integration, interactive in-browser simulation runner, MongoDB cloud workflow persistence, and JSON download/import.
  - **Mid-Project Demonstrations**: 
    - MongoDB Time-Series collections benchmarked at **>5,000 writes/second** with ~9.9 bytes/reading footprint.
    - Accurate frontend serialization of complex visual graphs into valid JSON with bidirectional import/export.

- **Week 3: Real-Time Execution** ✅ *(Completed)*
  - **Backend**: Socket.IO integration, live incoming data connected to RxJS streaming pipelines, and broadcasting of real-time telemetry events (`telemetry:new`) and alerts (`alert:new`).
  - **Frontend**: Real-time **Dashboard** featuring **Recharts** live time-series streaming across multi-sensor devices, live telemetry activity feed, and instant alert notifications.

- **Week 4: Alerts and Final Polish** ✅ *(Completed)*
  - **Backend**: External Webhook HTTP POST dispatching, realistic Mock SMS notifications with simulated message SIDs, and alert cooldown deduplication management.
  - **Frontend**: Glowing animated connection wires (`pipeline:step` visual execution feedback and manual pulse test), Device Fleet management screen, Alert History audit log, and webhook testing bar.

---

# 🏗️ System Architecture

```text
┌──────────────────────────────────────┐
│               USER                   │
└──────────────────┬───────────────────┘
                   │
                   ▼
┌──────────────────────────────────────┐
│            React Frontend            │
│                                      │
│  • Workflow Builder (React Flow)     │
│  • Telemetry Explorer                │
│  • Node Inspector                    │
│  • Simulation Results                │
│  • Workflow Management               │
└──────────────────┬───────────────────┘
                   │ REST API
                   ▼
┌──────────────────────────────────────┐
│         Node.js + Express API        │
│                                      │
│ • Telemetry Controller               │
│ • Workflow Controller                │
│ • Device Controller                  │
└───────────────┬───────────────┬──────┘
                │               │
                │               │
                ▼               ▼

┌───────────────────────┐   ┌─────────────────────┐
│   MongoDB Time-Series │   │      Rule Engine    │
│                       │   │                     │
│ • Telemetry Storage   │   │ • Graph Validation  │
│ • Historical Queries  │   │ • DAG Detection     │
│ • Batch Ingestion     │   │ • RxJS Compilation  │
└───────────────────────┘   │ • Stream Execution  │
                            └──────────┬──────────┘
                                       │
                                       ▼
                            ┌─────────────────────┐
                            │ Alert Service       │
                            │                     │
                            │ • SMS Alert         │
                            │ • Webhook Alert     │
                            │ • Incident Log      │
                            └─────────────────────┘
```

### Technology Stack

#### Frontend
- React
- Vite
- React Flow
- Axios
- Lucide React 

#### Backend
- Node.js
- Express.js
- RxJS
- Mongoose 

#### Database
- MongoDB Time-Series Collections 

---

# 🔄 End-to-End Process Flow

```text
┌───────────────┐
│ User Creates  │
│ Workflow      │
└───────┬───────┘
        │
        ▼
┌───────────────────────────┐
│ Drag & Drop Nodes         │
│ Sensor → Filter → Action  │
└───────────┬───────────────┘
            │
            ▼
┌───────────────────────────┐
│ Serialize Workflow        │
│ To JSON                   │
└───────────┬───────────────┘
            │
            ▼
┌───────────────────────────┐
│ Backend Validation        │
│ - Validate Nodes          │
│ - Validate Connections    │
│ - Detect Cycles           │
└───────────┬───────────────┘
            │
            ▼
┌───────────────────────────┐
│ Graph Compilation         │
│ JSON → RxJS Pipeline      │
└───────────┬───────────────┘
            │
            ▼
┌───────────────────────────┐
│ Workflow Deployment       │
└───────────┬───────────────┘
            │
            ▼
┌───────────────────────────┐
│ Sensor Readings Arrive    │
│ Through Ingestion API     │
└───────────┬───────────────┘
            │
     ┌──────┴──────┐
     │             │
     ▼             ▼
┌───────────┐ ┌─────────────┐
│ Store in  │ │ Process Via │
│ MongoDB   │ │ RxJS Engine │
└─────┬─────┘ └──────┬──────┘
      │              │
      │              ▼
      │      ┌─────────────┐
      │      │ Conditions  │
      │      │ Evaluated   │
      │      └──────┬──────┘
      │             │
      │     True?
      │             │
      │             ▼
      │      ┌─────────────┐
      │      │ Trigger     │
      │      │ Alert       │
      │      └─────────────┘
      │
      ▼
┌─────────────┐
│ Historical  │
│ Queries     │
└─────────────┘
```

## ⚙️ Example Workflow Execution

```mermaid
flowchart LR

    Sensor["🌡️ Turbine Sensor"]
    Filter["📊 Moving Average (3)"]
    Math["➗ Multiply ×1.5"]
    Condition["✅ Temperature > 80°C"]
    Alert["🚨 SMS Alert"]

    Sensor --> Filter
    Filter --> Math
    Math --> Condition
    Condition --> Alert
```

---


# 🧩 Supported Workflow Nodes

| Category | Purpose |
|-----------|---------|
| Sensor | Select telemetry source |
| Filter | Moving average processing |
| Math | Multiply, add, subtract, divide |
| Condition | Evaluate thresholds |
| Action | SMS, Webhook, Incident Log | 


---

# 📁 Project Structure

```text
NexusFlow/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── vite.config.js
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── simulator/
│   ├── scripts/
│   └── server.js
│
└── README.md
```


---

# 🏃 Quick Start Guide

### 1. Prerequisites
- **Node.js** (v18+ or v22+)
- **MongoDB** (v6.0+ or v8.0+) running locally on port 27017

### 2. Backend Setup & Automated Verification
```powershell
cd backend
npm install
npm run test:compiler    # Runs Week 2 Logic Engine & RxJS Compiler test suite (17 checks)
npm run test:storage     # Runs Week 1 Time-Series storage verification
npm run benchmark        # Runs Mid-Project Review 5,000 writes/sec benchmark
npm run dev              # Starts backend on http://localhost:5000
```

### 3. Frontend Setup & Run
In a new terminal:
```powershell
cd frontend
npm install
npm run dev              # Starts frontend on http://localhost:3000
```
Replace ```https://nexusflow-oqao.onrender.com``` with ```http://localhost:5000``` in ```vite.config.js```, ```.env``` and ```socket.js``` files.

### 4. Run Mock Sensor Simulator
In a separate terminal:
```powershell
cd backend
npm run simulate         # Streams simulated sensor readings into the ingestion API (uses INGESTION_API_KEY)
```

---

## 🔐 User Authentication & Authorization (Clerk SDK + MongoDB RBAC)

NexusFlow uses **Clerk** (`@clerk/clerk-react` & `@clerk/express`) paired with MongoDB user synchronization for end-to-end authentication and Role-Based Access Control (RBAC):

1. **Setup Clerk Environment Variables**:
   - Create an application in the [Clerk Dashboard](https://dashboard.clerk.com) and copy your API keys.
   - Update `backend/.env`:
     ```env
     CLERK_PUBLISHABLE_KEY=pk_test_...
     CLERK_SECRET_KEY=sk_test_...
     INGESTION_API_KEY=nexusflow-device-ingest-key-2026
     ```
   - Update `frontend/.env`:
     ```env
     VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
     ```
2. **RBAC Role Hierarchy**:
   - **`admin`**: Full access — manage user roles and account status (`Access Control` screen), delete devices, delete any workflow or alert, register devices, and deploy pipelines. *(The first user who signs up is automatically provisioned as `admin`.)*
   - **`operator`**: Operational access — register devices, build/save/toggle workflows, delete workflows they created, ingest telemetry, test webhooks, and acknowledge/resolve alerts.
   - **`viewer`**: Read-only access — view live dashboards, device metrics, telemetry logs, alert history, and run non-destructive graph validations/simulations. *(All subsequent sign-ups default to `viewer` until promoted by an `admin`.)*

---

## 🧪 How to Test Clerk Authentication & Authorization

### 1. Run Automated Backend Auth & RBAC Suite
```powershell
cd backend
npm run test:auth
```
*Verifies 21 assertions covering Clerk configuration checks, unauthenticated `401` rejections, first-user `admin` provisioning, `viewer`/`operator`/`admin` RBAC enforcement, workflow ownership protection, deactivated user blocking, and IoT `x-api-key` telemetry ingestion.*

### 2. Test Live End-to-End Authentication in the Browser
1. Ensure valid Clerk keys are set in both `backend/.env` and `frontend/.env`, then start both servers (`npm run dev` in `backend/` and `frontend/`).
2. Open `http://localhost:3000` — you will be greeted by the **NexusFlow Clerk Sign-In / Create Account** portal.
3. **Create Account #1 (Auto-Admin)**:
   - Sign up with your first account. Verify the top-right Navbar shows your Clerk `<UserButton />` alongside an **`ADMIN`** role badge and the **`Access Control`** tab.
   - Verify full permissions: register/delete devices, save/delete workflows, and open **Access Control** to view the user registry.
4. **Create Account #2 (Viewer & Role Promotion)**:
   - Open an incognito window, navigate to `http://localhost:3000`, and create a second user account.
   - Confirm the Navbar displays a **`VIEWER`** badge and mutation actions (Register Device, Save to Cloud, Ingest Telemetry, Acknowledge/Delete Alert) are restricted both in the UI and with HTTP `403` on the backend.
5. **Promote Role & Test Live Authorization**:
   - In your Admin session under **Access Control**, change Account #2's role from `viewer` to `operator` (or `admin`).
   - Refresh Account #2's browser tab and confirm its permissions and UI capabilities update immediately.
6. **Verify Headless Simulator Auth**:
   - Run `npm run simulate` in `backend/` and verify simulated readings continue ingesting via the `x-api-key` header while unauthenticated requests without a Clerk token or API key receive `401 Unauthorized`.

---

## 📖 Subproject Documentation & Testing Guides
- [Backend Documentation & Testing Guide](./backend/README.md)
- [Frontend Documentation & Testing Guide](./frontend/README.md)
