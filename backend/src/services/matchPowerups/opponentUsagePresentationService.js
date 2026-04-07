/* Purpose: Build UC-16 recipient-facing rich or text-fallback opponent usage messages while suppressing exact inventory disclosure. */

import { randomUUID } from 'node:crypto';
import { createOpponentUsagePresentationVariant } from '../../models/matchPowerups/opponentUsagePresentationVariant.js';

const EXACT_INVENTORY_DISCLOSURE_PATTERN = /remaining(?:\s+\w+){0,3}\s*(?:uses?|count)?\s*[:=]?\s*\d+/gi;

/**
 * Create presentation helpers for opponent usage outcomes.
 */
export function createOpponentUsagePresentationService() {
  function sanitizeText(value) {
    const normalized = typeof value === 'string' ? value : '';
    return normalized.replace(EXACT_INVENTORY_DISCLOSURE_PATTERN, 'remaining uses hidden').trim();
  }

  return {
    sanitizeText,

    /**
     * Resolve the final presentation mode for a recipient.
     * @param {{ preferredMode?: 'rich_notice' | 'text_fallback' | null }} input
     */
    resolvePresentationMode({ preferredMode = null }) {
      return preferredMode === 'text_fallback' ? 'text_fallback' : 'rich_notice';
    },

    /**
     * Build one presentation variant for a recipient.
     * @param {{
     *   effectSummary: string,
     *   initiatingParticipantId: string,
     *   initiatingParticipantDisplayName?: string,
     *   powerupDisplayName: string,
     *   preferredMode?: 'rich_notice' | 'text_fallback' | null,
     *   publishedAt: string,
     *   recipientParticipantId: string,
     *   usageOutcomeId: string
     * }} input
     */
    buildPresentation({
      effectSummary,
      initiatingParticipantId,
      initiatingParticipantDisplayName = '',
      powerupDisplayName,
      preferredMode = null,
      publishedAt,
      recipientParticipantId,
      usageOutcomeId
    }) {
      const variantType = preferredMode === 'text_fallback' ? 'text_fallback' : 'rich_notice';
      const actorLabel =
        typeof initiatingParticipantDisplayName === 'string' &&
        initiatingParticipantDisplayName.trim().length > 0
          ? initiatingParticipantDisplayName.trim()
          : initiatingParticipantId;
      const headlineText = variantType === 'text_fallback'
        ? `${actorLabel} used ${powerupDisplayName}.`
        : `${actorLabel} activated ${powerupDisplayName}.`;

      return createOpponentUsagePresentationVariant({
        effectText: sanitizeText(effectSummary),
        headlineText: sanitizeText(headlineText),
        presentationVariantId: `opponent-usage-variant-${randomUUID()}`,
        recipientParticipantId,
        renderedAt: publishedAt,
        usageOutcomeId,
        variantType
      });
    }
  };
}
