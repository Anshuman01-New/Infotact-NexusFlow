const express = require('express');
const router = express.Router();
const deviceController = require('../controllers/deviceController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

// GET /api/devices - List all devices (All authenticated roles)
router.get('/', requireAuth, deviceController.getDevices);

// POST /api/devices - Register or update device (Admin or Operator)
router.post('/', requireAuth, requireRole('admin', 'operator'), deviceController.registerDevice);

// GET /api/devices/:deviceId - Get specific device (All authenticated roles)
router.get('/:deviceId', requireAuth, deviceController.getDeviceById);

// DELETE /api/devices/:deviceId - Delete registered device (Admin only)
router.delete('/:deviceId', requireAuth, requireRole('admin'), deviceController.deleteDevice);

module.exports = router;
