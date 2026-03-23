/* Purpose: Verify chain view-state normalization and collapse helpers for UC-09 panel rendering. */
import { describe, expect, it } from 'vitest';
import {
  CHAIN_COLLAPSE_THRESHOLD,
  createInitialChainViewState,
  normalizeChainSnapshot,
  shouldCollapseEntries
} from './chainViewState';

describe('chainViewState', () => {
  it('normalizes partial snapshots and entry defaults', () => {
    const snapshot = normalizeChainSnapshot({
      entries: [
        {
          displayName: '  Zach Hyman ',
          entryId: ' chain-entry-2 ',
          orderIndex: 2,
          playerId: '8475786',
          submittedAt: '2026-03-20T18:01:00.000Z',
          submittedByParticipantId: ' participant-2 ',
          validationDetail: {
            gameType: 'regular_season',
            seasonRange: ' 2025-2026 ',
            source: ' connection_metadata ',
            teamName: ' Edmonton Oilers '
          },
          validationDetailId: 'detail-2'
        },
        {
          displayName: '',
          entryId: '',
          orderIndex: 1,
          playerId: '',
          submittedAt: '',
          submittedByParticipantId: null,
          validationDetail: null,
          validationDetailId: null
        },
        {
          displayName: 'Ryan Nugent-Hopkins',
          entryId: 'chain-entry-3',
          orderIndex: 3,
          playerId: '8476454',
          submittedAt: '2026-03-20T18:02:00.000Z',
          submittedByParticipantId: 'participant-3',
          validationDetail: {
            gameType: 'preseason' as never,
            seasonRange: '   ',
            source: 'connection_metadata',
            teamName: '\t'
          },
          validationDetailId: 'detail-3'
        },
        {
          displayName: '   ',
          entryId: 'chain-entry-unknown',
          orderIndex: Number.NaN,
          playerId: undefined as unknown as string,
          submittedAt: '2026-03-20T18:03:00.000Z',
          submittedByParticipantId: null,
          validationDetail: null,
          validationDetailId: null
        }
      ],
      lastUpdatedAt: '',
      matchId: '',
      version: -1
    });

    expect(snapshot.entries[0].orderIndex).toBe(1);
    expect(snapshot.entries[0].entryId).toBe('chain-entry-1');
    expect(snapshot.entries[0].playerId).toBe('player-1');
    expect(snapshot.entries[1].displayName).toBe('Zach Hyman');
    expect(snapshot.entries[2].validationDetail).toBeNull();
    expect(snapshot.entries.find((entry) => entry.entryId === 'chain-entry-unknown')).toMatchObject({
      displayName: 'Unknown Player 3',
      orderIndex: 3,
      playerId: 'player-3'
    });
    expect(snapshot.entries[1].validationDetail?.teamName).toBe('Edmonton Oilers');
    expect(snapshot.lastUpdatedAt).toBe(new Date(0).toISOString());
    expect(snapshot.matchId).toBe('unknown-match');
    expect(snapshot.version).toBe(0);
  });

  it('creates initial state defaults and honors explicit overrides', () => {
    const defaultState = createInitialChainViewState();
    const customState = createInitialChainViewState({
      collapseThreshold: 10,
      errorMessage: 'sync failed',
      resyncStatus: 'error'
    });

    expect(defaultState.collapseThreshold).toBe(CHAIN_COLLAPSE_THRESHOLD);
    expect(defaultState.resyncStatus).toBe('idle');
    expect(customState.collapseThreshold).toBe(10);
    expect(customState.errorMessage).toBe('sync failed');
    expect(customState.resyncStatus).toBe('error');
  });

  it('detects long chains for collapse decisions', () => {
    expect(shouldCollapseEntries([], 5)).toBe(false);
    expect(
      shouldCollapseEntries(
        Array.from({ length: 5 }, (_, orderIndex) => ({
          displayName: `Player ${orderIndex}`,
          entryId: `chain-entry-${orderIndex}`,
          orderIndex,
          playerId: `player-${orderIndex}`,
          submittedAt: '2026-03-20T18:00:00.000Z',
          submittedByParticipantId: null,
          validationDetail: null,
          validationDetailId: null
        })),
        5
      )
    ).toBe(false);
    expect(
      shouldCollapseEntries(
        Array.from({ length: 6 }, (_, orderIndex) => ({
          displayName: `Player ${orderIndex}`,
          entryId: `chain-entry-${orderIndex}`,
          orderIndex,
          playerId: `player-${orderIndex}`,
          submittedAt: '2026-03-20T18:00:00.000Z',
          submittedByParticipantId: null,
          validationDetail: null,
          validationDetailId: null
        })),
        5
      )
    ).toBe(true);
  });
});
