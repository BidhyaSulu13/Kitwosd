import express from 'express';
import {
  createAdmission,
  createContact,
  getHealth,
  getSiteData,
} from '../controllers/publicController.js';
import { upload } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/health', getHealth);
router.get('/site-data', getSiteData);
router.post('/admissions', upload.single('receipt'), createAdmission);
router.post('/contacts', upload.single('attachment'), createContact);

export default router;
