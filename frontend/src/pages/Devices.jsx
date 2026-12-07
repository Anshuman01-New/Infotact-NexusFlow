import React, { useState, useEffect } from 'react';
import api from '../services/api';
import socketService from '../services/socket';
import { useNexusAuth } from '../context/AuthContext';
import {
  Cpu,
  Plus,
  RefreshCw,
  Radio,
  MapPin,
  CheckCircle,
  Clock,
  ShieldCheck,
  X,
  Trash2,
  AlertTriangle,
  AlertCircle
} from 'lucide-react';

const Devices = () => {
  const { can, role } = useNexusAuth();
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    deviceId: '',
    name: '',
    type: 'Turbine Sensor',
    location: 'Factory Floor Block-A'
  });
  const [registerStatus, setRegisterStatus] = useState(null);
  const [toast, setToast] = useState(null);

  const fetchDevices = async () => {
    try {
      setLoading(true);
      const res = await api.getDevices();
      setDevices(res.data || []);
    } catch (err) {
      console.error('Failed to load devices:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();

    // Live update when new telemetry arrives
    const unsub = socketService.onTelemetry((reading) => {
      const devId = reading.deviceId || (reading.metadata && reading.metadata.deviceId);
      setDevices(prev =>
        prev.map(d => {
          if (d.deviceId === devId) {
            return {
              ...d,
              lastSeen: reading.timestamp,
              lastReading: {
                temperature: reading.temperature,
                pressure: reading.pressure,
                vibration: reading.vibration,
                humidity: reading.humidity
              }
            };
          }
          return d;
        })
      );
    });

    return () => unsub();
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const res = await api.registerDevice(formData);
      setRegisterStatus({ success: true, message: `Device ${formData.deviceId} registered successfully!` });
      setFormData({ deviceId: '', name: '', type: 'Turbine Sensor', location: 'Factory Floor Block-A' });
      fetchDevices();
      setTimeout(() => {
        setRegisterStatus(null);
        setModalOpen(false);
      }, 2000);
    } catch (err) {
      setRegisterStatus({ success: false, message: err.response?.data?.error || err.message });
    }
  };

  const handleDeleteDevice = async (deviceId) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete device '${deviceId}'?\n\nThis will permanently delete the device registration, along with all associated historical telemetry and alerts.\n(Deletion is blocked if the device is currently used in any workflow).`
    );
    if (!confirmed) return;

    try {
      const res = await api.deleteDevice(deviceId);
      setToast({
        success: true,
        message: res.message || `Device '${deviceId}' deleted successfully.`
      });
      fetchDevices();
      setTimeout(() => setToast(null), 5000);
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message || 'Failed to delete device.';
      setToast({
        success: false,
        message: errorMsg
      });
      setTimeout(() => setToast(null), 7000);
    }
  };

  return (
    <div style={{ padding: '24px', background: '#090d16', minHeight: 'calc(100vh - 60px)', color: '#f8fafc', boxSizing: 'border-box' }}>
      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            marginBottom: '20px',
            padding: '14px 18px',
            borderRadius: '8px',
            background: toast.success ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
            border: toast.success ? '1px solid #10b981' : '1px solid #ef4444',
            color: toast.success ? '#34d399' : '#f87171',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '13px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {toast.success ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
            <span>{toast.message}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Cpu size={20} color="#38bdf8" />
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>IoT Device Fleet Management</h2>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
            Monitor, register, and manage IoT sensors across the factory floor. Deletion is automatically protected against devices used in workflows.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={fetchDevices}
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
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh
          </button>
          {can('canRegisterDevices') ? (
            <button
              onClick={() => setModalOpen(true)}
              style={{
                background: '#2563eb',
                color: '#fff',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Plus size={16} /> Register Device
            </button>
          ) : (
            <span style={{ fontSize: '11px', color: '#94a3b8', background: '#0f172a', border: '1px solid #1e293b', padding: '8px 12px', borderRadius: '6px' }}>
              Read-only ({role})
            </span>
          )}
        </div>
      </div>

      {/* Device Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
        {devices.length === 0 ? (
          <div style={{ gridColumn: '1 / -1', background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '40px', textAlign: 'center', color: '#64748b' }}>
            No devices found in registry. Click "Register Device" above to add your first sensor!
          </div>
        ) : (
          devices.map((device) => {
            const isOnline = Date.now() - new Date(device.lastSeen).getTime() < 30000;
            return (
              <div
                key={device.deviceId}
                style={{
                  background: '#0f172a',
                  border: '1px solid #1e293b',
                  borderRadius: '10px',
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: '#f1f5f9' }}>{device.name}</div>
                    <div style={{ fontSize: '11px', fontFamily: 'monospace', color: '#38bdf8', marginTop: '2px' }}>
                      {device.deviceId}
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: '10px',
                      background: isOnline ? 'rgba(16, 185, 129, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                      color: isOnline ? '#34d399' : '#94a3b8',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      fontWeight: 600
                    }}
                  >
                    {isOnline ? 'ONLINE' : 'STANDBY'}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#94a3b8' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Radio size={12} color="#64748b" /> Type: <span style={{ color: '#cbd5e1' }}>{device.type}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <MapPin size={12} color="#64748b" /> Location: <span style={{ color: '#cbd5e1' }}>{device.location}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Clock size={12} color="#64748b" /> Last Seen:{' '}
                    <span style={{ color: '#cbd5e1' }}>{new Date(device.lastSeen).toLocaleTimeString()}</span>
                  </div>
                </div>

                {/* Latest Readings Box */}
                <div style={{ background: '#1e293b', borderRadius: '6px', padding: '10px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', textAlign: 'center' }}>
                  <div>
                    <span style={{ fontSize: '10px', color: '#94a3b8' }}>Temp</span>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: device.lastReading?.temperature > 80 ? '#f87171' : '#f1f5f9' }}>
                      {device.lastReading?.temperature !== undefined ? `${device.lastReading.temperature}°C` : '-'}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '10px', color: '#94a3b8' }}>Pressure</span>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#f1f5f9' }}>
                      {device.lastReading?.pressure !== undefined ? `${device.lastReading.pressure} kPa` : '-'}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '10px', color: '#94a3b8' }}>Vibration</span>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#f1f5f9' }}>
                      {device.lastReading?.vibration !== undefined ? `${device.lastReading.vibration} mm` : '-'}
                    </div>
                  </div>
                </div>

                {/* Card Action Footer: Delete Device Option (Admin only) */}
                {can('canDeleteDevices') && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '6px', borderTop: '1px solid #1e293b' }}>
                    <button
                      onClick={() => handleDeleteDevice(device.deviceId)}
                      title={`Delete device ${device.deviceId}`}
                      style={{
                        background: 'rgba(239, 68, 68, 0.1)',
                        color: '#ef4444',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        borderRadius: '6px',
                        padding: '5px 10px',
                        fontSize: '11px',
                        fontWeight: 500,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
                      }}
                    >
                      <Trash2 size={12} /> Delete Device
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Registration Modal */}
      {modalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ width: '440px', background: '#0f172a', border: '1px solid #334155', borderRadius: '12px', padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', color: '#fff' }}>Register New IoT Device</h3>
              <button onClick={() => setModalOpen(false)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Device ID (Unique identifier)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. TURBINE_003"
                  value={formData.deviceId}
                  onChange={(e) => setFormData({ ...formData, deviceId: e.target.value.toUpperCase() })}
                  style={{ width: '100%', background: '#1e293b', border: '1px solid #334155', color: '#fff', padding: '8px', borderRadius: '6px', fontSize: '12px' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Device Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Main Steam Turbine"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  style={{ width: '100%', background: '#1e293b', border: '1px solid #334155', color: '#fff', padding: '8px', borderRadius: '6px', fontSize: '12px' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Device Type</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  style={{ width: '100%', background: '#1e293b', border: '1px solid #334155', color: '#fff', padding: '8px', borderRadius: '6px', fontSize: '12px' }}
                >
                  <option value="Turbine Sensor">Turbine Sensor</option>
                  <option value="Boiler Sensor">Boiler Sensor</option>
                  <option value="Motor Sensor">Motor Sensor</option>
                  <option value="Pump Sensor">Pump Sensor</option>
                  <option value="Cooling Sensor">Cooling Sensor</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Location</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  style={{ width: '100%', background: '#1e293b', border: '1px solid #334155', color: '#fff', padding: '8px', borderRadius: '6px', fontSize: '12px' }}
                />
              </div>

              {registerStatus && (
                <div style={{ padding: '10px', borderRadius: '6px', fontSize: '12px', background: registerStatus.success ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)', color: registerStatus.success ? '#34d399' : '#f87171' }}>
                  {registerStatus.message}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                <button type="button" onClick={() => setModalOpen(false)} style={{ background: '#1e293b', color: '#94a3b8', border: '1px solid #334155', padding: '8px 14px', borderRadius: '6px', fontSize: '12px', cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>
                  Save Device
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Devices;
