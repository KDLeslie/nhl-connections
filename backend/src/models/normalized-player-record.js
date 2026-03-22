/* c8 ignore start */
/* Purpose: Normalize canonical player identities from NHL API-derived source payloads. */

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

function resolveLocalizedText(value) {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }

  if (value && typeof value === 'object') {
    const keyedValue = ['default', 'en', 'fr']
      .map((key) => value?.[key])
      .find((candidate) => typeof candidate === 'string' && candidate.trim().length > 0);
    if (keyedValue) {
      return keyedValue.trim();
    }
  }

  return '';
}

function looksLikeInitialToken(token) {
  return /^[A-Z]\.?$/iu.test(String(token ?? '').trim());
}

function scoreDisplayNameQuality(value) {
  const trimmed = resolveLocalizedText(value);
  if (!trimmed) {
    return Number.NEGATIVE_INFINITY;
  }

  const tokens = trimmed.split(/\s+/u).filter(Boolean);
  const hasInitialToken = tokens.some((token) => looksLikeInitialToken(token));
  const alphaLength = trimmed.replace(/[^A-Za-z]/gu, '').length;

  return 20 + (tokens.length >= 2 ? 6 : 0) + (hasInitialToken ? -4 : 2) + Math.floor(alphaLength / 6);
}

function chooseBestDisplayName(...candidates) {
  let selected = '';
  let selectedScore = Number.NEGATIVE_INFINITY;

  for (const candidate of candidates) {
    const normalized = resolveLocalizedText(candidate);
    const score = scoreDisplayNameQuality(normalized);
    if (score > selectedScore) {
      selected = normalized;
      selectedScore = score;
    }
  }

  return selected;
}

/**
 * Normalize a display name into a stable lowercase identity key.
 * @param {string} value
 */
export function normalizePlayerName(value) {
  assertNonEmptyString(value, 'displayName');
  return value.trim().toLowerCase().replace(/\s+/gu, ' ');
}

/**
 * Create one normalized player record.
 * @param {{
 *   canonicalPlayerId: string,
 *   displayName: string,
 *   normalizedName: string,
 *   sourceAttributes?: Record<string, unknown>
 * }} input
 */
export function createNormalizedPlayerRecord(input) {
  assertNonEmptyString(input.canonicalPlayerId, 'canonicalPlayerId');
  assertNonEmptyString(input.displayName, 'displayName');
  assertNonEmptyString(input.normalizedName, 'normalizedName');

  return {
    canonicalPlayerId: input.canonicalPlayerId.trim(),
    displayName: input.displayName.trim(),
    normalizedName: normalizePlayerName(input.normalizedName),
    sourceAttributes:
      input.sourceAttributes && typeof input.sourceAttributes === 'object'
        ? { ...input.sourceAttributes }
        : {}
  };
}

function resolveDisplayName(player, playerDetails) {
  const directName = resolveLocalizedText(player?.name);
  const firstName = resolveLocalizedText(playerDetails?.firstName);
  const lastName = resolveLocalizedText(playerDetails?.lastName);
  const firstLastName = `${firstName} ${lastName}`.trim();
  const bestDisplayName = chooseBestDisplayName(firstLastName, directName);

  if (bestDisplayName.length > 0) {
    return bestDisplayName;
  }

  throw new TypeError('player display name could not be derived from the NHL API payload.');
}

/**
 * Build a normalized player record from NHL API player and player-landing fields.
 * @param {{
 *   player: Record<string, unknown>,
 *   playerDetails?: Record<string, unknown>
 * }} input
 */
export function createNormalizedPlayerRecordFromApi({ player, playerDetails = {} }) {
  const canonicalPlayerId = String(player?.playerId ?? playerDetails?.playerId ?? '').trim();
  const displayName = resolveDisplayName(player, playerDetails);

  return createNormalizedPlayerRecord({
    canonicalPlayerId,
    displayName,
    normalizedName: displayName,
    sourceAttributes: {
      currentTeamAbbrev:
        playerDetails?.currentTeamAbbrev ?? player?.teamAbbrev ?? player?.currentTeamAbbrev ?? null,
      currentTeamId:
        playerDetails?.currentTeamId ?? player?.teamId ?? player?.currentTeamId ?? null,
      isActive: playerDetails?.isActive ?? true,
      position: player?.position ?? playerDetails?.position ?? null,
      sweaterNumber: player?.sweaterNumber ?? playerDetails?.sweaterNumber ?? null
    }
  });
}
/* c8 ignore stop */
