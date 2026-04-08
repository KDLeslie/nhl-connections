/* Purpose: Map UC-24 direct-message HTTP responses into stable UI-friendly result unions. */
import { deleteJson, getJson, postJson } from '../apiClient';
import type { ProfileSessionContext } from '../profileApiClient';

export interface DirectMessage {
  clientMessageId: string;
  content: string;
  createdAt: string;
  deliveryState:
    | 'delivered_online'
    | 'pending_offline_delivery'
    | 'presented_after_reconnect';
  messageId: string;
  recipientId: string;
  senderId: string;
  threadId: string;
}

export interface DirectMessageThreadPayload {
  friendId: string;
  messages: DirectMessage[];
  threadId: string;
}

export interface DirectMessageInboxEntry {
  friendUserId: string;
  message: DirectMessage;
}

export interface DirectMessageErrorPayload {
  clientMessageId?: string;
  dedupeWindowSeconds?: number;
  errorCode: string;
  existingMessageId?: string;
  limitWindowSeconds?: number;
  maxAcceptedMessages?: number;
  message: string;
  moderationEventId?: string;
  retryAfterSeconds?: number;
  retryable?: boolean;
  threadId?: string;
}

export interface DirectMessageErrorResult extends DirectMessageErrorPayload {
  kind: 'error';
}

export interface DirectMessageDuplicateResult {
  clientMessageId: string;
  dedupeWindowSeconds: number;
  existingMessageId: string;
  kind: 'duplicate';
  threadId: string;
}

export interface DirectMessageHideSuccessResult {
  hidden: true;
  kind: 'success';
}

export interface DirectMessageSendSuccessResult {
  kind: 'success';
  message: DirectMessage;
}

export interface DirectMessageThreadSuccessResult {
  kind: 'success';
  thread: DirectMessageThreadPayload;
}

export type DirectMessageHideResult = DirectMessageErrorResult | DirectMessageHideSuccessResult;
export type DirectMessageSendResult =
  | DirectMessageDuplicateResult
  | DirectMessageErrorResult
  | DirectMessageSendSuccessResult;
export type DirectMessageThreadResult = DirectMessageErrorResult | DirectMessageThreadSuccessResult;
export type DirectMessageInboxResult =
  | DirectMessageErrorResult
  | {
      items: DirectMessageInboxEntry[];
      kind: 'success';
    };

const directMessageErrorStatuses = new Set([400, 401, 403, 404, 409, 429, 503]);

function buildThreadPath(friendId: string) {
  return `/api/friends/${encodeURIComponent(friendId)}/dm-thread`;
}

function buildMessagePath(friendId: string) {
  return `${buildThreadPath(friendId)}/messages`;
}

function mapDirectMessageError(
  status: number,
  payload: DirectMessageErrorPayload
): DirectMessageErrorResult | null {
  if (!directMessageErrorStatuses.has(status)) {
    return null;
  }

  return {
    ...payload,
    kind: 'error'
  };
}

function createRegisteredHeaders(
  sessionContext: Extract<ProfileSessionContext, { playerType: 'registered_user' }>
): Record<string, string> {
  return {
    'x-session-id': sessionContext.sessionId
  };
}

function createAccessError(
  errorCode: 'DIRECT_MESSAGE_FORBIDDEN' | 'DIRECT_MESSAGE_UNAUTHENTICATED',
  message: string
): DirectMessageErrorResult {
  return {
    errorCode,
    kind: 'error',
    message,
    retryable: false
  };
}

function requireRegisteredSession(
  sessionContext: ProfileSessionContext | null
): DirectMessageErrorResult | Extract<ProfileSessionContext, { playerType: 'registered_user' }> {
  if (!sessionContext) {
    return createAccessError(
      'DIRECT_MESSAGE_UNAUTHENTICATED',
      'Sign in with a registered account to use direct messages.'
    );
  }

  if (sessionContext.playerType !== 'registered_user') {
    return createAccessError(
      'DIRECT_MESSAGE_FORBIDDEN',
      'Direct messages are only available to registered players.'
    );
  }

  return sessionContext;
}

