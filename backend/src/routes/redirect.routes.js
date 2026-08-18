import { Router } from 'express';
import { redirectController } from '../controllers/redirect.controller.js';

const router = Router();

// GET /:shortCode (Short URL redirection & async click logging)
router.get('/:shortCode', redirectController.redirect);

export default router;
