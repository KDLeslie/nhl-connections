/* Purpose: Verify chain row newest emphasis and inline UC-39 explanation bundle rendering. */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChainEntryRow } from './ChainEntryRow';
import * as teamLogo from './teamLogo';
import type { ChainSupportingExplanationRecord } from '../../services/chain/chainViewState';

const baseEntry = {
  displayName: 'Connor McDavid',
  entryId: 'chain-entry-0',
  explanationDetail: null,
  orderIndex: 0,
  playerId: '8478402',
  submittedAt: '2026-03-20T18:00:00.000Z',
  submittedByParticipantId: 'participant-1',
  validationDetail: null,
  validationDetailId: null
};

describe('ChainEntryRow', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders newest badge and does not render a connection link block for the first player', () => {
    render(
      <ChainEntryRow
        entry={baseEntry}
        isNewest={true}
      />
    );

    expect(screen.getByTestId('chain-entry-newest-badge')).toHaveTextContent('Newest');
    expect(screen.queryByTestId('chain-entry-connection-bundle')).not.toBeInTheDocument();
  });

  it('renders all supporting explanations inline for non-initial links', () => {
    render(
      <ChainEntryRow
        entry={{
          ...baseEntry,
          explanationDetail: {
            supportingRecords: [
              {
                explanationText:
                  'Connection accepted: both players were teammates on Edmonton Oilers during the 2025-2026 regular season.',
                gameType: 'regular_season',
                isPrimary: true,
                seasonLabel: '2025-2026',
                teamDisplayName: 'Edmonton Oilers',
                teamId: '22'
              },
              {
                explanationText:
                  'Connection accepted: both players were teammates on Team Canada during the 2024-2025 playoff.',
                gameType: 'playoff',
                isPrimary: false,
                seasonLabel: '2024-2025',
                teamDisplayName: 'Team Canada',
                teamId: '90'
              }
            ],
            transparencyWarning:
              'Connection accepted. Explanation is incomplete because game type is unavailable.'
          },
          orderIndex: 1,
          submittedByParticipantId: null
        }}
        isNewest={false}
      />
    );

    expect(screen.queryByTestId('chain-entry-newest-badge')).not.toBeInTheDocument();
    expect(screen.getByTestId('chain-entry-connection-bundle')).toBeInTheDocument();
    expect(screen.getAllByTestId('chain-entry-connection-item')).toHaveLength(2);
    expect(screen.getByText(/Edmonton Oilers 2025-2026/i)).toBeInTheDocument();
    expect(screen.getByText(/Team Canada 2024-2025 \(P\)/i)).toBeInTheDocument();
    expect(screen.getAllByRole('img')).toHaveLength(3);
    expect(screen.getAllByText('✕')).toHaveLength(6);
    expect(screen.queryByTestId('chain-entry-connection-warning')).not.toBeInTheDocument();
  });

  it('renders fallback no-connection copy and default headshot for non-numeric player ids', () => {
    render(
      <ChainEntryRow
        entry={{
          ...baseEntry,
          orderIndex: 1,
          playerId: null as unknown as string
        }}
        isNewest={false}
      />
    );

    expect(screen.getByTestId('chain-entry-connection-unavailable')).toHaveTextContent(
      'Connection details unavailable.'
    );
    const image = screen.getByRole('img', { name: /headshot/i }) as HTMLImageElement;
    expect(image.src).toContain('/default-skater.png');
  });

  it('applies image fallback when a player headshot fails to load', () => {
    render(
      <ChainEntryRow
        entry={{
          ...baseEntry,
          orderIndex: 1,
          playerId: '8478402'
        }}
        isNewest={false}
      />
    );

    const image = screen.getByRole('img', { name: /headshot/i }) as HTMLImageElement;
    fireEvent.error(image);
    expect(image.src).toContain('/default-skater.png');
  });

  it('uses resolved team metadata and normalizes strike counts when async resolution succeeds', async () => {
    const highStrikeRecord: ChainSupportingExplanationRecord & { numStrikes: number } = {
      explanationText: null,
      gameType: 'regular_season',
      isPrimary: false,
      numStrikes: 5,
      seasonLabel: null,
      teamDisplayName: null,
      teamId: '22'
    };
    const negativeStrikeRecord: ChainSupportingExplanationRecord & { numStrikes: number } = {
      explanationText: null,
      gameType: 'playoff',
      isPrimary: false,
      numStrikes: -2,
      seasonLabel: '2026-2027',
      teamDisplayName: 'Manual Name',
      teamId: '10'
    };

    vi.spyOn(teamLogo, 'resolveTeamConnection')
      .mockResolvedValueOnce({
        teamDisplayName: 'Resolved Team B',
        teamLogoUrl: 'https://example.com/b.svg'
      })
      .mockResolvedValueOnce({
        teamDisplayName: 'Resolved Team A',
        teamLogoUrl: 'https://example.com/a.svg'
      });

    render(
      <ChainEntryRow
        entry={{
          ...baseEntry,
          explanationDetail: {
            supportingRecords: [
              highStrikeRecord,
              negativeStrikeRecord
            ],
            transparencyWarning: null
          },
          orderIndex: 2
        }}
        isNewest={false}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/Resolved Team B Unknown year/i)).toBeInTheDocument();
    });
    const items = screen.getAllByTestId('chain-entry-connection-item').map((item) => item.textContent ?? '');
    expect(items[0]).toContain('Resolved Team B Unknown year');
    expect(items[1]).toContain('Resolved Team A 2026-2027 (P)');
    expect(screen.getAllByText('✕')).toHaveLength(6);
  });

  it('does not apply async resolved team updates after unmount', async () => {
    type ResolvedTeamConnection = Awaited<ReturnType<typeof teamLogo.resolveTeamConnection>>;
    let resolveFetch!: (value: ResolvedTeamConnection) => void;
    vi.spyOn(teamLogo, 'resolveTeamConnection').mockImplementation(
      () =>
        new Promise<ResolvedTeamConnection>((resolve) => {
          resolveFetch = resolve;
        })
    );

    const { unmount } = render(
      <ChainEntryRow
        entry={{
          ...baseEntry,
          explanationDetail: {
            supportingRecords: [
              {
                explanationText: null,
                gameType: 'regular_season',
                isPrimary: false,
                seasonLabel: '2025-2026',
                teamDisplayName: 'Initial Team',
                teamId: '22'
              }
            ],
            transparencyWarning: null
          },
          orderIndex: 1
        }}
        isNewest={false}
      />
    );

    unmount();
    resolveFetch({
      teamDisplayName: 'Late Team',
      teamLogoUrl: 'https://example.com/late.svg'
    });

    await Promise.resolve();
    expect(teamLogo.resolveTeamConnection).toHaveBeenCalled();
  });

  it('sorts connections by strikes first, then season descending, then team name ascending', () => {
    render(
      <ChainEntryRow
        entry={{
          ...baseEntry,
          explanationDetail: {
            supportingRecords: [
              {
                explanationText: null,
                gameType: 'regular_season',
                isPrimary: false,
                seasonLabel: '2024-2025',
                teamDisplayName: null,
                teamId: '22',
                numStrikes: 2
              },
              {
                explanationText: null,
                gameType: 'regular_season',
                isPrimary: false,
                seasonLabel: '2025-2026',
                teamDisplayName: 'Boston Bruins',
                teamId: '6',
                numStrikes: 1
              },
              {
                explanationText: null,
                gameType: 'regular_season',
                isPrimary: true,
                seasonLabel: '2025-2026',
                teamDisplayName: 'Anaheim Ducks',
                teamId: '24',
                numStrikes: 1
              }
            ],
            transparencyWarning: null
          },
          orderIndex: 2
        }}
        isNewest={false}
      />
    );

    const items = screen.getAllByTestId('chain-entry-connection-item').map((item) => item.textContent ?? '');
    expect(items).toHaveLength(3);
    expect(items[0]).toContain('Edmonton Oilers 2024-2025');
    expect(items[1]).toContain('Anaheim Ducks 2025-2026');
    expect(items[2]).toContain('Boston Bruins 2025-2026');
  });

  it('sorts same-season records by team name and handles non-year season strings', () => {
    vi.spyOn(teamLogo, 'resolveTeamConnection')
      .mockResolvedValueOnce({
        teamDisplayName: 'Zeta Team',
        teamLogoUrl: 'https://example.com/zeta.svg'
      })
      .mockResolvedValueOnce({
        teamDisplayName: 'Alpha Team',
        teamLogoUrl: 'https://example.com/alpha.svg'
      });

    render(
      <ChainEntryRow
        entry={{
          ...baseEntry,
          explanationDetail: {
            supportingRecords: [
              {
                explanationText: null,
                gameType: 'regular_season',
                isPrimary: false,
                seasonLabel: 'playoffs',
                teamDisplayName: 'Zeta Team',
                teamId: '99'
              },
              {
                explanationText: null,
                gameType: 'regular_season',
                isPrimary: false,
                seasonLabel: 'playoffs',
                teamDisplayName: 'Alpha Team',
                teamId: '98'
              }
            ],
            transparencyWarning: null
          },
          orderIndex: 2
        }}
        isNewest={false}
      />
    );

    return waitFor(() => {
      const items = screen.getAllByTestId('chain-entry-connection-item').map((item) => item.textContent ?? '');
      expect(items).toHaveLength(2);
      expect(items[0]).toContain('Alpha Team playoffs');
      expect(items[1]).toContain('Zeta Team playoffs');
    });
  });

  it('prioritizes year-based seasons over non-year labels regardless of input order', async () => {
    vi.spyOn(teamLogo, 'resolveTeamConnection')
      .mockResolvedValueOnce({
        teamDisplayName: 'No Year Team',
        teamLogoUrl: 'https://example.com/no-year.svg'
      })
      .mockResolvedValueOnce({
        teamDisplayName: 'Year Team',
        teamLogoUrl: 'https://example.com/year.svg'
      });

    render(
      <ChainEntryRow
        entry={{
          ...baseEntry,
          explanationDetail: {
            supportingRecords: [
              {
                explanationText: null,
                gameType: 'regular_season',
                isPrimary: false,
                seasonLabel: null,
                teamDisplayName: 'No Year Team',
                teamId: '98'
              },
              {
                explanationText: null,
                gameType: 'regular_season',
                isPrimary: false,
                seasonLabel: '2025-2026',
                teamDisplayName: 'Year Team',
                teamId: '97'
              }
            ],
            transparencyWarning: null
          },
          orderIndex: 2
        }}
        isNewest={false}
      />
    );

    await waitFor(() => {
      const items = screen.getAllByTestId('chain-entry-connection-item').map((item) => item.textContent ?? '');
      expect(items).toHaveLength(2);
      expect(items[0]).toContain('Year Team 2025-2026');
      expect(items[1]).toContain('No Year Team Unknown year');
    });
  });

  it('falls back to empty sort names when async metadata omits team names', async () => {
    vi.spyOn(teamLogo, 'resolveTeamConnection')
      .mockResolvedValueOnce({
        teamDisplayName: undefined as unknown as string,
        teamLogoUrl: 'https://example.com/first.svg'
      })
      .mockResolvedValueOnce({
        teamDisplayName: undefined as unknown as string,
        teamLogoUrl: 'https://example.com/second.svg'
      });

    render(
      <ChainEntryRow
        entry={{
          ...baseEntry,
          explanationDetail: {
            supportingRecords: [
              {
                explanationText: null,
                gameType: 'regular_season',
                isPrimary: false,
                seasonLabel: null,
                teamDisplayName: 'Fallback Team A',
                teamId: '95'
              },
              {
                explanationText: null,
                gameType: 'regular_season',
                isPrimary: false,
                seasonLabel: null,
                teamDisplayName: 'Fallback Team B',
                teamId: '96'
              }
            ],
            transparencyWarning: null
          },
          orderIndex: 2
        }}
        isNewest={false}
      />
    );

    await waitFor(() => {
      expect(screen.getAllByTestId('chain-entry-connection-item')).toHaveLength(2);
    });
  });
});
