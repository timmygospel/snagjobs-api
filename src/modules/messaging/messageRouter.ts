import { Router } from 'express';
import { authenticate } from '@common/middleware/authenticate';
import { sendMessage, getMessages } from './messageController';

/**
 * Router for job messaging.
 * Mounted at /jobs/:id/messages in app.ts.
 * Access control (customer or interested/accepted trader) is enforced in the use cases.
 *
 * POST /jobs/:id/messages – send a message
 * GET  /jobs/:id/messages – list messages oldest → newest
 */
const router = Router({ mergeParams: true });

router.post('/', authenticate, sendMessage);
router.get('/', authenticate, getMessages);

export default router;
