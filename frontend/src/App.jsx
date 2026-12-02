import React, { useState } from 'react';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import WorkflowBuilder from './pages/WorkflowBuilder';
import Devices from './pages/Devices';
import Telemetry from './pages/Telemetry';
import Alerts from './pages/Alerts';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [jsonModalOpen, setJsonModalOpen] = useState(false);

  return (
    <div className="nexusflow-app" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#090d16' }}>
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      <main style={{ flex: 1, position: 'relative' }}>
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'builder' && (
          <WorkflowBuilder
            jsonModalOpen={jsonModalOpen}
            setJsonModalOpen={setJsonModalOpen}
          />
        )}
        {activeTab === 'devices' && <Devices />}
        {activeTab === 'telemetry' && <Telemetry />}
        {activeTab === 'alerts' && <Alerts />}
      </main>
    </div>
  );
}

export default App;
