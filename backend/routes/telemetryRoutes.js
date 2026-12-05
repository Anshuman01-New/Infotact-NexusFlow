const express = require('express');
const router = express.Router();
const telemetryController = require('../controllers/telemetryController');
const { requireAuth, requireIngestAuth } = require('../middleware/authMiddleware');

// POST /api/telemetry - Ingest single reading (Device API key OR Admin/Operator)
router.post('/', requireIngestAuth, telemetryController.ingestTelemetry);

// POST /api/telemetry/batch - Ingest batch readings (Device API key OR Admin/Operator)
router.post('/batch', requireIngestAuth, telemetryController.batchIngestTelemetry);

// GET /api/telemetry - Query telemetry readings (All authenticated roles)
router.get('/', requireAuth, telemetryController.getTelemetry);

// GET /api/telemetry/latest - Get latest reading(s) (All authenticated roles)
router.get('/latest', requireAuth, telemetryController.getLatestTelemetry);

// GET /api/telemetry/stats - Get time-series collection statistics (All authenticated roles)
router.get('/stats', requireAuth, telemetryController.getTelemetryStats);

module.exports = router;
