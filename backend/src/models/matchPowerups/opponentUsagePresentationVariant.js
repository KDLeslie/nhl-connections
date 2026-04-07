/* Purpose: Normalize UC-16 rich and text-fallback presentation variants for opponent usage visibility. */

const VALID_VARIANT_TYPES = new Set(['rich_notice', 'text_fallback']);
const EXACT_INVENTORY_DISCLOSURE_PATTERN = /remaining(?:\s+\w+){0,3}\s*(?:uses?|count)?\s*[:=]?\s*\d+/i;

/**
 * Create one resolved presentation variant for a recipient.
 * @param {{
 *   effectText: string,
 *   headlineText: string,
 *   presentationVariantId: string,
 *   recipientParticipantId: string,
 *   renderedAt?: string | null,
 *   usageOutcomeId: string,
 *   variantType: 'rich_notice' | 'text_fallback'
 * }} input
 */
export function createOpponentUsagePresentationVariant(input) {
  if (!VALID_VARIANT_TYPES.has(input.variantType)) {
    throw new TypeError('variantType must be rich_notice or text_fallback.');
  }

  if (EXACT_INVENTORY_DISCLOSURE_PATTERN.test(input.headlineText)) {
    throw new TypeError('headlineText must not disclose exact remaining opponent inventory counts.');
  }

  if (EXACT_INVENTORY_DISCLOSURE_PATTERN.test(input.effectText)) {
    throw new TypeError('effectText must not disclose exact remaining opponent inventory counts.');
  }

  return {
    effectText: input.effectText,
    headlineText: input.headlineText,
    presentationVariantId: input.presentationVariantId,
    recipientParticipantId: input.recipientParticipantId,
    renderedAt: input.renderedAt ?? null,
    usageOutcomeId: input.usageOutcomeId,
    variantType: input.variantType
  };
}
