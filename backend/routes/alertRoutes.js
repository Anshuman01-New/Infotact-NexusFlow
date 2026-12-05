const express = require('express');
const router = express.Router();
const alertController = require('../controllers/alertController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

router.get('/', requireAuth, alertController.getAlerts);
router.patch('/:id/acknowledge', requireAuth, requireRole('admin', 'operator'), alertController.acknowledgeAlert);
router.patch('/:id/resolve', requireAuth, requireRole('admin', 'operator'), alertController.resolveAlert);
router.delete('/:id', requireAuth, requireRole('admin'), alertController.deleteAlert);
router.post('/test-webhook', requireAuth, requireRole('admin', 'operator'), alertController.testWebhook);

module.exports = router;
