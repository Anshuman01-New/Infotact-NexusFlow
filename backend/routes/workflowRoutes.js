const express = require('express');
const router = express.Router();
const workflowController = require('../controllers/workflowController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

// Graph Validation & Testing (All authenticated users can validate and simulate)
router.post('/validate', requireAuth, workflowController.validateWorkflow);
router.post('/compile-test', requireAuth, workflowController.testCompileWorkflow);

// Engine Status (All authenticated users)
router.get('/engine/status', requireAuth, workflowController.getEngineStatus);

// CRUD (Read: All authenticated; Write/Toggle/Delete: Admin or Operator)
router.get('/', requireAuth, workflowController.getWorkflows);
router.post('/', requireAuth, requireRole('admin', 'operator'), workflowController.createWorkflow);
router.get('/:id', requireAuth, workflowController.getWorkflowById);
router.put('/:id', requireAuth, requireRole('admin', 'operator'), workflowController.updateWorkflow);
router.delete('/:id', requireAuth, requireRole('admin', 'operator'), workflowController.deleteWorkflow);
router.patch('/:id/toggle', requireAuth, requireRole('admin', 'operator'), workflowController.toggleWorkflow);

module.exports = router;