/**
 * Load one direct-message thread for a confirmed friend.
 */
export async function getDirectMessageThread({
  friendId,
  sessionContext
}: {
  friendId: string;
  sessionContext: ProfileSessionContext | null;
}): Promise<DirectMessageThreadResult> {
  const registeredSession = requireRegisteredSession(sessionContext);
  if ('kind' in registeredSession) {
    return registeredSession;
  }

  const response = await getJson<DirectMessageErrorPayload | DirectMessageThreadPayload>(
    buildThreadPath(friendId),
    createRegisteredHeaders(registeredSession)
  );

  if (response.status === 200) {
    return {
      kind: 'success',
      thread: response.data as DirectMessageThreadPayload
    };
  }

  const error = mapDirectMessageError(response.status, response.data as DirectMessageErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected direct-message thread response received from the server.');
}

/**
 * Load the latest incoming direct-message notifications for the current player.
 */
export async function getDirectMessageInbox({
  limit = 10,
  sessionContext
}: {
  limit?: number;
  sessionContext: ProfileSessionContext | null;
}): Promise<DirectMessageInboxResult> {
  const registeredSession = requireRegisteredSession(sessionContext);
  if ('kind' in registeredSession) {
    return registeredSession;
  }

  const params = new URLSearchParams({
    limit: String(limit)
  });
  const response = await getJson<
    DirectMessageErrorPayload | { items: DirectMessageInboxEntry[] }
  >(
    `/api/direct-messages/inbox?${params.toString()}`,
    createRegisteredHeaders(registeredSession)
  );

  if (response.status === 200) {
    return {
      items: (response.data as { items: DirectMessageInboxEntry[] }).items,
      kind: 'success'
    };
  }

  const error = mapDirectMessageError(response.status, response.data as DirectMessageErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected direct-message inbox response received from the server.');
}

/**
 * Hide one direct-message thread locally for the requester.
 */
export async function hideDirectMessageThread({
  friendId,
  sessionContext
}: {
  friendId: string;
  sessionContext: ProfileSessionContext | null;
}): Promise<DirectMessageHideResult> {
  const registeredSession = requireRegisteredSession(sessionContext);
  if ('kind' in registeredSession) {
    return registeredSession;
  }

  const response = await deleteJson<DirectMessageErrorPayload>(
    buildThreadPath(friendId),
    createRegisteredHeaders(registeredSession)
  );

  if (response.status === 204) {
    return {
      hidden: true,
      kind: 'success'
    };
  }

  const error = mapDirectMessageError(response.status, response.data as DirectMessageErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected direct-message hide response received from the server.');
}

/**
 * Send one direct message to a confirmed friend.
 */
export async function sendDirectMessage({
  clientMessageId,
  content,
  friendId,
  sessionContext
}: {
  clientMessageId: string;
  content: string;
  friendId: string;
  sessionContext: ProfileSessionContext | null;
}): Promise<DirectMessageSendResult> {
  const registeredSession = requireRegisteredSession(sessionContext);
  if ('kind' in registeredSession) {
    return registeredSession;
  }

  const response = await postJson<DirectMessage | DirectMessageErrorPayload>(
    buildMessagePath(friendId),
    {
      clientMessageId,
      content
    },
    createRegisteredHeaders(registeredSession)
  );

  if (response.status === 201) {
    return {
      kind: 'success',
      message: response.data as DirectMessage
    };
  }

  if (response.status === 409) {
    const duplicatePayload = response.data as DirectMessageErrorPayload;
    return {
      clientMessageId: duplicatePayload.clientMessageId ?? clientMessageId,
      dedupeWindowSeconds: duplicatePayload.dedupeWindowSeconds ?? 600,
      existingMessageId: duplicatePayload.existingMessageId ?? '',
      kind: 'duplicate',
      threadId: duplicatePayload.threadId ?? ''
    };
  }

  const error = mapDirectMessageError(response.status, response.data as DirectMessageErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected direct-message send response received from the server.');
}
