/* Purpose: Share NHL player headshot URLs and fallback handling across multiplayer and practice UIs. */
import type React from 'react';

export const DEFAULT_PLAYER_IMAGE_URL = 'https://assets.nhle.com/mugs/nhl/default-skater.png';

export function normalizeCanonicalPlayerId(canonicalPlayerId?: string | null) {
  if (!canonicalPlayerId || typeof canonicalPlayerId !== 'string') {
    return '';
  }

  return canonicalPlayerId.replace(/\D+/g, '');
}

export function buildPlayerImageUrl(canonicalPlayerId?: string | null) {
  const normalizedPlayerId = normalizeCanonicalPlayerId(canonicalPlayerId);
  if (!normalizedPlayerId) {
    return DEFAULT_PLAYER_IMAGE_URL;
  }

  return `https://assets.nhle.com/mugs/nhl/latest/${normalizedPlayerId}.png`;
}

export function handlePlayerImageError(event: React.SyntheticEvent<HTMLImageElement>) {
  if (event.currentTarget.src === DEFAULT_PLAYER_IMAGE_URL) {
    return;
  }

  event.currentTarget.src = DEFAULT_PLAYER_IMAGE_URL;
}
