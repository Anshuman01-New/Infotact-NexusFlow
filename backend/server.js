require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { connectDB } = require('./config/database');
const telemetryRoutes = require('./routes/telemetryRoutes');
const deviceRoutes = require('./routes/deviceRoutes');
const workflowRoutes = require('./routes/workflowRoutes');
const alertRoutes = require('./routes/alertRoutes');
const userRoutes = require('./routes/userRoutes');
const { initClerkMiddleware, isClerkConfigured } = require('./middleware/authMiddleware');
const ruleEngine = require('./services/ruleEngine');
const socketHandler = require('./sockets/socketHandler');

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(initClerkMiddleware());

// Health Check API
app.get('/api/health', (req, res) => {
  const mongoose = require('mongoose');
  const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';

  res.json({
    status: 'ok',
    service: 'NexusFlow Ingestion & Rule Engine API',
    version: '1.5.0',
    timestamp: new Date().toISOString(),
    auth: {
      provider: 'Clerk',
      configured: isClerkConfigured()
    },
    database: {
      status: dbStatus,
      engine: 'MongoDB Time-Series'
    },
    ruleEngine: ruleEngine.getStatus(),
    uptime: process.uptime()
  });
});

// API Routes
app.use('/api/users', userRoutes);
app.use('/api/telemetry', telemetryRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/workflows', workflowRoutes);
app.use('/api/alerts', alertRoutes);

// Fallback 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Endpoint not found' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('[Server Error]', err.stack);
  res.status(500).json({
    success: false,
    error: err.message || 'Internal Server Error'
  });
});

// Start Server with WebSockets (Socket.IO)
async function startServer() {
  await connectDB();
  await ruleEngine.initialize();

  const server = http.createServer(app);
  socketHandler.initSocket(server);

  server.listen(PORT, () => {
    console.log(`\n==================================================`);
    console.log(`  NexusFlow Backend running on http://localhost:${PORT}`);
    console.log(`  WebSocket Server : ws://localhost:${PORT}`);
    console.log(`  Health Check     : http://localhost:${PORT}/api/health`);
    console.log(`  Telemetry API    : http://localhost:${PORT}/api/telemetry`);
    console.log(`  Device API       : http://localhost:${PORT}/api/devices`);
    console.log(`  Workflow API     : http://localhost:${PORT}/api/workflows`);
    console.log(`  Alert API        : http://localhost:${PORT}/api/alerts`);
    console.log(`==================================================\n`);
  });

  const shutdown = () => {
    console.log('\nShutting down NexusFlow backend gracefully...');
    server.close(() => {
      console.log('HTTP and WebSocket server closed.');
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

// Only auto-start when executed directly
if (require.main === module) {
  startServer();
}

module.exports = app;
