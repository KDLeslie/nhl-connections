/* Purpose: Register UC-23 lobby-chat routes with participant auth and structured chat error handling. */
import express from 'express';
import { createChatErrorHandler } from '../errors/chatErrorResponse.js';
import {
  createGetLobbyChatHistoryHandler,
  createPostLobbyChatMessageHandler
} from './lobbyChatController.js';

/**
 * Create the lobby-chat router.
 * @param {{
 *   chatSendService: ReturnType<import('../../lobby/chat/chatSendService.js').createChatSendService>,
 *   requireLobbyParticipant: ReturnType<import('../../auth/requireLobbyParticipant.js').createRequireLobbyParticipant>
 * }} options
 */
export function createLobbyChatRouter({
  chatSendService,
  requireLobbyParticipant
}) {
  const router = express.Router();
  const requireParticipant = requireLobbyParticipant.requireLobbyParticipant();

  router.get(
    '/lobbies/:lobbyId/chat/messages',
    requireParticipant,
    createGetLobbyChatHistoryHandler({
      chatSendService
    })
  );
  router.post(
    '/lobbies/:lobbyId/chat/messages',
    requireParticipant,
    createPostLobbyChatMessageHandler({
      chatSendService
    })
  );
  router.use(createChatErrorHandler());

  return router;
}
