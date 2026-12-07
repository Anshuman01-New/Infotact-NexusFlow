const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

// Authenticated user profile & permissions
router.get('/me', requireAuth, userController.getCurrentUser);

// Admin-only user & RBAC management
router.get('/', requireAuth, requireRole('admin'), userController.getAllUsers);
router.patch('/:id/role', requireAuth, requireRole('admin'), userController.updateUserRole);
router.patch('/:id/status', requireAuth, requireRole('admin'), userController.updateUserStatus);

module.exports = router;
