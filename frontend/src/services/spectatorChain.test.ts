/* Purpose: Verify spectator-chain HTTP helpers and realtime subscriptions map success and failure cases correctly. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createSpectatorChainRealtimeClient,
  getSpectatorChainEvidence,
  getSpectatorChainSnapshot,
  getSpectatorPowerupFeed,
  getSpectatorTurnState
} from './spectatorChain';

describe('spectatorChain service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('requests spectator turn state, snapshots, evidence, and powerup activity for registered spectators', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        status: 200,
        text: () =>
          Promise.resolve(
            JSON.stringify({
              currentParticipantId: 'participant-1',
              currentParticipantLabel: 'Host',
              currentPlayer: {
                canonicalPlayerId: '8478402',
                displayName: 'Connor McDavid'
              },
              isCurrentUsersTurn: false,
              participants: [],
              recentPlayers: [],
              startingPlayer: {
                canonicalPlayerId: '8478402',
                displayName: 'Connor McDavid'
              },
              turnId: 'turn-1'
            })
          )
      } as Response)
      .mockResolvedValueOnce({
        status: 200,
        text: () =>
          Promise.resolve(
            JSON.stringify({
              entries: [
                {
                  entryIndex: 0,
                  playerId: '8478402',
                  playerName: 'Connor McDavid'
                }
              ],
              matchId: 'match-1',
              snapshotVersion: 0,
              visibilityStatus: 'available'
            })
          )
      } as Response)
      .mockResolvedValueOnce({
        status: 200,
        text: () =>
          Promise.resolve(
            JSON.stringify({
              entryIndex: 1,
              season: '2025-2026',
              teamName: 'Edmonton Oilers'
            })
          )
      } as Response)
      .mockResolvedValueOnce({
        status: 200,
        text: () =>
          Promise.resolve(
            JSON.stringify({
              feedbackHistory: [
                {
                  feedbackOutcomeId: 'feedback-1',
                  historyEntryId: 'history-1',
                  historySummary: 'Double Down applied successfully.',
                  initiatingParticipantId: 'participant-1',
                  matchId: 'match-1',
                  outcomeType: 'full_effect',
                  powerupId: 'double_down',
                  recordedAt: '2026-04-04T10:00:00.000Z'
                }
              ],
              matchId: 'match-1',
              opponentUsageReviewRecords: [
                {
                  authoritativeStateVersion: 2,
                  initiatingParticipantId: 'participant-2',
                  powerupId: 'steal',
                  recordedAt: '2026-04-04T10:00:01.000Z',
                  reviewRecordId: 'review-1',
                  reviewSummary: 'Opponent used Steal.',
                  sequenceNumber: 1,
                  usageOutcomeId: 'usage-1'
                }
              ]
            })
          )
      } as Response);

    const sessionContext = {
      playerType: 'registered_user' as const,
      sessionId: 'session-1'
    };
    const turnState = await getSpectatorTurnState('match-1', sessionContext);
    const snapshot = await getSpectatorChainSnapshot('match-1', sessionContext);
    const evidence = await getSpectatorChainEvidence('match-1', 1, sessionContext);
    const powerupFeed = await getSpectatorPowerupFeed('match-1', sessionContext);

    expect(turnState.currentPlayer?.displayName).toBe('Connor McDavid');
    expect(snapshot.entries?.[0].playerName).toBe('Connor McDavid');
    expect(evidence.teamName).toBe('Edmonton Oilers');
    expect(powerupFeed.feedbackHistory[0].powerupId).toBe('double_down');
    expect(powerupFeed.opponentUsageReviewRecords[0].powerupId).toBe('steal');
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/matches/match-1/spectator/turn-state',
      expect.objectContaining({
        headers: {
          'x-session-id': 'session-1'
        },
        method: 'GET'
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/matches/match-1/spectator/chain',
      expect.objectContaining({
        headers: {
          'x-session-id': 'session-1'
        },
        method: 'GET'
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      '/api/matches/match-1/spectator/chain/links/1/evidence',
      expect.objectContaining({
        headers: {
          'x-session-id': 'session-1'
        },
        method: 'GET'
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      '/api/matches/match-1/spectator/powerups/feed',
      expect.objectContaining({
        headers: {
          'x-session-id': 'session-1'
        },
        method: 'GET'
      })
    );
  });

  it('appends the recent-limit query string when refreshing spectator turn state', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      status: 200,
      text: () =>
        Promise.resolve(
          JSON.stringify({
            currentParticipantId: 'participant-1',
            currentParticipantLabel: 'Host',
            currentPlayer: null,
            isCurrentUsersTurn: false,
            participants: [],
            recentPlayers: [],
            startingPlayer: null,
            turnId: 'turn-7'
          })
        )
    } as Response);

    await getSpectatorTurnState(
      'match-1',
      {
        playerType: 'registered_user',
        sessionId: 'session-1'
      },
      {
        recentLimit: 7
      }
    );

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/matches/match-1/spectator/turn-state?recentLimit=7',
      expect.objectContaining({
        headers: {
          'x-session-id': 'session-1'
        },
        method: 'GET'
      })
    );
  });

  it('uses guest headers and throws for unexpected spectator-chain statuses', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        status: 401,
        text: () => Promise.resolve(JSON.stringify({ message: 'Nope.' }))
      } as Response)
      .mockResolvedValueOnce({
        status: 500,
        text: () => Promise.resolve(JSON.stringify({ message: 'Boom.' }))
      } as Response)
      .mockResolvedValueOnce({
        status: 404,
        text: () => Promise.resolve(JSON.stringify({ message: 'Missing.' }))
      } as Response)
      .mockResolvedValueOnce({
        status: 500,
        text: () => Promise.resolve(JSON.stringify({ message: 'Feed failed.' }))
      } as Response);

    const sessionContext = {
      guestSessionId: 'guest-1',
      playerType: 'guest_user' as const
    };

    await expect(getSpectatorTurnState('match-guest-1', sessionContext)).rejects.toThrow(
      /unable to refresh spectator turn state/i
    );
    await expect(getSpectatorChainSnapshot('match-guest-1', sessionContext)).rejects.toThrow(
      /unable to load the spectator chain/i
    );
    await expect(getSpectatorChainEvidence('match-guest-1', 2, sessionContext)).rejects.toThrow(
      /unable to load spectator chain evidence/i
    );
    await expect(getSpectatorPowerupFeed('match-guest-1', sessionContext)).rejects.toThrow(
      /unable to load spectator powerup activity/i
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/matches/match-guest-1/spectator/turn-state',
      expect.objectContaining({
        headers: {
          'x-guest-session-id': 'guest-1',
          'x-player-role': 'guest_user'
        }
      })
    );
  });

  it('forwards typed realtime spectator-chain events to subscribers', () => {
    const deliveredEvents: Array<{ eventType: string }> = [];
    const realtimeClient = createSpectatorChainRealtimeClient({
      subscribe(listener) {
        listener({
          eventType: 'chain.update',
          payload: {
            entry: {
              entryIndex: 1,
              playerId: '8477934',
              playerName: 'Leon Draisaitl'
            },
            matchId: 'match-1'
          }
        });

        return () => {
          deliveredEvents.push({
            eventType: 'unsubscribe'
          });
        };
      }
    });

    const unsubscribe = realtimeClient.subscribe((event) => {
      deliveredEvents.push({
        eventType: event.eventType
      });
    });
    unsubscribe();

    expect(deliveredEvents).toEqual([
      {
        eventType: 'chain.update'
      },
      {
        eventType: 'unsubscribe'
      }
    ]);
  });
});
