/* Purpose: Verify NHL-backed team-name and season-logo resolution for chain connection rows. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  __resetTeamBrandingCachesForTests,
  getTeamDisplayName,
  getTeamLogoUrl,
  resolveTeamConnection
} from './teamLogo';
import type { ChainSupportingExplanationRecord } from '../../services/chain/chainViewState';

function createRecord(overrides: Partial<ChainSupportingExplanationRecord> = {}): ChainSupportingExplanationRecord {
  return {
    explanationText: null,
    gameType: 'regular_season',
    isPrimary: false,
    seasonLabel: '2025-2026',
    teamDisplayName: null,
    teamId: '68',
    ...overrides
  };
}

describe('teamLogo', () => {
  afterEach(() => {
    __resetTeamBrandingCachesForTests();
    vi.restoreAllMocks();
  });

  it('resolves team identity from NHL team directory and season branding endpoints', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);

      if (url === 'https://api.nhle.com/stats/rest/en/team') {
        return new Response(
          JSON.stringify({
            data: [
              {
                fullName: 'Utah Mammoth',
                id: 68,
                triCode: 'UTA'
              }
            ]
          }),
          { status: 200 }
        );
      }

      if (url === 'https://api-web.nhle.com/v1/standings/2026-01-15') {
        return new Response(
          JSON.stringify({
            standings: [
              {
                teamAbbrev: {
                  default: 'UTA'
                },
                teamLogo: 'https://assets.nhle.com/logos/nhl/svg/UTA_light.svg?season=20252026',
                teamName: {
                  default: 'Utah Mammoth'
                }
              }
            ]
          }),
          { status: 200 }
        );
      }

      return new Response(JSON.stringify({}), { status: 404 });
    });

    const resolved = await resolveTeamConnection(createRecord());

    expect(fetchSpy).toHaveBeenCalledWith('https://api.nhle.com/stats/rest/en/team', expect.any(Object));
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api-web.nhle.com/v1/standings/2026-01-15',
      expect.any(Object)
    );
    expect(resolved.teamDisplayName).toBe('Utah Mammoth');
    expect(resolved.teamLogoUrl).toBe('https://assets.nhle.com/logos/nhl/svg/UTA_dark.svg?season=20252026');
  });

  it('falls back to seeded team metadata when NHL APIs are unavailable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));

    const resolved = await resolveTeamConnection(
      createRecord({
        seasonLabel: '2024-2025',
        teamId: '59'
      })
    );

    expect(resolved.teamDisplayName).toBe('Utah Hockey Club');
    expect(resolved.teamLogoUrl).toBe('https://assets.nhle.com/logos/nhl/svg/UTA_dark.svg');
  });

  it('normalizes unknown and blank team names to fallback labels', () => {
    expect(getTeamDisplayName(createRecord({ teamDisplayName: 'unknown', teamId: null }))).toBe('Unknown Team');
    expect(getTeamDisplayName(createRecord({ teamDisplayName: '   ', teamId: 'abc' }))).toBe('Team abc');
  });

  it('uses default NHL logo when team identity cannot be inferred', () => {
    const logoUrl = getTeamLogoUrl(
      createRecord({
        teamDisplayName: null,
        teamId: null
      })
    );

    expect(logoUrl).toBe('https://www.nhl.com/assets/icons/fav/nhl/favicon-apple-touch-icon.png');
  });

  it('handles non-OK NHL responses and malformed payload rows by retaining fallback metadata', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);

      if (url === 'https://api.nhle.com/stats/rest/en/team') {
        return new Response(JSON.stringify({ data: [null] }), { status: 200 });
      }

      if (url === 'https://api-web.nhle.com/v1/standings/2026-01-15') {
        return new Response(
          JSON.stringify({
            standings: [null, { teamAbbrev: { default: 'XXX' } }]
          }),
          { status: 200 }
        );
      }

      return new Response(JSON.stringify({}), { status: 500 });
    });

    const resolved = await resolveTeamConnection(createRecord({ teamId: '22' }));

    expect(fetchSpy).toHaveBeenCalled();
    expect(resolved.teamDisplayName).toBe('Edmonton Oilers');
    expect(resolved.teamLogoUrl).toBe('https://assets.nhle.com/logos/nhl/svg/EDM_dark.svg');
  });

  it('parses short season labels and falls back when standings data has no team match', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url === 'https://api.nhle.com/stats/rest/en/team') {
        return new Response(JSON.stringify({ data: [] }), { status: 200 });
      }

      if (url === 'https://api-web.nhle.com/v1/standings/2026-01-15') {
        return new Response(JSON.stringify({ standings: [] }), { status: 200 });
      }

      return new Response(JSON.stringify({}), { status: 404 });
    });

    const resolved = await resolveTeamConnection(
      createRecord({
        seasonLabel: '2025-26',
        teamId: '22'
      })
    );

    expect(resolved.teamDisplayName).toBe('Edmonton Oilers');
    expect(resolved.teamLogoUrl).toBe('https://assets.nhle.com/logos/nhl/svg/EDM_dark.svg');
  });

  it('recovers when NHL endpoints return non-OK responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url === 'https://api.nhle.com/stats/rest/en/team') {
        return new Response(JSON.stringify({}), { status: 503 });
      }

      return new Response(JSON.stringify({}), { status: 502 });
    });

    const resolved = await resolveTeamConnection(
      createRecord({
        seasonLabel: '2025-2026',
        teamId: '22'
      })
    );

    expect(resolved.teamDisplayName).toBe('Edmonton Oilers');
    expect(resolved.teamLogoUrl).toBe('https://assets.nhle.com/logos/nhl/svg/EDM_dark.svg');
  });

  it('returns fallback branding when season label is missing', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ data: [] }), { status: 200 })
    );

    const resolved = await resolveTeamConnection(
      createRecord({
        seasonLabel: null,
        teamId: '22'
      })
    );

    expect(fetchSpy).toHaveBeenCalledWith('https://api.nhle.com/stats/rest/en/team', expect.any(Object));
    expect(resolved.teamDisplayName).toBe('Edmonton Oilers');
    expect(resolved.teamLogoUrl).toBe('https://assets.nhle.com/logos/nhl/svg/EDM_dark.svg');
  });

  it('handles non-array standings payloads by keeping fallback branding', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url === 'https://api.nhle.com/stats/rest/en/team') {
        return new Response(
          JSON.stringify({
            data: [
              {
                fullName: 'Edmonton Oilers',
                id: 22,
                triCode: 'EDM'
              }
            ]
          }),
          { status: 200 }
        );
      }

      if (url === 'https://api-web.nhle.com/v1/standings/2026-01-15') {
        return new Response(JSON.stringify({ standings: {} }), { status: 200 });
      }

      return new Response(JSON.stringify({}), { status: 404 });
    });

    const resolved = await resolveTeamConnection(
      createRecord({
        seasonLabel: '2025-2026',
        teamId: '22'
      })
    );

    expect(resolved.teamDisplayName).toBe('Edmonton Oilers');
    expect(resolved.teamLogoUrl).toBe('https://assets.nhle.com/logos/nhl/svg/EDM_dark.svg');
  });

  it('skips seasonal branding when triCode or season normalization are unavailable', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ data: {} }), { status: 200 })
    );

    const noTriCode = await resolveTeamConnection(
      createRecord({
        seasonLabel: '2025-26',
        teamDisplayName: null,
        teamId: null
      })
    );
    const noSeason = await resolveTeamConnection(
      createRecord({
        seasonLabel: 'playoffs',
        teamId: '22'
      })
    );

    expect(fetchSpy).toHaveBeenCalledWith('https://api.nhle.com/stats/rest/en/team', expect.any(Object));
    expect(noTriCode.teamDisplayName).toBe('Unknown Team');
    expect(noTriCode.teamLogoUrl).toBe('https://www.nhl.com/assets/icons/fav/nhl/favicon-apple-touch-icon.png');
    expect(noSeason.teamDisplayName).toBe('Edmonton Oilers');
    expect(noSeason.teamLogoUrl).toBe('https://assets.nhle.com/logos/nhl/svg/EDM_dark.svg');
  });

  it('retains fallback branding when standings rows are incomplete, including missing name/logo fields', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url === 'https://api.nhle.com/stats/rest/en/team') {
        return new Response(
          JSON.stringify({
            data: [
              {
                id: 101
              }
            ]
          }),
          { status: 200 }
        );
      }

      if (url === 'https://api-web.nhle.com/v1/standings/2026-01-15') {
        return new Response(
          JSON.stringify({
            standings: [
              {
                teamAbbrev: {}
              },
              {
                teamAbbrev: {
                  default: 'EDM'
                }
              }
            ]
          }),
          { status: 200 }
        );
      }

      return new Response(JSON.stringify({}), { status: 404 });
    });

    const resolved = await resolveTeamConnection(
      createRecord({
        seasonLabel: '2025-2026',
        teamId: '22'
      })
    );

    expect(resolved.teamDisplayName).toBe('Edmonton Oilers');
    expect(resolved.teamLogoUrl).toBe('https://assets.nhle.com/logos/nhl/svg/EDM_dark.svg');
  });

  it('ignores directory rows without usable ids and keeps generic fallback labels for unknown team ids', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: [
            {
              fullName: 'No Id Team',
              id: null,
              triCode: 'nid'
            }
          ]
        }),
        { status: 200 }
      )
    );

    const resolved = await resolveTeamConnection(
      createRecord({
        seasonLabel: '2025-2026',
        teamDisplayName: null,
        teamId: '777'
      })
    );

    expect(fetchSpy).toHaveBeenCalledWith('https://api.nhle.com/stats/rest/en/team', expect.any(Object));
    expect(resolved.teamDisplayName).toBe('Team 777');
    expect(resolved.teamLogoUrl).toBe('https://www.nhl.com/assets/icons/fav/nhl/favicon-apple-touch-icon.png');
  });

  it('accepts string team ids from NHL team directory payload rows', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url === 'https://api.nhle.com/stats/rest/en/team') {
        return new Response(
          JSON.stringify({
            data: [
              {
                fullName: 'String Id Team',
                id: '777',
                triCode: 'sit'
              }
            ]
          }),
          { status: 200 }
        );
      }

      return new Response(JSON.stringify({}), { status: 404 });
    });

    const resolved = await resolveTeamConnection(
      createRecord({
        seasonLabel: null,
        teamDisplayName: null,
        teamId: '777'
      })
    );

    expect(fetchSpy).toHaveBeenCalledWith('https://api.nhle.com/stats/rest/en/team', expect.any(Object));
    expect(resolved.teamDisplayName).toBe('String Id Team');
    expect(resolved.teamLogoUrl).toBe('https://assets.nhle.com/logos/nhl/svg/SIT_dark.svg');
  });
});
