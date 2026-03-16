/* Purpose: Validate and moderate UC-24 direct-message sends while preserving reviewable blocked-send metadata. */
import { createModerationReviewEvent } from '../../models/directMessages/ModerationReviewEvent.js';
import { createDirectMessageError } from '../../api/directMessages/directMessageErrorPresenter.js';

function normalizeString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function containsUnsupportedCharacters(value) {
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (
      (code >= 0x00 && code <= 0x08) ||
      code === 0x0B ||
      code === 0x0C ||
      (code >= 0x0E && code <= 0x1F) ||
      code === 0x7F
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Create the direct-message moderation service.
 * @param {{
 *   blockedTerms?: string[],
 *   directMessageModerationRepository: ReturnType<import('./directMessageModerationRepository.js').createDirectMessageModerationRepository>,
 *   moderationEnabled?: boolean,
 *   policy: ReturnType<import('../../models/directMessages/DirectMessageRetentionPolicy.js').createDirectMessageRetentionPolicy>,
 *   testControls?: {
 *     directMessageModerationUnavailableRemaining?: number
 *   }
 * }} options
 */
export function createDirectMessageModerationService({
  blockedTerms = ['blocked', 'forbidden'],
  directMessageModerationRepository,
  moderationEnabled = true,
  policy,
  testControls = {}
}) {
  function maybeFailModerationLookup() {
    if (Number(testControls.directMessageModerationUnavailableRemaining ?? 0) <= 0) {
      return;
    }

    testControls.directMessageModerationUnavailableRemaining -= 1;
    throw createDirectMessageError('DIRECT_MESSAGE_MODERATION_UNAVAILABLE');
  }

  return {
    evaluateMessage({ content }) {
      maybeFailModerationLookup();

      if (!moderationEnabled) {
        return {
          allowed: true,
          reasonCode: null
        };
      }

      const normalizedContent = String(content).toLowerCase();
      const matchedTerm = blockedTerms.find((term) => normalizedContent.includes(term));

      if (matchedTerm) {
        return {
          allowed: false,
          matchedTerm,
          reasonCode: 'blocked_term'
        };
      }

      return {
        allowed: true,
        reasonCode: null
      };
    },
    getModerationEvent(eventId) {
      const moderationEvent = directMessageModerationRepository.findById(eventId);
      if (!moderationEvent) {
        throw createDirectMessageError('DIRECT_MESSAGE_MODERATION_EVENT_NOT_FOUND');
      }

      return moderationEvent;
    },
    normalizeSubmission({ clientMessageId, content }) {
      const normalizedClientMessageId = normalizeString(clientMessageId);
      const normalizedContent = normalizeString(content);

      if (!normalizedClientMessageId || normalizedClientMessageId.length > 64) {
        throw createDirectMessageError('DIRECT_MESSAGE_CLIENT_MESSAGE_ID_INVALID');
      }

      if (!normalizedContent) {
        throw createDirectMessageError('DIRECT_MESSAGE_MESSAGE_EMPTY');
      }

      if (normalizedContent.length > policy.maxMessageLength) {
        throw createDirectMessageError('DIRECT_MESSAGE_MESSAGE_TOO_LONG');
      }

      if (containsUnsupportedCharacters(normalizedContent)) {
        throw createDirectMessageError('DIRECT_MESSAGE_MESSAGE_UNSUPPORTED_CHARACTERS');
      }

      return {
        clientMessageId: normalizedClientMessageId,
        content: normalizedContent
      };
    },
    recordBlockedMessage({
      content,
      occurredAt,
      reasonCode,
      recipientId,
      senderId,
      threadId
    }) {
      const event = createModerationReviewEvent({
        content,
        occurredAt,
        reasonCode,
        recipientId,
        senderId,
        threadId
      });
      directMessageModerationRepository.create(event);
      return event;
    }
  };
}

