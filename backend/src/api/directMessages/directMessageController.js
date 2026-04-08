/* Purpose: Handle UC-24 direct-message thread, send, hide, and moderation-audit HTTP requests. */

/**
 * Create the direct-message controller.
 * @param {{
 *   directMessageModerationService: ReturnType<import('../../services/directMessages/directMessageModerationService.js').createDirectMessageModerationService>,
 *   directMessageService: ReturnType<import('../../services/directMessages/directMessageService.js').createDirectMessageService>
 * }} options
 */
export function createDirectMessageController({
  directMessageModerationService,
  directMessageService
}) {
  return {
    getInbox(request, response, next) {
      try {
        const parsedLimit = Number.parseInt(String(request.query.limit ?? '10'), 10);
        const limit = Number.isFinite(parsedLimit) && parsedLimit > 0
          ? Math.min(parsedLimit, 20)
          : 10;

        response.status(200).json({
          items: directMessageService.listInbox({
            limit,
            requesterId: request.directMessageAccess.session.accountId
          })
        });
      } catch (error) {
        next(error);
      }
    },
    getModerationEvent(request, response, next) {
      try {
        response.status(200).json(
          directMessageModerationService.getModerationEvent(request.params.eventId)
        );
      } catch (error) {
        next(error);
      }
    },
    getThread(request, response, next) {
      try {
        response.status(200).json(
          directMessageService.getThread({
            friendId: request.params.friendId,
            requesterId: request.directMessageAccess.session.accountId
          })
        );
      } catch (error) {
        next(error);
      }
    },
    hideThread(request, response, next) {
      try {
        directMessageService.hideThread({
          friendId: request.params.friendId,
          requesterId: request.directMessageAccess.session.accountId
        });
        response.status(204).send();
      } catch (error) {
        next(error);
      }
    },
    sendMessage(request, response, next) {
      try {
        response.status(201).json(
          directMessageService.sendMessage({
            clientMessageId: request.body?.clientMessageId,
            content: request.body?.content,
            friendId: request.params.friendId,
            requesterId: request.directMessageAccess.session.accountId
          })
        );
      } catch (error) {
        next(error);
      }
    }
  };
}
