import React from 'react';
import { KeyRound, Terminal, ExternalLink } from 'lucide-react';

const ClerkSetupNotice = () => {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#090d16',
        color: '#f8fafc',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        boxSizing: 'border-box'
      }}
    >
      <div
        style={{
          maxWidth: '640px',
          width: '100%',
          background: '#0f172a',
          border: '1px solid #334155',
          borderRadius: '14px',
          padding: '28px',
          boxShadow: '0 20px 45px rgba(0,0,0,0.5)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
          <div style={{ background: 'rgba(56, 189, 248, 0.15)', padding: '10px', borderRadius: '10px', color: '#38bdf8' }}>
            <KeyRound size={22} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
              Clerk Authentication Keys Required
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#94a3b8' }}>
              Configure your Clerk Publishable &amp; Secret keys to enable Sign-In and RBAC
            </p>
          </div>
        </div>

        <div style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: 1.6, marginBottom: '16px' }}>
          NexusFlow uses <strong>Clerk SDK</strong> for authentication and role-based authorization. Add your Clerk API keys to both environment files and restart the dev servers:
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '18px' }}>
          <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', padding: '12px' }}>
            <div style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Terminal size={13} /> frontend/.env
            </div>
            <pre style={{ margin: 0, fontSize: '12px', color: '#e2e8f0', fontFamily: 'monospace', overflowX: 'auto' }}>
{`VITE_CLERK_PUBLISHABLE_KEY=pk_test_...`}
            </pre>
          </div>

          <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', padding: '12px' }}>
            <div style={{ fontSize: '11px', color: '#34d399', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Terminal size={13} /> backend/.env
            </div>
            <pre style={{ margin: 0, fontSize: '12px', color: '#e2e8f0', fontFamily: 'monospace', overflowX: 'auto' }}>
{`CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...`}
            </pre>
          </div>
        </div>

        <a
          href="https://dashboard.clerk.com"
          target="_blank"
          rel="noreferrer"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: '#2563eb',
            color: '#fff',
            textDecoration: 'none',
            padding: '9px 16px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: 600
          }}
        >
          Open Clerk Dashboard <ExternalLink size={14} />
        </a>
      </div>
    </div>
  );
};

export default ClerkSetupNotice;
