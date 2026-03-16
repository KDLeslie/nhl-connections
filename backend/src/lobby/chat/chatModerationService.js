/* Purpose: Validate and moderate lobby-chat submissions with fail-closed dependency handling. */

const MAX_CLIENT_MESSAGE_ID_LENGTH = 64;
const MAX_MESSAGE_LENGTH = 500;

function containsUnsupportedControlCharacters(value) {
  for (const character of value) {
    const codePoint = character.charCodeAt(0);
    if ((codePoint >= 0 && codePoint <= 8) || codePoint === 11 || codePoint === 12) {
      return true;
    }

    if ((codePoint >= 14 && codePoint <= 31) || codePoint === 127) {
      return true;
    }
  }

  return false;
}

function normalizeString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Create the chat moderation service.
 * @param {{
 *   blockedTerms?: string[],
 *   chatErrorCatalog: typeof import('../../api/errors/chatErrorResponse.js').createChatError,
 *   testControls?: {
 *     chatModerationUnavailableRemaining?: number
 *   }
 * }} options
 */
export function createChatModerationService({
  blockedTerms = ['blocked'],
  chatErrorCatalog,
  testControls = {}
}) {
  return {
    evaluateMessage({ content }) {
      if (Number(testControls.chatModerationUnavailableRemaining ?? 0) > 0) {
        testControls.chatModerationUnavailableRemaining -= 1;
        throw chatErrorCatalog('CHAT_MODERATION_UNAVAILABLE', {
          details: {
            dependency: 'moderation'
          }
        });
      }

      const matchedTerm = blockedTerms.find((term) =>
        content.toLowerCase().includes(term.toLowerCase())
      );
      if (matchedTerm) {
        return {
          allowed: false,
          matchedTerm
        };
      }

      return {
        allowed: true
      };
    },
    normalizeSubmission({ clientMessageId, content }) {
      const normalizedClientMessageId = normalizeString(clientMessageId);
      if (
        normalizedClientMessageId.length === 0 ||
        normalizedClientMessageId.length > MAX_CLIENT_MESSAGE_ID_LENGTH
      ) {
        throw chatErrorCatalog('CHAT_CLIENT_MESSAGE_ID_INVALID', {
          details: {
            field: 'clientMessageId',
            maxLength: MAX_CLIENT_MESSAGE_ID_LENGTH
          }
        });
      }

      if (typeof content !== 'string') {
        throw chatErrorCatalog('CHAT_MESSAGE_EMPTY', {
          details: {
            field: 'content'
          }
        });
      }

      const normalizedContent = content.trim();
      if (normalizedContent.length === 0) {
        throw chatErrorCatalog('CHAT_MESSAGE_EMPTY', {
          details: {
            field: 'content'
          }
        });
      }

      if (normalizedContent.length > MAX_MESSAGE_LENGTH) {
        throw chatErrorCatalog('CHAT_MESSAGE_TOO_LONG', {
          details: {
            field: 'content',
            maxLength: MAX_MESSAGE_LENGTH
          }
        });
      }

      if (containsUnsupportedControlCharacters(normalizedContent)) {
        throw chatErrorCatalog('CHAT_MESSAGE_UNSUPPORTED_CHARACTERS', {
          details: {
            field: 'content'
          }
        });
      }

      return {
        clientMessageId: normalizedClientMessageId,
        content: normalizedContent
      };
    }
  };
}
