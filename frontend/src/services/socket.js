import { io } from 'socket.io-client';

class SocketService {
  constructor() {
    this.socket = null;
    this.listeners = new Map();
    this.isConnected = false;
    this.tokenGetter = null;
  }

  setTokenGetter(getterFn) {
    this.tokenGetter = getterFn;
  }

  // url = 'http://localhost:5000'
  connect(url = 'https://nexusflow-oqao.onrender.com', tokenGetter = null) {
    if (tokenGetter) {
      this.tokenGetter = tokenGetter;
    }
    if (this.socket && this.socket.connected) return;

    this.socket = io(url, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      auth: async (cb) => {
        if (this.tokenGetter) {
          try {
            const token = await this.tokenGetter();
            cb(token ? { token } : {});
            return;
          } catch (err) {
            console.warn('[SocketService] Failed to attach Clerk token:', err);
          }
        }
        cb({});
      }
    });

    this.socket.on('connect', () => {
      this.isConnected = true;
      console.log(`[SocketService] 🔌 Connected to NexusFlow backend (${this.socket.id})`);
      this._emitInternal('connection:change', true);
    });

    this.socket.on('disconnect', (reason) => {
      this.isConnected = false;
      console.log(`[SocketService] ❌ Disconnected from backend (${reason})`);
      this._emitInternal('connection:change', false);
    });

    // Re-bind registered listeners
    this.listeners.forEach((callbacks, event) => {
      callbacks.forEach(cb => {
        this.socket.on(event, cb);
      });
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);

    if (this.socket) {
      this.socket.on(event, callback);
    }

    return () => this.off(event, callback);
  }

  off(event, callback) {
    if (!this.listeners.has(event)) return;
    const callbacks = this.listeners.get(event).filter(cb => cb !== callback);
    this.listeners.set(event, callbacks);

    if (this.socket) {
      this.socket.off(event, callback);
    }
  }

  _emitInternal(event, data) {
    const cbs = this.listeners.get(event) || [];
    cbs.forEach(cb => cb(data));
  }

  onTelemetry(callback) {
    return this.on('telemetry:new', callback);
  }

  onAlert(callback) {
    return this.on('alert:new', callback);
  }

  onPipelineStep(callback) {
    return this.on('pipeline:step', callback);
  }

  onEngineStatus(callback) {
    return this.on('engine:status', callback);
  }
}

export const socketService = new SocketService();
export default socketService;
