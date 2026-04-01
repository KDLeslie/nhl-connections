/* Purpose: Cover shared player-search formatting helpers used by multiplayer and practice flows. */
import { describe, expect, it } from 'vitest';
import {
  buildSuggestionMeta,
  filterCachedCandidates,
  findExactCandidateMatch,
  formatCandidateId,
  normalizeSearchInput
} from './playerSearchPresentation';

describe('playerSearchPresentation', () => {
  it('formats candidate ids and suggestion metadata', () => {
    expect(formatCandidateId('player-8477934')).toBe('8477934');
    expect(formatCandidateId('player-alpha')).toBe('player-alpha');
    expect(
      buildSuggestionMeta({
        canonicalPlayerId: '8477934',
        displayName: 'Leon Draisaitl',
        position: 'L',
        seasonLabel: '2025-2026',
        teamDisplayName: 'Edmonton Oilers'
      })
    ).toBe('Edmonton Oilers · 2025-2026 · L');
  });

  it('finds exact candidate matches and returns null for blank submissions', () => {
    const candidates = [
      {
        canonicalPlayerId: '8477934',
        displayName: 'Leon Draisaitl'
      }
    ];

    expect(findExactCandidateMatch('   ', candidates)).toBeNull();
    expect(findExactCandidateMatch(" Leon  Draisaitl ", candidates)).toEqual(candidates[0]);
  });

  it('returns cached candidates unchanged for empty queries and supports compact-name filtering', () => {
    const candidates = [
      {
        canonicalPlayerId: '8478402',
        displayName: 'Connor Mc David'
      },
      {
        canonicalPlayerId: '8476454',
        displayName: 'Taylor Hall'
      }
    ];

    expect(filterCachedCandidates(candidates, '')).toEqual(candidates);
    expect(filterCachedCandidates(candidates, '   ')).toEqual(candidates);
    expect(filterCachedCandidates(candidates, 'mcdavid')).toEqual([candidates[0]]);
  });

  it('normalizes undefined input to an empty search string', () => {
    expect(normalizeSearchInput(undefined as unknown as string)).toBe('');
  });
});
