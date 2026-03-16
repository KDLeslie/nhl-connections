/* Purpose: Provide typed HTTP and realtime helpers for the UC-23 lobby-chat frontend flow. */
import { getJson, postJson } from '../apiClient';
import type { ProfileSessionContext } from '../profileApiClient';

export interface LobbyChatMessage {
  clientMessageId: string;
  content: string;
  createdAt: string;
  deliverySequence: number;
  lobbyId: string;
  messageId: string;
  senderDisplayName: string;
  senderId: string;
}

export interface LobbyChatHistoryPayload {
  historyLimit: number;
  lobbyId: string;
  messages: LobbyChatMessage[];
}

export interface LobbyChatErrorPayload {
  category:
    | 'authentication'
    | 'authorization'
    | 'availability'
    | 'dependency'
    | 'moderation'
    | 'rate_limit'
    | 'validation';
  cooldownEndsAt?: string;
  details?: Record<string, unknown>;
  errorCode: string;
  message: string;
  retryAfterSeconds?: number;
  retryable: boolean;
}

export interface LobbyChatErrorResult extends LobbyChatErrorPayload {
  kind: 'error';
}

export interface LobbyChatDuplicatePayload {
  clientMessageId: string;
  duplicate: true;
  existingMessage?: LobbyChatMessage;
}

export interface LobbyChatHistorySuccessResult {
  history: LobbyChatHistoryPayload;
  kind: 'success';
}

export interface LobbyChatSendSuccessResult {
  kind: 'success';
  message: LobbyChatMessage;
}

export interface LobbyChatDuplicateResult {
  clientMessageId: string;
  existingMessage?: LobbyChatMessage;
  kind: 'duplicate';
}

export interface LobbyChatQueuedResult {
  clientMessageId: string;
  kind: 'queued';
  queued: true;
}

export type LobbyChatHistoryResult = LobbyChatErrorResult | LobbyChatHistorySuccessResult;
export type LobbyChatSendResult =
  | LobbyChatDuplicateResult
  | LobbyChatErrorResult
  | LobbyChatQueuedResult
  | LobbyChatSendSuccessResult;

export type LobbyChatClientEvent =
  | {
      lobbyId: string;
      message: LobbyChatMessage;
      type: 'lobby.chat.message';
    }
  | {
      historyLimit: number;
      lobbyId: string;
      messages: LobbyChatMessage[];
      type: 'lobby.chat.history';
    }
  | {
      chatState: 'locked';
      lobbyId: string;
      message: string;
      type: 'lobby.chat.locked';
    }
  | {
      error: LobbyChatErrorPayload;
      lobbyId: string;
      requestType: 'history' | 'send';
      type: 'lobby.chat.error';
    }
  | {
      clientMessageId: string;
      existingMessageId?: string;
      lobbyId: string;
      type: 'lobby.chat.duplicate_suppressed';
    };

const chatErrorStatuses = new Set([400, 401, 403, 404, 423, 429, 503]);

function cloneEvent<TEvent extends LobbyChatClientEvent>(event: TEvent): TEvent {
  return structuredClone(event);
}

function buildLobbyChatEndpoint(lobbyId: string) {
  return `/api/lobbies/${encodeURIComponent(lobbyId)}/chat/messages`;
}

function createLobbyChatHeaders(
  sessionContext: ProfileSessionContext
): Record<string, string> {
  if (sessionContext.playerType === 'registered_user') {
    return {
      'x-session-id': sessionContext.sessionId
    };
  }

  return {
    'x-guest-session-id': sessionContext.guestSessionId,
    'x-player-role': 'guest_user'
  };
}

function createUnauthenticatedResult(): LobbyChatErrorResult {
  return {
    category: 'authentication',
    errorCode: 'CHAT_UNAUTHENTICATED',
    kind: 'error',
    message: 'Authentication is required to access lobby chat.',
    retryable: false
  };
}

function mapChatError(
  status: number,
  payload: LobbyChatErrorPayload
): LobbyChatErrorResult | null {
  if (!chatErrorStatuses.has(status)) {
    return null;
  }

  return {
    ...payload,
    kind: 'error'
  };
}

/**
 * Create the local lobby-chat event client used by tests and optimistic UI sync.
 */
export function createLobbyChatEventsClient() {
  const events: LobbyChatClientEvent[] = [];
  const listeners = new Set<(event: LobbyChatClientEvent) => void>();

  return {
    listEvents() {
      return events.map(cloneEvent);
    },
    publish<TEvent extends LobbyChatClientEvent>(event: TEvent) {
      const clonedEvent = cloneEvent(event);
      events.push(clonedEvent);

      for (const listener of listeners) {
        listener(cloneEvent(clonedEvent));
      }

      return cloneEvent(clonedEvent);
    },
    subscribe(listener: (event: LobbyChatClientEvent) => void) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    }
  };
}

/**
 * Load the recent lobby-chat history for a participant.
 */
export async function getLobbyChatHistory({
  lobbyId,
  sessionContext
}: {
  lobbyId: string;
  sessionContext: ProfileSessionContext | null;
}): Promise<LobbyChatHistoryResult> {
  if (!sessionContext) {
    return createUnauthenticatedResult();
  }

  const response = await getJson<LobbyChatErrorPayload | LobbyChatHistoryPayload>(
    buildLobbyChatEndpoint(lobbyId),
    createLobbyChatHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      history: response.data as LobbyChatHistoryPayload,
      kind: 'success'
    };
  }

  const error = mapChatError(response.status, response.data as LobbyChatErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected lobby chat history response received from the server.');
}

/**
 * Send a lobby-chat message for an active participant.
 */
export async function sendLobbyChatMessage({
  clientMessageId,
  content,
  lobbyId,
  sessionContext
}: {
  clientMessageId: string;
  content: string;
  lobbyId: string;
  sessionContext: ProfileSessionContext | null;
}): Promise<LobbyChatSendResult> {
  if (!sessionContext) {
    return createUnauthenticatedResult();
  }

  const response = await postJson<
    LobbyChatDuplicatePayload | LobbyChatErrorPayload | LobbyChatMessage
  >(
    buildLobbyChatEndpoint(lobbyId),
    {
      clientMessageId,
      content
    },
    createLobbyChatHeaders(sessionContext)
  );

  if (response.status === 201) {
    return {
      kind: 'success',
      message: response.data as LobbyChatMessage
    };
  }

  if (response.status === 409) {
    const duplicatePayload = response.data as LobbyChatDuplicatePayload;
    return {
      clientMessageId: duplicatePayload.clientMessageId,
      existingMessage: duplicatePayload.existingMessage,
      kind: 'duplicate'
    };
  }

  const error = mapChatError(response.status, response.data as LobbyChatErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected lobby chat send response received from the server.');
}
