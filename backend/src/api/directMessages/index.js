/* Purpose: Register the UC-24 direct-message HTTP endpoints and their role guards. */
import express from 'express';
import { createDirectMessageController } from './directMessageController.js';

/**
 * Create the direct-message router.
 * @param {{
 *   directMessageAccessGuard: ReturnType<import('../../auth/directMessageAccessGuard.js').createDirectMessageAccessGuard>,
 *   directMessageModerationService: ReturnType<import('../../services/directMessages/directMessageModerationService.js').createDirectMessageModerationService>,
 *   directMessageService: ReturnType<import('../../services/directMessages/directMessageService.js').createDirectMessageService>
 * }} options
 */
export function createDirectMessagesRouter({
  directMessageAccessGuard,
  directMessageModerationService,
  directMessageService
}) {
  const router = express.Router();
  const controller = createDirectMessageController({
    directMessageModerationService,
    directMessageService
  });

  router.get(
    '/direct-messages/inbox',
    directMessageAccessGuard.requireRegisteredUser(),
    (request, response, next) => {
      controller.getInbox(request, response, next);
    }
  );
  router.get(
    '/friends/:friendId/dm-thread',
    directMessageAccessGuard.requireRegisteredUser(),
    (request, response, next) => {
      controller.getThread(request, response, next);
    }
  );
  router.delete(
    '/friends/:friendId/dm-thread',
    directMessageAccessGuard.requireRegisteredUser(),
    (request, response, next) => {
      controller.hideThread(request, response, next);
    }
  );
  router.post(
    '/friends/:friendId/dm-thread/messages',
    directMessageAccessGuard.requireRegisteredUser(),
    (request, response, next) => {
      controller.sendMessage(request, response, next);
    }
  );
  router.get(
    '/admin/direct-message-moderation-events/:eventId',
    directMessageAccessGuard.requireAdminUser(),
    (request, response, next) => {
      controller.getModerationEvent(request, response, next);
    }
  );

  return router;
}
