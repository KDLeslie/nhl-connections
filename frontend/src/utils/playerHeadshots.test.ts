/* Purpose: Cover shared player headshot URL normalization and fallback handling. */
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PLAYER_IMAGE_URL,
  buildPlayerImageUrl,
  handlePlayerImageError,
  normalizeCanonicalPlayerId
} from './playerHeadshots';

describe('playerHeadshots', () => {
  it('normalizes canonical ids and builds fallback or player-specific URLs', () => {
    expect(normalizeCanonicalPlayerId(undefined)).toBe('');
    expect(normalizeCanonicalPlayerId('player-8477934')).toBe('8477934');
    expect(buildPlayerImageUrl()).toBe(DEFAULT_PLAYER_IMAGE_URL);
    expect(buildPlayerImageUrl('player-8477934')).toBe(
      'https://assets.nhle.com/mugs/nhl/latest/8477934.png'
    );
  });

  it('falls back to the default image only when the current src is not already the default', () => {
    const nonDefaultTarget = {
      src: 'https://assets.nhle.com/mugs/nhl/latest/8477934.png'
    } as HTMLImageElement;
    handlePlayerImageError({
      currentTarget: nonDefaultTarget
    } as never);
    expect(nonDefaultTarget.src).toBe(DEFAULT_PLAYER_IMAGE_URL);

    const defaultTarget = {
      src: DEFAULT_PLAYER_IMAGE_URL
    } as HTMLImageElement;
    handlePlayerImageError({
      currentTarget: defaultTarget
    } as never);
    expect(defaultTarget.src).toBe(DEFAULT_PLAYER_IMAGE_URL);
  });
});
