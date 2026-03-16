/* Purpose: Expose UC-23 lobby-chat history and send handlers on top of the chat domain service. */

/**
 * Create the chat history handler.
 * @param {{
 *   chatSendService: ReturnType<import('../../lobby/chat/chatSendService.js').createChatSendService>
 * }} options
 */
export function createGetLobbyChatHistoryHandler({ chatSendService }) {
  return (request, response, next) => {
    try {
      const history = chatSendService.getHistory({
        lobbyId: request.params.lobbyId,
        participant: request.lobbyChatContext.participant
      });
      response.status(200).json(history);
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Create the chat send handler.
 * @param {{
 *   chatSendService: ReturnType<import('../../lobby/chat/chatSendService.js').createChatSendService>
 * }} options
 */
export function createPostLobbyChatMessageHandler({ chatSendService }) {
  return (request, response, next) => {
    try {
      const result = chatSendService.sendMessage({
        clientMessageId: request.body?.clientMessageId,
        content: request.body?.content,
        lobbyId: request.params.lobbyId,
        participant: request.lobbyChatContext.participant
      });
      if (result.kind === 'duplicate') {
        response.status(409).json({
          clientMessageId: result.clientMessageId,
          duplicate: true,
          ...(result.existingMessage ? { existingMessage: result.existingMessage } : {})
        });
        return;
      }

      response.status(201).json(result.message);
    } catch (error) {
      next(error);
    }
  };
}
