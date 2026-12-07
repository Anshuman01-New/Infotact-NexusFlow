const axios = require('axios');
const Alert = require('../models/Alert');
const socketHandler = require('../sockets/socketHandler');

/**
 * Alert Service with deduplication, cooldown management,
 * Webhook HTTP dispatching, Mock SMS dispatching, and WebSocket broadcasting.
 */
class AlertService {
  constructor() {
    this.listeners = [];
    this.cooldownMap = new Map();
    this.defaultCooldownMs = 10000;
  }

  onAlert(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  /**
   * Dispatches an alert triggered by a workflow action node
   */
  async dispatch(actionConfig = {}, alertContext = {}) {
    const actionType = actionConfig.actionType || 'SMS Alert';
    const target = actionConfig.target || 'Operator';
    const deviceId = alertContext.deviceId || 'UNKNOWN_DEVICE';
    const workflowId = alertContext.workflowId ? String(alertContext.workflowId) : 'unassigned';

    // 1. Cooldown & Deduplication check
    const cooldownKey = `${workflowId}_${deviceId}_${actionType}_${alertContext.operator}_${alertContext.threshold}`;
    const now = Date.now();
    const cooldownDuration = actionConfig.cooldownMs !== undefined ? actionConfig.cooldownMs : this.defaultCooldownMs;
    const lastFired = this.cooldownMap.get(cooldownKey) || 0;

    if (now - lastFired < cooldownDuration) {
      const remainingSec = Math.ceil((cooldownDuration - (now - lastFired)) / 1000);
      console.log(`[AlertService] ⏳ Cooldown active for ${deviceId} (${remainingSec}s remaining). Suppressed duplicate alert.`);
      return null;
    }

    this.cooldownMap.set(cooldownKey, now);

    // 2. Prepare Alert Record
    const conditionDesc = `${alertContext.metric || 'value'} ${alertContext.operator} ${alertContext.threshold}`;
    const alertRecord = {
      workflowId: alertContext.workflowId || null,
      workflowName: alertContext.workflowName || 'Workflow Rule',
      deviceId,
      conditionDescription: conditionDesc,
      value: alertContext.value,
      threshold: alertContext.threshold,
      actionTaken: `${actionType} -> ${target}`,
      status: 'active',
      timestamp: alertContext.timestamp ? new Date(alertContext.timestamp) : new Date()
    };

    console.log(`[AlertService] 🚨 Dispatched ${actionType} for [${deviceId}]! Metric: ${alertContext.metric}=${alertContext.value} (Rule: ${conditionDesc})`);

    // 3. Channel specific execution
    const isWebhook = actionType.toLowerCase().includes('webhook');
    const isSMS = actionType.toLowerCase().includes('sms');

    if (isWebhook) {
      await this.dispatchWebhook(target, alertRecord, actionConfig);
    } else if (isSMS) {
      this.dispatchMockSMS(target, alertRecord, actionConfig);
    }

    // 4. Persist to MongoDB
    try {
      const saved = await Alert.create(alertRecord);
      alertRecord._id = saved._id;
    } catch (err) {
      console.warn('[AlertService] Failed to persist alert in MongoDB:', err.message);
    }

    // 5. Broadcast in real time via Socket.IO
    socketHandler.broadcastAlert(alertRecord);

    // 6. Notify in-process subscribers
    this.listeners.forEach(fn => {
      try {
        fn(alertRecord);
      } catch (err) {
        console.error('[AlertService] Listener callback error:', err);
      }
    });

    return alertRecord;
  }

  /**
   * Real or simulated Webhook HTTP POST dispatch
   */
  async dispatchWebhook(targetUrl, alertRecord, actionConfig) {
    // Test for mock webhook
    if (!targetUrl || !targetUrl.startsWith('http') || targetUrl.includes('mock') || targetUrl.includes('.internal')) {
      console.log(`[AlertService] [MOCK WEBHOOK] Target: ${targetUrl || 'default-sink'} | Payload:`, JSON.stringify(alertRecord));
      return { status: 200, mock: true };
    }

    try {
      console.log(`[AlertService] [HTTP WEBHOOK] Posting to: ${targetUrl}...`);
      const response = await axios.post(targetUrl, {
        event: 'nexusflow.alert',
        alert: alertRecord,
        metadata: {
          dispatchedAt: new Date().toISOString(),
          source: 'NexusFlow IoT Rule Engine'
        }
      }, { timeout: 4000 });

      console.log(`[AlertService] [HTTP WEBHOOK] Success: HTTP ${response.status}`);
      return { status: response.status, data: response.data };
    } catch (err) {
      console.warn(`[AlertService] [HTTP WEBHOOK] Delivery failed to ${targetUrl}: ${err.message}. (Recorded alert locally)`);
      return { status: 500, error: err.message };
    }
  }

  /**
   * Mock SMS dispatcher
   */
  dispatchMockSMS(recipient, alertRecord, actionConfig) {
    const textMsg = actionConfig.template ||
      `[NEXUSFLOW ALERT] ${alertRecord.deviceId} triggered '${alertRecord.conditionDescription}'. Current value: ${alertRecord.value}`;
    console.log(`[AlertService] [MOCK SMS DISPATCH] To: ${recipient} | Msg: "${textMsg}" | Time: ${new Date().toISOString()}`);
    return {
      status: 'sent',
      messageSid: `SM_${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
      to: recipient,
      body: textMsg
    };
  }

  /**
   * Clear cooldown cache (helpful for testing)
   */
  resetCooldowns() {
    this.cooldownMap.clear();
  }
}

module.exports = new AlertService();
