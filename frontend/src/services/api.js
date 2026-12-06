import axios from 'axios';

// Connect to backend (relative path uses Vite proxy, or direct localhost:5000)
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 10000
});

let tokenGetter = null;

export function setAuthTokenGetter(getterFn) {
  tokenGetter = getterFn;
}

// Attach Clerk session JWT automatically on every API request
apiClient.interceptors.request.use(
  async (config) => {
    if (tokenGetter) {
      try {
        const token = await tokenGetter();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      } catch (err) {
        console.warn('[API] Failed to retrieve Clerk session token:', err);
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const api = {
  // System Health
  checkHealth: async () => {
    const response = await apiClient.get('/health');
    return response.data;
  },

  // Users & RBAC (Clerk Auth)
  getCurrentUser: async () => {
    const response = await apiClient.get('/users/me');
    return response.data;
  },

  getAllUsers: async () => {
    const response = await apiClient.get('/users');
    return response.data;
  },

  updateUserRole: async (id, role) => {
    const response = await apiClient.patch(`/users/${id}/role`, { role });
    return response.data;
  },

  updateUserStatus: async (id, isActive) => {
    const response = await apiClient.patch(`/users/${id}/status`, { isActive });
    return response.data;
  },

  // Telemetry Ingestion & Querying
  ingestTelemetry: async (reading) => {
    const response = await apiClient.post('/telemetry', reading);
    return response.data;
  },

  ingestBatchTelemetry: async (readings) => {
    const response = await apiClient.post('/telemetry/batch', readings);
    return response.data;
  },

  getTelemetry: async (params = {}) => {
    const response = await apiClient.get('/telemetry', { params });
    return response.data;
  },

  getLatestTelemetry: async (deviceId) => {
    const response = await apiClient.get('/telemetry/latest', {
      params: deviceId ? { deviceId } : {}
    });
    return response.data;
  },

  getTelemetryStats: async () => {
    const response = await apiClient.get('/telemetry/stats');
    return response.data;
  },

  // Device Registry
  getDevices: async () => {
    const response = await apiClient.get('/devices');
    return response.data;
  },

  registerDevice: async (deviceData) => {
    const response = await apiClient.post('/devices', deviceData);
    return response.data;
  },

  getDeviceById: async (deviceId) => {
    const response = await apiClient.get(`/devices/${deviceId}`);
    return response.data;
  },

  deleteDevice: async (deviceId) => {
    const response = await apiClient.delete(`/devices/${deviceId}`);
    return response.data;
  },

  // Week 2: Workflows & Stream Compiler
  validateWorkflow: async (graph) => {
    const response = await apiClient.post('/workflows/validate', { graph });
    return response.data;
  },

  testCompileWorkflow: async (graph, mockReadings) => {
    const response = await apiClient.post('/workflows/compile-test', {
      graph,
      mockReadings
    });
    return response.data;
  },

  getWorkflows: async () => {
    const response = await apiClient.get('/workflows');
    return response.data;
  },

  getWorkflowById: async (id) => {
    const response = await apiClient.get(`/workflows/${id}`);
    return response.data;
  },

  createWorkflow: async (workflowData) => {
    const response = await apiClient.post('/workflows', workflowData);
    return response.data;
  },

  updateWorkflow: async (id, workflowData) => {
    const response = await apiClient.put(`/workflows/${id}`, workflowData);
    return response.data;
  },

  deleteWorkflow: async (id) => {
    const response = await apiClient.delete(`/workflows/${id}`);
    return response.data;
  },

  toggleWorkflow: async (id) => {
    const response = await apiClient.patch(`/workflows/${id}/toggle`);
    return response.data;
  },

  getEngineStatus: async () => {
    const response = await apiClient.get('/workflows/engine/status');
    return response.data;
  },

  // Week 3 & 4: Alerts
  getAlerts: async (params = {}) => {
    const response = await apiClient.get('/alerts', { params });
    return response.data;
  },

  acknowledgeAlert: async (id) => {
    const response = await apiClient.patch(`/alerts/${id}/acknowledge`);
    return response.data;
  },

  resolveAlert: async (id) => {
    const response = await apiClient.patch(`/alerts/${id}/resolve`);
    return response.data;
  },

  deleteAlert: async (id) => {
    const response = await apiClient.delete(`/alerts/${id}`);
    return response.data;
  },

  testWebhook: async (target, samplePayload) => {
    const response = await apiClient.post('/alerts/test-webhook', { target, samplePayload });
    return response.data;
  }
};

export default api;
