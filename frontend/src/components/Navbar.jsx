import React, { useEffect, useState } from 'react';
import { UserButton } from "@clerk/react";
import {
  Network,
  LayoutDashboard,
  GitBranch,
  Cpu,
  Database,
  BellRing,
  Shield
} from 'lucide-react';
import api from '../services/api';
import socketService from '../services/socket';
import { useNexusAuth } from '../context/AuthContext';

const ROLE_BADGE = {
  admin: { bg: 'rgba(168, 85, 247, 0.2)', border: '1px solid rgba(168, 85, 247, 0.5)', color: '#d8b4fe' },
  operator: { bg: 'rgba(56, 189, 248, 0.18)', border: '1px solid rgba(56, 189, 248, 0.45)', color: '#7dd3fc' },
  viewer: { bg: 'rgba(148, 163, 184, 0.15)', border: '1px solid rgba(148, 163, 184, 0.35)', color: '#cbd5e1' }
};

const Navbar = ({ activeTab, setActiveTab }) => {
  const { role, can, userProfile } = useNexusAuth();
  const [health, setHealth] = useState({ status: 'checking', db: 'unknown' });
  const [wsOnline, setWsOnline] = useState(socketService.isConnected);
  const [activeAlertCount, setActiveAlertCount] = useState(0);

  const fetchHealthAndAlerts = async () => {
    try {
      const [hData, aData] = await Promise.all([
        api.checkHealth(),
        userProfile
          ? api.getAlerts({ status: 'active', limit: 1 }).catch(() => ({ activeCount: 0 }))
          : Promise.resolve({ activeCount: 0 })
      ]);

      setHealth({
        status: hData.status === 'ok' ? 'online' : 'degraded',
        db: hData.database.status
      });

      if (aData && aData.activeCount !== undefined) {
        setActiveAlertCount(aData.activeCount);
      }
    } catch {
      setHealth({ status: 'offline', db: 'disconnected' });
    }
  };

  useEffect(() => {
    fetchHealthAndAlerts();
    setWsOnline(socketService.isConnected);

    const unsubConn = socketService.on('connection:change', (online) => {
      setWsOnline(online);
    });

    const unsubAlert = socketService.onAlert(() => {
      setActiveAlertCount(prev => prev + 1);
    });

    const interval = setInterval(fetchHealthAndAlerts, 15000);
    return () => {
      clearInterval(interval);
      unsubConn();
      unsubAlert();
    };
  }, [userProfile]);

  const navItems = [
    { id: 'dashboard', label: 'Live Dashboard', icon: LayoutDashboard },
    { id: 'builder', label: 'Workflow Builder', icon: GitBranch },
    { id: 'devices', label: 'Device Fleet', icon: Cpu },
    { id: 'telemetry', label: 'Telemetry Storage', icon: Database },
    { id: 'alerts', label: 'Alert History', icon: BellRing, badge: activeAlertCount },
    ...(can('canManageUsers') ? [{ id: 'access', label: 'Access Control', icon: Shield }] : [])
  ];

  const badgeStyle = ROLE_BADGE[role] || ROLE_BADGE.viewer;

  return (
    <header
      style={{
        height: '60px',
        background: '#0b1120',
        borderBottom: '1px solid #1e293b',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 20px',
        color: '#f8fafc',
        boxSizing: 'border-box'
      }}
    >
      {/* Brand */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <div
          style={{
            background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
            padding: '8px',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 14px rgba(37, 99, 235, 0.4)'
          }}
        >
          <Network size={20} color="#ffffff" />
        </div>
        <div>
          <div style={{ fontSize: '16px', fontWeight: 700, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>NEXUSFLOW</span>
            <span
              style={{
                fontSize: '10px',
                background: '#166534',
                color: '#86efac',
                border: '1px solid #22c55e',
                padding: '2px 6px',
                borderRadius: '4px',
                fontWeight: 600
              }}
            >
              WEEKS 1-4 COMPLETE
            </span>
          </div>
          <div style={{ fontSize: '11px', color: '#64748b' }}>
            Visual IoT Telemetry & Rule Engine
          </div>
        </div>
      </div>

      {/* Navigation tabs */}
      <nav style={{ display: 'flex', gap: '4px', background: '#0f172a', padding: '4px', borderRadius: '8px', border: '1px solid #1e293b' }}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              style={{
                background: isActive ? '#2563eb' : 'transparent',
                color: isActive ? '#ffffff' : '#94a3b8',
                border: 'none',
                padding: '6px 14px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.15s ease',
                position: 'relative'
              }}
            >
              <Icon size={14} />
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span
                  style={{
                    background: '#ef4444',
                    color: '#fff',
                    borderRadius: '10px',
                    padding: '1px 5px',
                    fontSize: '9px',
                    fontWeight: 700,
                    marginLeft: '2px'
                  }}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Status Badges */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {/* WebSocket Real-Time Status */}
        <div
          title={wsOnline ? 'Socket.IO Real-Time Stream Connected' : 'Socket.IO Connecting...'}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 10px',
            borderRadius: '20px',
            background: '#0f172a',
            border: '1px solid #1e293b',
            fontSize: '11px'
          }}
        >
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: wsOnline ? '#22c55e' : '#f59e0b',
              boxShadow: wsOnline ? '0 0 8px #22c55e' : 'none'
            }}
          />
          <span style={{ color: '#cbd5e1' }}>
            {wsOnline ? 'Live Socket.IO' : 'Connecting'}
          </span>
        </div>

        {/* MongoDB Health */}
        <div
          title={`MongoDB: ${health.db}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 10px',
            borderRadius: '20px',
            background: '#0f172a',
            border: '1px solid #1e293b',
            fontSize: '11px'
          }}
        >
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: health.status === 'online' ? '#10b981' : '#ef4444'
            }}
          />
          <span style={{ color: '#cbd5e1' }}>
            Time-Series {health.db === 'connected' ? 'OK' : 'Offline'}
          </span>
        </div>

        {/* User Role Pill & Clerk UserButton */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            paddingLeft: '8px',
            borderLeft: '1px solid #1e293b'
          }}
        >
          <span
            title={`Signed in as ${userProfile?.fullName || userProfile?.email || 'User'} (${role})`}
            style={{
              fontSize: '10px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              padding: '3px 8px',
              borderRadius: '6px',
              background: badgeStyle.bg,
              border: badgeStyle.border,
              color: badgeStyle.color
            }}
          >
            {role}
          </span>
          <UserButton />
        </div>
      </div>
    </header>
  );
};

export default Navbar;
