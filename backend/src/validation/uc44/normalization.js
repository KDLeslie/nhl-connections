/* Purpose: Normalize submitted player text for deterministic UC-44 guidance selection. */

function collapseWhitespace(value) {
  return value.replace(/\s+/gu, ' ');
}

/**
 * Normalize one submitted player string.
 * @param {string} value
 */
export function normalizePlayerSubmissionText(value) {
  const originalText = typeof value === 'string' ? value : '';
  const trimmedText = originalText.trim();
  const collapsedText = collapseWhitespace(trimmedText);
  const lookupText = collapsedText.toLowerCase();

  return {
    caseAdjusted: collapsedText !== lookupText && collapsedText.length > 0,
    collapsedText,
    normalizationApplied: originalText !== collapsedText || collapsedText !== lookupText,
    originalText,
    trimmedText,
    whitespaceAdjusted: originalText !== collapsedText,
    lookupText
  };
}
