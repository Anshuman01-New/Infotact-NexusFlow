import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useNexusAuth } from '../context/AuthContext';
import {
  Shield,
  Users,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  UserCheck,
  UserX,
  Lock
} from 'lucide-react';

const ROLE_STYLES = {
  admin: { bg: 'rgba(168, 85, 247, 0.16)', border: 'rgba(168, 85, 247, 0.45)', color: '#d8b4fe', label: 'Admin' },
  operator: { bg: 'rgba(56, 189, 248, 0.16)', border: 'rgba(56, 189, 248, 0.45)', color: '#7dd3fc', label: 'Operator' },
  viewer: { bg: 'rgba(148, 163, 184, 0.16)', border: 'rgba(148, 163, 184, 0.45)', color: '#cbd5e1', label: 'Viewer' }
};

const AccessControl = () => {
  const { userProfile, role, refreshProfile } = useNexusAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusBanner, setStatusBanner] = useState(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await api.getAllUsers();
      setUsers(res.data || []);
    } catch (err) {
      setStatusBanner({
        success: false,
        message: err.response?.data?.error || 'Failed to load users.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (role === 'admin') {
      fetchUsers();
    } else {
      setLoading(false);
    }
  }, [role]);

  if (role !== 'admin') {
    return (
      <div style={{ padding: '48px 24px', background: '#090d16', minHeight: 'calc(100vh - 60px)', color: '#f8fafc', display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
        <div style={{ maxWidth: '480px', background: '#0f172a', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: '12px', padding: '28px', textAlign: 'center' }}>
          <Lock size={32} color="#f87171" style={{ marginBottom: '12px' }} />
          <h2 style={{ margin: '0 0 8px', fontSize: '18px' }}>Administrator Access Required</h2>
          <p style={{ margin: 0, fontSize: '13px', color: '#94a3b8' }}>
            Your current role is <strong style={{ color: '#38bdf8' }}>{role}</strong>. Only users with the <strong>admin</strong> role can manage user accounts and RBAC permissions.
          </p>
        </div>
      </div>
    );
  }

  const handleRoleChange = async (targetUser, newRole) => {
    try {
      const res = await api.updateUserRole(targetUser._id, newRole);
      setUsers((prev) => prev.map((u) => (u._id === targetUser._id ? res.data : u)));
      setStatusBanner({ success: true, message: res.message });
      if (targetUser._id === userProfile?._id) {
        refreshProfile();
      }
      setTimeout(() => setStatusBanner(null), 4000);
    } catch (err) {
      setStatusBanner({
        success: false,
        message: err.response?.data?.error || err.message
      });
    }
  };

  const handleToggleStatus = async (targetUser) => {
    try {
      const res = await api.updateUserStatus(targetUser._id, !targetUser.isActive);
      setUsers((prev) => prev.map((u) => (u._id === targetUser._id ? res.data : u)));
      setStatusBanner({ success: true, message: res.message });
      setTimeout(() => setStatusBanner(null), 4000);
    } catch (err) {
      setStatusBanner({
        success: false,
        message: err.response?.data?.error || err.message
      });
    }
  };

  return (
    <div style={{ padding: '24px', background: '#090d16', minHeight: 'calc(100vh - 60px)', color: '#f8fafc', boxSizing: 'border-box' }}>
      {statusBanner && (
        <div
          style={{
            marginBottom: '20px',
            padding: '12px 16px',
            borderRadius: '8px',
            background: statusBanner.success ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
            border: statusBanner.success ? '1px solid #10b981' : '1px solid #ef4444',
            color: statusBanner.success ? '#34d399' : '#f87171',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '13px'
          }}
        >
          {statusBanner.success ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
          <span>{statusBanner.message}</span>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Shield size={20} color="#c084fc" />
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Access Control &amp; User Roles (Clerk RBAC)</h2>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
            Assign Clerk-synchronized user roles and account status across the NexusFlow workspace.
          </p>
        </div>

        <button
          onClick={fetchUsers}
          disabled={loading}
          style={{
            background: '#1e293b',
            color: '#94a3b8',
            border: '1px solid #334155',
            padding: '8px 14px',
            borderRadius: '6px',
            fontSize: '12px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh Users
        </button>
      </div>

      {/* Role Matrix Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={{ background: '#0f172a', border: '1px solid rgba(168, 85, 247, 0.35)', borderRadius: '10px', padding: '16px' }}>
          <div style={{ fontSize: '13px', fontWeight: 700, color: '#d8b4fe', marginBottom: '6px' }}>Admin</div>
          <div style={{ fontSize: '12px', color: '#94a3b8', lineHeight: 1.5 }}>
            Full system administration: manage users &amp; roles, delete devices (with cascade purge), delete any workflow or alert, register devices, and deploy pipelines.
          </div>
        </div>
        <div style={{ background: '#0f172a', border: '1px solid rgba(56, 189, 248, 0.35)', borderRadius: '10px', padding: '16px' }}>
          <div style={{ fontSize: '13px', fontWeight: 700, color: '#7dd3fc', marginBottom: '6px' }}>Operator</div>
          <div style={{ fontSize: '12px', color: '#94a3b8', lineHeight: 1.5 }}>
            Day-to-day plant operations: register devices, build/save/toggle workflows, delete own workflows, ingest telemetry, test webhooks, and acknowledge/resolve alerts.
          </div>
        </div>
        <div style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '10px', padding: '16px' }}>
          <div style={{ fontSize: '13px', fontWeight: 700, color: '#cbd5e1', marginBottom: '6px' }}>Viewer</div>
          <div style={{ fontSize: '12px', color: '#94a3b8', lineHeight: 1.5 }}>
            Read-only monitoring access: view live dashboards, device fleet metrics, telemetry history, alert logs, and run non-destructive workflow simulations.
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
          <Users size={16} color="#38bdf8" />
          <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>
            Registered Users ({users.length})
          </h3>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #334155', color: '#94a3b8', textTransform: 'uppercase', fontSize: '11px' }}>
                <th style={{ padding: '10px 12px' }}>User</th>
                <th style={{ padding: '10px 12px' }}>Email</th>
                <th style={{ padding: '10px 12px' }}>Clerk ID</th>
                <th style={{ padding: '10px 12px' }}>Role</th>
                <th style={{ padding: '10px 12px' }}>Status</th>
                <th style={{ padding: '10px 12px' }}>Last Login</th>
                <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const badge = ROLE_STYLES[u.role] || ROLE_STYLES.viewer;
                const isSelf = u._id === userProfile?._id;
                return (
                  <tr key={u._id} style={{ borderBottom: '1px solid #1e293b' }}>
                    <td style={{ padding: '10px 12px', fontWeight: 600, color: '#f1f5f9' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {u.imageUrl ? (
                          <img src={u.imageUrl} alt={u.fullName} style={{ width: '24px', height: '24px', borderRadius: '50%' }} />
                        ) : (
                          <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: '#1e293b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px' }}>
                            {(u.fullName || 'U')[0].toUpperCase()}
                          </div>
                        )}
                        <span>{u.fullName || 'Unnamed User'}</span>
                        {isSelf && (
                          <span style={{ fontSize: '10px', background: 'rgba(37, 99, 235, 0.2)', color: '#60a5fa', padding: '1px 6px', borderRadius: '4px' }}>
                            You
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '10px 12px', color: '#cbd5e1' }}>{u.email || '-'}</td>
                    <td style={{ padding: '10px 12px', fontFamily: 'monospace', fontSize: '11px', color: '#64748b' }}>
                      {u.clerkId}
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u, e.target.value)}
                        style={{
                          background: badge.bg,
                          color: badge.color,
                          border: `1px solid ${badge.border}`,
                          borderRadius: '6px',
                          padding: '4px 8px',
                          fontSize: '11px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="admin" style={{ background: '#0f172a', color: '#d8b4fe' }}>admin</option>
                        <option value="operator" style={{ background: '#0f172a', color: '#7dd3fc' }}>operator</option>
                        <option value="viewer" style={{ background: '#0f172a', color: '#cbd5e1' }}>viewer</option>
                      </select>
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <span
                        style={{
                          fontSize: '10px',
                          padding: '3px 8px',
                          borderRadius: '4px',
                          fontWeight: 600,
                          background: u.isActive ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                          color: u.isActive ? '#34d399' : '#f87171'
                        }}
                      >
                        {u.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px', color: '#94a3b8', fontSize: '11px' }}>
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : '-'}
                    </td>
                    <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                      <button
                        disabled={isSelf}
                        onClick={() => handleToggleStatus(u)}
                        title={isSelf ? 'Cannot deactivate your own account' : u.isActive ? 'Deactivate user' : 'Activate user'}
                        style={{
                          background: '#1e293b',
                          border: '1px solid #334155',
                          color: isSelf ? '#475569' : u.isActive ? '#f87171' : '#34d399',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          cursor: isSelf ? 'not-allowed' : 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px'
                        }}
                      >
                        {u.isActive ? <UserX size={12} /> : <UserCheck size={12} />}
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AccessControl;
