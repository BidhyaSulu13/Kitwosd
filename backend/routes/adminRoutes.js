import express from 'express';
import {
  adminLogin,
  createResource,
  deleteAdmission,
  deleteContact,
  deleteResource,
  getAdmissions,
  getContacts,
  getOverview,
  listResource,
  updateAdmissionStatus,
  updateContactStatus,
} from '../controllers/adminController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/login', adminLogin);
router.get('/overview', requireAdmin, getOverview);

router.get('/admissions', requireAdmin, getAdmissions);
router.put('/admissions/:id', requireAdmin, updateAdmissionStatus);
router.delete('/admissions/:id', requireAdmin, deleteAdmission);

router.get('/contacts', requireAdmin, getContacts);
router.put('/contacts/:id', requireAdmin, updateContactStatus);
router.delete('/contacts/:id', requireAdmin, deleteContact);

router.get('/:resource', requireAdmin, listResource);
router.post('/:resource', requireAdmin, createResource);
router.delete('/:resource/:id', requireAdmin, deleteResource);

export default router;
