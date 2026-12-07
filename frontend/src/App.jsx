import React, { useState } from 'react';
import { Show, ClerkLoading, UserButton } from "@clerk/react";
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import WorkflowBuilder from './pages/WorkflowBuilder';
import Devices from './pages/Devices';
import Telemetry from './pages/Telemetry';
import Alerts from './pages/Alerts';
import AccessControl from './pages/AccessControl';
import AuthPage from './pages/AuthPage';
import { useNexusAuth } from './context/AuthContext';
import { AlertTriangle, RefreshCw } from 'lucide-react';

function AuthenticatedWorkspace() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const { loadingProfile, authError, refreshProfile, userProfile } = useNexusAuth();

  if (loadingProfile && !userProfile) {
    return (
      <div style={{ minHeight: '100vh', background: '#090d16', color: '#cbd5e1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
        <div style={{ fontSize: '15px', fontWeight: 600 }}>Verifying Clerk session &amp; permissions...</div>
        <div style={{ fontSize: '12px', color: '#64748b' }}>Synchronizing RBAC profile with NexusFlow backend</div>
      </div>
    );
  }

  if (authError && !userProfile) {
    return (
      <div style={{ minHeight: '100vh', background: '#090d16', color: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div style={{ maxWidth: '500px', background: '#0f172a', border: '1px solid rgba(239, 68, 68, 0.45)', borderRadius: '12px', padding: '24px', textAlign: 'center' }}>
          <AlertTriangle size={28} color="#f87171" style={{ marginBottom: '10px' }} />
          <h3 style={{ margin: '0 0 8px', fontSize: '17px' }}>Authentication Verification Error</h3>
          <p style={{ margin: '0 0 18px', fontSize: '13px', color: '#94a3b8' }}>{authError}</p>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '14px' }}>
            <button
              onClick={refreshProfile}
              style={{
                background: '#2563eb',
                color: '#fff',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <RefreshCw size={14} /> Retry
            </button>
            <UserButton />
          </div>
        </div>
      </div>
    );
  }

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
        {activeTab === 'access' && <AccessControl />}
      </main>
    </div>
  );
}

function App() {
  return (
    <>
      <ClerkLoading>
        <div style={{ minHeight: '100vh', background: '#090d16', color: '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>
          Loading NexusFlow Authentication...
        </div>
      </ClerkLoading>
      <Show when="signed-out">
        <AuthPage />
      </Show>
      <Show when="signed-in">
        <AuthenticatedWorkspace />
      </Show>
    </>
  );
}

export default App;
