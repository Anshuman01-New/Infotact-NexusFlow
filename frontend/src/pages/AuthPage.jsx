import React, { useState } from 'react';
import { SignIn, SignUp } from "@clerk/react";
import { Network, ShieldCheck, Cpu, GitBranch, Eye } from 'lucide-react';

const clerkAppearance = {
  variables: {
    colorPrimary: '#2563eb',
    colorBackground: '#0f172a',
    colorInput: '#1e293b',
    colorInputForeground: '#f8fafc',
    colorForeground: '#f8fafc',
    colorMutedForeground: '#94a3b8',
    borderRadius: '8px'
  },
  elements: {
    card: {
      background: '#0f172a',
      border: '1px solid #1e293b',
      boxShadow: '0 20px 45px rgba(0, 0, 0, 0.55)'
    },
    formButtonPrimary: {
      background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
      fontSize: '13px',
      fontWeight: 600
    }
  }
};

const AuthPage = () => {
  const [mode, setMode] = useState('signin');

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'radial-gradient(circle at top left, #0f172a 0%, #090d16 55%, #020617 100%)',
        color: '#f8fafc',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 20px',
        boxSizing: 'border-box'
      }}
    >
      <div
        style={{
          maxWidth: '980px',
          width: '100%',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '36px',
          alignItems: 'center'
        }}
      >
        {/* Left: NexusFlow Platform & RBAC Overview */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
                padding: '12px',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 24px rgba(37, 99, 235, 0.45)'
              }}
            >
              <Network size={28} color="#ffffff" />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: '26px', fontWeight: 800, letterSpacing: '-0.02em' }}>
                NEXUSFLOW
              </h1>
              <div style={{ fontSize: '13px', color: '#38bdf8', fontWeight: 500 }}>
                Visual IoT Telemetry & Reactive Rule Engine
              </div>
            </div>
          </div>

          <p style={{ margin: 0, fontSize: '14px', color: '#cbd5e1', lineHeight: 1.6 }}>
            Sign in with Clerk to access the industrial monitoring dashboard, visual workflow builder, MongoDB Time-Series telemetry explorer, and real-time alert engine.
          </p>

          <div
            style={{
              background: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid #1e293b',
              borderRadius: '12px',
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8', letterSpacing: '0.05em' }}>
              Role-Based Access Control (RBAC)
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <ShieldCheck size={16} color="#c084fc" style={{ marginTop: '2px', flexShrink: 0 }} />
              <div style={{ fontSize: '12px', color: '#cbd5e1' }}>
                <strong style={{ color: '#e9d5ff' }}>Admin</strong> — Full control: manage user roles, delete devices, manage all workflows, and purge alert logs.
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <GitBranch size={16} color="#38bdf8" style={{ marginTop: '2px', flexShrink: 0 }} />
              <div style={{ fontSize: '12px', color: '#cbd5e1' }}>
                <strong style={{ color: '#bae6fd' }}>Operator</strong> — Register devices, create & deploy workflows, ingest test telemetry, and acknowledge/resolve alerts.
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <Eye size={16} color="#94a3b8" style={{ marginTop: '2px', flexShrink: 0 }} />
              <div style={{ fontSize: '12px', color: '#cbd5e1' }}>
                <strong style={{ color: '#e2e8f0' }}>Viewer</strong> — Read-only access to live telemetry dashboards, device status, simulations, and alert history.
              </div>
            </div>

            <div style={{ fontSize: '11px', color: '#64748b', borderTop: '1px solid #1e293b', paddingTop: '10px', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Cpu size={13} color="#22c55e" />
              <span>The first user who signs up is automatically provisioned as <strong>Admin</strong>.</span>
            </div>
          </div>
        </div>

        {/* Right: Clerk Sign In / Sign Up Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              display: 'flex',
              gap: '6px',
              background: '#0f172a',
              border: '1px solid #1e293b',
              padding: '4px',
              borderRadius: '10px'
            }}
          >
            <button
              onClick={() => setMode('signin')}
              style={{
                background: mode === 'signin' ? '#2563eb' : 'transparent',
                color: mode === 'signin' ? '#fff' : '#94a3b8',
                border: 'none',
                padding: '7px 18px',
                borderRadius: '7px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Sign In
            </button>
            <button
              onClick={() => setMode('signup')}
              style={{
                background: mode === 'signup' ? '#2563eb' : 'transparent',
                color: mode === 'signup' ? '#fff' : '#94a3b8',
                border: 'none',
                padding: '7px 18px',
                borderRadius: '7px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Create Account
            </button>
          </div>

          {mode === 'signin' ? (
            <SignIn routing="hash" appearance={clerkAppearance} />
          ) : (
            <SignUp routing="hash" appearance={clerkAppearance} />
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
