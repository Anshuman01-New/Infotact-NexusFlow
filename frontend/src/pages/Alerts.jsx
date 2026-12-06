import React, { useState, useEffect } from 'react';
import api from '../services/api';
import socketService from '../services/socket';
import { useNexusAuth } from '../context/AuthContext';
import {
  BellRing,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Send,
  Trash2,
  CheckCheck,
  Filter,
  ExternalLink,
  ShieldAlert
} from 'lucide-react';

const Alerts = () => {
  const { can, role } = useNexusAuth();
  const [alerts, setAlerts] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [testWebhookUrl, setTestWebhookUrl] = useState('https://httpbin.org/post');
  const [webhookTestStatus, setWebhookTestStatus] = useState(null);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const res = await api.getAlerts({ status: statusFilter || undefined, limit: 100 });
      setAlerts(res.data || []);
    } catch (err) {
      console.error('Failed to load alerts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();

    // Listen for live alerts from Socket.IO
    const unsub = socketService.onAlert((newAlert) => {
      setAlerts((prev) => [newAlert, ...prev]);
    });

    return () => unsub();
  }, [statusFilter]);

  const handleAcknowledge = async (id) => {
    try {
      await api.acknowledgeAlert(id);
      setAlerts((prev) =>
        prev.map((a) => (a._id === id ? { ...a, status: 'acknowledged' } : a))
      );
    } catch (err) {
      console.error('Failed to acknowledge alert:', err);
    }
  };

  const handleResolve = async (id) => {
    try {
      await api.resolveAlert(id);
      setAlerts((prev) =>
        prev.map((a) => (a._id === id ? { ...a, status: 'resolved' } : a))
      );
    } catch (err) {
      console.error('Failed to resolve alert:', err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteAlert(id);
      setAlerts((prev) => prev.filter((a) => a._id !== id));
    } catch (err) {
      console.error('Failed to delete alert:', err);
    }
  };

  const handleTestWebhook = async (e) => {
    e.preventDefault();
    setWebhookTestStatus({ loading: true, msg: 'Dispatching test webhook payload...' });
    try {
      const res = await api.testWebhook(testWebhookUrl, {
        deviceId: 'SIM_TURBINE_001',
        conditionDescription: 'temperature > 85°C',
        value: 91.2,
        threshold: 85,
        actionTaken: 'Webhook Alert -> Test Sink',
        timestamp: new Date()
      });
      setWebhookTestStatus({
        success: true,
        msg: `Webhook response: HTTP ${res.result?.status || 200} (Dispatched successfully)`
      });
      setTimeout(() => setWebhookTestStatus(null), 4000);
    } catch (err) {
      setWebhookTestStatus({
        error: true,
        msg: `Webhook test failed: ${err.response?.data?.error || err.message}`
      });
    }
  };

  return (
    <div style={{ padding: '24px', background: '#090d16', minHeight: 'calc(100vh - 60px)', color: '#f8fafc', boxSizing: 'border-box' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BellRing size={20} color="#f87171" />
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
              Triggered Alerts & Notification Logs
            </h2>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
            Full historical audit of condition breaches, cooldown suppressions, and mock SMS / Webhook dispatches
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {/* Status filter tabs */}
          <div style={{ display: 'flex', gap: '4px', background: '#1e293b', padding: '4px', borderRadius: '8px' }}>
            {[
              { id: '', label: 'All' },
              { id: 'active', label: 'Active' },
              { id: 'acknowledged', label: 'Acknowledged' },
              { id: 'resolved', label: 'Resolved' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                style={{
                  background: statusFilter === tab.id ? '#2563eb' : 'transparent',
                  color: statusFilter === tab.id ? '#fff' : '#94a3b8',
                  border: 'none',
                  padding: '5px 12px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            onClick={fetchAlerts}
            disabled={loading}
            style={{
              background: '#1e293b',
              color: '#94a3b8',
              border: '1px solid #334155',
              padding: '6px 12px',
              borderRadius: '6px',
              fontSize: '12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {/* Webhook Testing Bar */}
      <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '16px', marginBottom: '20px' }}>
        <div style={{ fontSize: '13px', fontWeight: 600, color: '#f1f5f9', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Send size={15} color="#38bdf8" />
          <span>Week 4 Webhook Dispatcher Tester</span>
        </div>
        <p style={{ margin: '0 0 12px', fontSize: '11px', color: '#94a3b8' }}>
          Test real external HTTP POST webhook delivery. Alerts triggered by Action nodes will automatically POST payload to their configured destination.
        </p>

        <form onSubmit={handleTestWebhook} style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <input
            type="text"
            value={testWebhookUrl}
            onChange={(e) => setTestWebhookUrl(e.target.value)}
            placeholder="https://your-webhook-endpoint.com/webhook"
            style={{ flex: 1, background: '#1e293b', border: '1px solid #334155', color: '#fff', padding: '8px 12px', borderRadius: '6px', fontSize: '12px', fontFamily: 'monospace' }}
          />
          <button
            type="submit"
            disabled={!can('canTestWebhooks')}
            title={!can('canTestWebhooks') ? `Viewer role cannot dispatch test webhooks` : 'Dispatch test payload'}
            style={{
              background: can('canTestWebhooks') ? '#0284c7' : '#1e293b',
              color: can('canTestWebhooks') ? '#fff' : '#64748b',
              border: 'none',
              padding: '8px 16px',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: can('canTestWebhooks') ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Send size={14} /> Dispatch Test Payload
          </button>
        </form>

        {webhookTestStatus && (
          <div
            style={{
              marginTop: '10px',
              padding: '8px 12px',
              borderRadius: '6px',
              fontSize: '11px',
              background: webhookTestStatus.error ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
              color: webhookTestStatus.error ? '#f87171' : '#34d399'
            }}
          >
            {webhookTestStatus.msg}
          </div>
        )}
      </div>

      {/* Alerts Table */}
      <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '20px' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #334155', color: '#94a3b8', textTransform: 'uppercase', fontSize: '11px' }}>
                <th style={{ padding: '10px 12px' }}>Timestamp</th>
                <th style={{ padding: '10px 12px' }}>Device</th>
                <th style={{ padding: '10px 12px' }}>Workflow Rule</th>
                <th style={{ padding: '10px 12px' }}>Breached Condition</th>
                <th style={{ padding: '10px 12px' }}>Value</th>
                <th style={{ padding: '10px 12px' }}>Action Dispatched</th>
                <th style={{ padding: '10px 12px' }}>Status</th>
                <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {alerts.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
                    {loading ? 'Loading alert history...' : 'No alerts recorded. Everything is operating normally!'}
                  </td>
                </tr>
              ) : (
                alerts.map((a, i) => {
                  const statusColors = {
                    active: { bg: 'rgba(239, 68, 68, 0.15)', text: '#f87171' },
                    acknowledged: { bg: 'rgba(234, 179, 8, 0.15)', text: '#fbbf24' },
                    resolved: { bg: 'rgba(16, 185, 129, 0.15)', text: '#34d399' }
                  };
                  const color = statusColors[a.status] || statusColors.active;

                  return (
                    <tr
                      key={a._id || i}
                      style={{
                        borderBottom: '1px solid #1e293b',
                        background: i % 2 === 0 ? 'rgba(30, 41, 59, 0.2)' : 'transparent'
                      }}
                    >
                      <td style={{ padding: '10px 12px', fontFamily: 'monospace', color: '#cbd5e1' }}>
                        {new Date(a.timestamp).toLocaleString()}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{ fontFamily: 'monospace', color: '#38bdf8', fontWeight: 600 }}>
                          {a.deviceId}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px', color: '#f1f5f9' }}>
                        {a.workflowName || 'Default Pipeline'}
                      </td>
                      <td style={{ padding: '10px 12px', fontFamily: 'monospace', color: '#fdba74' }}>
                        {a.conditionDescription}
                      </td>
                      <td style={{ padding: '10px 12px', fontWeight: 700, color: '#f87171' }}>
                        {a.value}
                      </td>
                      <td style={{ padding: '10px 12px', color: '#94a3b8', fontSize: '11px' }}>
                        {a.actionTaken}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{ fontSize: '10px', background: color.bg, color: color.text, padding: '3px 8px', borderRadius: '4px', textTransform: 'capitalize', fontWeight: 600 }}>
                          {a.status}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                          {can('canManageAlerts') && a.status === 'active' && (
                            <button
                              onClick={() => handleAcknowledge(a._id)}
                              title="Acknowledge alert"
                              style={{ background: '#1e293b', color: '#fbbf24', border: '1px solid #334155', padding: '4px 8px', borderRadius: '4px', fontSize: '11px', cursor: 'pointer' }}
                            >
                              Ack
                            </button>
                          )}
                          {can('canManageAlerts') && a.status !== 'resolved' && (
                            <button
                              onClick={() => handleResolve(a._id)}
                              title="Resolve alert"
                              style={{ background: '#1e293b', color: '#34d399', border: '1px solid #334155', padding: '4px 8px', borderRadius: '4px', fontSize: '11px', cursor: 'pointer' }}
                            >
                              Resolve
                            </button>
                          )}
                          {can('canDeleteAlerts') && (
                            <button
                              onClick={() => handleDelete(a._id)}
                              title="Delete record (Admin only)"
                              style={{ background: 'transparent', color: '#64748b', border: 'none', padding: '4px', cursor: 'pointer' }}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                          {!can('canManageAlerts') && !can('canDeleteAlerts') && (
                            <span style={{ fontSize: '10px', color: '#64748b' }}>Read-only ({role})</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Alerts;
