import React, { useState, useEffect, useRef } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';
import api from '../services/api';
import socketService from '../services/socket';
import { useNexusAuth } from '../context/AuthContext';
import {
  Activity,
  Cpu,
  Layers,
  BellRing,
  AlertTriangle,
  CheckCircle,
  Database,
  Radio,
  Clock,
  ArrowUpRight,
  TrendingUp,
  RefreshCw
} from 'lucide-react';

const DEVICE_COLORS = {
  TURBINE_001: '#38bdf8',
  TURBINE_002: '#818cf8',
  MOTOR_102: '#34d399',
  PUMP_101: '#fbbf24',
  BOILER_005: '#f87171',
  BOILER_201: '#fb923c'
};

const Dashboard = () => {
  const { can } = useNexusAuth();
  const [metricType, setMetricType] = useState('temperature');
  const [chartData, setChartData] = useState([]);
  const [recentReadings, setRecentReadings] = useState([]);
  const [activeAlerts, setActiveAlerts] = useState([]);
  const [stats, setStats] = useState({
    totalReadings: 0,
    activeDevicesCount: 0,
    activeWorkflowsCount: 0,
    activeAlertsCount: 0,
    devices: [],
  });
  const [wsConnected, setWsConnected] = useState(socketService.isConnected);
  const [loading, setLoading] = useState(true);

  // Generate random colors for devices in the chart
  const getColor = (str) => {
    let hash = 0;

    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }

    return `hsl(${Math.abs(hash) % 360}, 70%, 50%)`;
  };

  // Buffer recent readings in ref to throttle state updates smoothly
  const chartBufferRef = useRef([]);

  // Fetch initial data
  const loadInitialData = async () => {
    try {
      const [statsRes, telemetryRes, alertsRes, engineRes] = await Promise.all([
        api.getTelemetryStats().catch(() => ({ stats: null })),
        api.getTelemetry({ limit: 30 }),
        api.getAlerts({ status: 'active', limit: 10 }),
        api.getEngineStatus().catch(() => ({ data: { activeWorkflowsCount: 0 } }))
      ]);     

      if (statsRes.stats) {
        setStats(prev => ({
          ...prev,
          totalReadings: statsRes.stats.totalReadings,
          activeDevicesCount: statsRes.stats.activeDevicesCount,
          devices: statsRes.stats.devices
        }));
      }

      if (engineRes.data) {
        setStats(prev => ({
          ...prev,
          activeWorkflowsCount: engineRes.data.activeWorkflowsCount
        }));
      }

      if (alertsRes.data) {
        setActiveAlerts(alertsRes.data);
        setStats(prev => ({ ...prev, activeAlertsCount: alertsRes.activeCount || alertsRes.data.length }));
      }

      // Populate chart with historical data (reversed for chronological order)
      if (telemetryRes.data && telemetryRes.data.length > 0) {
        const chronological = [...telemetryRes.data].reverse();
        setRecentReadings(chronological.slice(-12));

        // Group into timestamp buckets for chart
        const initialPoints = chronological.map(r => {
          const dev = r.metadata ? r.metadata.deviceId : r.deviceId;
          return {
            time: new Date(r.timestamp).toLocaleTimeString(),
            [dev]: r[metricType],
            timestamp: r.timestamp
          };
        });
        chartBufferRef.current = initialPoints.slice(-25);
        setChartData(chartBufferRef.current);
      }
    } catch (err) {
      console.error('[Dashboard] Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();

    // Ensure socket connected
    socketService.connect();
    setWsConnected(socketService.isConnected);

    const unsubConn = socketService.on('connection:change', (status) => {
      setWsConnected(status);
    });

    // Real-time telemetry feed listener
    const unsubTelemetry = socketService.onTelemetry((reading) => {
      const devId = reading.deviceId || (reading.metadata && reading.metadata.deviceId);
      const val = reading[metricType];
      const timeStr = new Date(reading.timestamp || Date.now()).toLocaleTimeString();

      // Update recent readings list
      setRecentReadings(prev => [reading, ...prev.slice(0, 11)]);

      // Update chart stream
      const newPoint = {
        time: timeStr,
        [devId]: val,
        timestamp: reading.timestamp
      };

      chartBufferRef.current = [...chartBufferRef.current.slice(-24), newPoint];
      setChartData([...chartBufferRef.current]);

      // Update counters
      setStats(prev => ({
        ...prev,
        totalReadings: prev.totalReadings + 1
      }));
    });

    // Real-time alert listener
    const unsubAlert = socketService.onAlert((alert) => {
      setActiveAlerts(prev => [alert, ...prev.slice(0, 9)]);
      setStats(prev => ({ ...prev, activeAlertsCount: prev.activeAlertsCount + 1 }));
    });

    return () => {
      unsubConn();
      unsubTelemetry();
      unsubAlert();
    };
  }, [metricType]);

  const handleAcknowledge = async (id) => {
    try {
      await api.acknowledgeAlert(id);
      setActiveAlerts(prev => prev.filter(a => a._id !== id));
      setStats(prev => ({ ...prev, activeAlertsCount: Math.max(0, prev.activeAlertsCount - 1) }));
    } catch (err) {
      console.error('Failed to acknowledge alert:', err);
    }
  };

  return (
    <div style={{ padding: '24px', background: '#090d16', minHeight: 'calc(100vh - 60px)', color: '#f8fafc', boxSizing: 'border-box' }}>
      {/* Top Banner & KPI Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        {/* Connected Devices */}
        <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#94a3b8', fontSize: '12px' }}>
            <span>Active IoT Devices (Received a Telemetry)</span>
            <Cpu size={18} color="#38bdf8" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 700, color: '#f1f5f9', marginTop: '6px' }}>
            {stats.activeDevicesCount}
          </div>
          <div style={{ fontSize: '11px', color: '#34d399', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#34d399' }} />
            Connected & Streaming
          </div>
        </div>

        {/* Active Workflows */}
        <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#94a3b8', fontSize: '12px' }}>
            <span>RxJS Active Pipelines</span>
            <Layers size={18} color="#818cf8" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 700, color: '#f1f5f9', marginTop: '6px' }}>
            {stats.activeWorkflowsCount}
          </div>
          <div style={{ fontSize: '11px', color: '#818cf8', marginTop: '4px' }}>
            Evaluating streaming telemetry
          </div>
        </div>

        {/* Active Alerts */}
        <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#94a3b8', fontSize: '12px' }}>
            <span>Active Alerts</span>
            <BellRing size={18} color="#f87171" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 700, color: stats.activeAlertsCount > 0 ? '#ef4444' : '#f1f5f9', marginTop: '6px' }}>
            {stats.activeAlertsCount}
          </div>
          <div style={{ fontSize: '11px', color: stats.activeAlertsCount > 0 ? '#f87171' : '#64748b', marginTop: '4px' }}>
            {stats.activeAlertsCount > 0 ? 'Requires operator attention' : 'All systems normal'}
          </div>
        </div>

        {/* Total Readings Ingested */}
        <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#94a3b8', fontSize: '12px' }}>
            <span>Ingested Readings</span>
            <Database size={18} color="#fbbf24" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 700, color: '#f1f5f9', marginTop: '6px' }}>
            {stats.totalReadings.toLocaleString()}
          </div>
          <div style={{ fontSize: '11px', color: '#38bdf8', marginTop: '4px' }}>
            MongoDB Time-Series Storage
          </div>
        </div>
      </div>

      {/* Main Grid: Chart on Left, Live Alert & Feed on Right */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px', marginBottom: '24px' }}>
        {/* Left: Recharts Live Telemetry Stream */}
        <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '20px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <TrendingUp size={18} color="#38bdf8" />
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>
                  Real-Time Telemetry Stream
                </h3>
              </div>
              <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#64748b' }}>
                Live WebSocket push updates from active IoT devices
              </p>
            </div>

            {/* Metric Selector Buttons */}
            <div style={{ display: 'flex', gap: '6px', background: '#1e293b', padding: '4px', borderRadius: '8px' }}>
              {['temperature', 'pressure', 'vibration', 'humidity'].map((m) => (
                <button
                  key={m}
                  onClick={() => setMetricType(m)}
                  style={{
                    background: metricType === m ? '#2563eb' : 'transparent',
                    color: metricType === m ? '#fff' : '#94a3b8',
                    border: 'none',
                    padding: '5px 12px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    textTransform: 'capitalize'
                  }}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Recharts Component */}
          <div style={{ width: '100%', height: '340px', marginTop: '10px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  domain={['auto', 'auto']}
                  unit={metricType === 'temperature' ? '°C' : metricType === 'pressure' ? ' kPa' : metricType === 'vibration' ? ' mm' : '%'}
                />
                <Tooltip
                  contentStyle={{ background: '#090d16', border: '1px solid #334155', borderRadius: '8px', fontSize: '12px' }}
                  labelStyle={{ color: '#94a3b8' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                {stats.devices.map((el, id) => {
                  return <Line key={id} type="monotone" dataKey={el} stroke={getColor(el)} strokeWidth={2} dot={true} isAnimationActive={false} />
                })}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Live Active Alerts Feed */}
        <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '20px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BellRing size={16} color="#f87171" />
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>
                Triggered Alerts
              </h3>
            </div>
            <span style={{ fontSize: '11px', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>
              {activeAlerts.length} Active
            </span>
          </div>

          <div style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '340px' }}>
            {activeAlerts.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: '#64748b', fontSize: '12px' }}>
                <CheckCircle size={28} color="#10b981" style={{ margin: '0 auto 8px', display: 'block', opacity: 0.8 }} />
                No active alerts. All evaluated conditions are within safe thresholds.
              </div>
            ) : (
              activeAlerts.map((a, i) => (
                <div
                  key={a._id || i}
                  style={{
                    background: 'rgba(239, 68, 68, 0.08)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    borderRadius: '8px',
                    padding: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontWeight: 600, fontSize: '12px', color: '#fca5a5' }}>
                      {a.deviceId}
                    </span>
                    <span style={{ fontSize: '10px', color: '#94a3b8' }}>
                      {new Date(a.timestamp).toLocaleTimeString()}
                    </span>
                  </div>

                  <div style={{ fontSize: '11px', color: '#cbd5e1' }}>
                    Triggered: <b>{a.conditionDescription}</b> (Value: <span style={{ color: '#f87171', fontWeight: 700 }}>{a.value}</span>)
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' }}>
                    <span style={{ fontSize: '10px', color: '#94a3b8' }}>
                      {a.actionTaken}
                    </span>
                    {a._id && can('canManageAlerts') && (
                      <button
                        onClick={() => handleAcknowledge(a._id)}
                        style={{
                          background: '#1e293b',
                          color: '#e2e8f0',
                          border: '1px solid #334155',
                          padding: '3px 8px',
                          borderRadius: '4px',
                          fontSize: '10px',
                          fontWeight: 500,
                          cursor: 'pointer'
                        }}
                      >
                        Acknowledge
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Live Telemetry Ingestion Activity Stream */}
      <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={18} color="#38bdf8" />
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>
              Live Telemetry Ingestion Activity
            </h3>
          </div>
          <div style={{ fontSize: '11px', color: '#64748b' }}>
            Auto-scrolling stream from Express API &rarr; MongoDB Time-Series
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #334155', color: '#94a3b8', textTransform: 'uppercase', fontSize: '11px' }}>
                <th style={{ padding: '8px 12px' }}>Timestamp</th>
                <th style={{ padding: '8px 12px' }}>Device</th>
                <th style={{ padding: '8px 12px' }}>Temperature</th>
                <th style={{ padding: '8px 12px' }}>Pressure</th>
                <th style={{ padding: '8px 12px' }}>Vibration</th>
                <th style={{ padding: '8px 12px' }}>Humidity</th>
                <th style={{ padding: '8px 12px' }}>Location</th>
                <th style={{ padding: '8px 12px' }}>Ingestion Status</th>
              </tr>
            </thead>
            <tbody>
              {recentReadings.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
                    Waiting for sensor data... Run <code>npm run simulate</code> in backend to stream readings!
                  </td>
                </tr>
              ) : (
                recentReadings.map((r, i) => {
                  const dev = r.metadata ? r.metadata.deviceId : r.deviceId;
                  const loc = r.metadata ? r.metadata.location : 'Factory Floor';
                  return (
                    <tr
                      key={i}
                      style={{
                        borderBottom: '1px solid #1e293b',
                        background: i % 2 === 0 ? 'rgba(30, 41, 59, 0.2)' : 'transparent'
                      }}
                    >
                      <td style={{ padding: '8px 12px', fontFamily: 'monospace', color: '#cbd5e1' }}>
                        {new Date(r.timestamp).toLocaleTimeString()}
                      </td>
                      <td style={{ padding: '8px 12px' }}>
                        <span style={{ color: DEVICE_COLORS[dev] || '#38bdf8', fontWeight: 600, fontFamily: 'monospace' }}>
                          {dev}
                        </span>
                      </td>
                      <td style={{ padding: '8px 12px' }}>
                        <span style={{ color: r.temperature > 80 ? '#f87171' : '#f1f5f9', fontWeight: r.temperature > 80 ? 700 : 400 }}>
                          {r.temperature !== undefined ? `${r.temperature}°C` : '-'}
                        </span>
                      </td>
                      <td style={{ padding: '8px 12px', color: '#cbd5e1' }}>
                        {r.pressure !== undefined ? `${r.pressure} kPa` : '-'}
                      </td>
                      <td style={{ padding: '8px 12px', color: '#cbd5e1' }}>
                        {r.vibration !== undefined ? `${r.vibration} mm/s` : '-'}
                      </td>
                      <td style={{ padding: '8px 12px', color: '#cbd5e1' }}>
                        {r.humidity !== undefined ? `${r.humidity} %` : '-'}
                      </td>
                      <td style={{ padding: '8px 12px', color: '#64748b' }}>
                        {loc}
                      </td>
                      <td style={{ padding: '8px 12px' }}>
                        <span style={{ fontSize: '10px', background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', padding: '2px 6px', borderRadius: '4px' }}>
                          Stored
                        </span>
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

export default Dashboard;
