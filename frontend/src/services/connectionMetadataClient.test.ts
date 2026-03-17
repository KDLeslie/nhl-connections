/* Purpose: Verify UC-36 connection metadata clients map success, error, and fallback cases correctly. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getAcceptedConnectionMetadata,
  getConnectionMetadataContexts,
  getConnectionMetadataHistory
} from './connectionMetadataClient';

const registeredSession = {
  participantId: 'participant-1',
  playerType: 'registered_user' as const,
  sessionId: 'session-1'
};

const guestSession = {
  guestSessionId: 'guest-1',
  participantId: 'participant-guest',
  playerType: 'guest_user' as const
};

const adminSession = {
  participantId: 'participant-admin',
  playerType: 'admin' as const
};

const adminSessionWithoutParticipant = {
  playerType: 'admin' as const
};

describe('connectionMetadataClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns explicit live metadata when present and falls back to accepted evidence summary otherwise', () => {
    expect(
      getAcceptedConnectionMetadata({
        connectionMetadata: {
          acceptedPlayerId: '8477934',
          alternateContextCount: 2,
          historyRecorded: true,
          participantAudience: 'all_active_participants',
          primaryMetadata: {
            completenessStatus: 'complete',
            gameType: 'regular_season',
            missingFields: [],
            seasonLabel: '2025-2026',
            teamDisplayName: 'Edmonton Oilers',
            teamId: '22'
          },
          submissionId: 'submission-1',
          turnId: 'turn-1'
        },
        evidenceSummary: {
          gameType: 'regular_season',
          seasonLabel: '2025-2026',
          teamDisplayName: 'Edmonton Oilers',
          teamId: '22'
        },
        submissionId: 'submission-1'
      }).alternateContextCount
    ).toBe(2);

    expect(
      getAcceptedConnectionMetadata({
        evidenceSummary: {
          gameType: 'regular_season',
          seasonLabel: '2025-2026',
          teamDisplayName: 'Edmonton Oilers',
          teamId: '22'
        },
        submissionId: 'submission-2'
      })
    ).toMatchObject({
      alternateContextCount: 0,
      primaryMetadata: {
        seasonLabel: '2025-2026'
      },
      submissionId: 'submission-2'
    });
  });

  it('maps contexts and history responses for registered, guest, and admin sessions', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            acceptedPlayerId: '8477934',
            alternateContexts: [],
            primaryMetadata: {
              completenessStatus: 'complete',
              gameType: 'regular_season',
              seasonLabel: '2025-2026',
              teamDisplayName: 'Edmonton Oilers',
              teamId: '22'
            },
            submissionId: 'submission-1'
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            acceptedPlayerId: '8477934',
            alternateContextCount: 0,
            matchesLiveAcceptedSnapshot: true,
            primaryMetadata: {
              completenessStatus: 'complete',
              gameType: 'regular_season',
              missingFields: [],
              seasonLabel: '2025-2026',
              teamDisplayName: 'Edmonton Oilers',
              teamId: '22'
            },
            submissionId: 'submission-1'
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            acceptedPlayerId: '8477934',
            alternateContextCount: 0,
            matchesLiveAcceptedSnapshot: true,
            primaryMetadata: {
              completenessStatus: 'complete',
              gameType: 'regular_season',
              missingFields: [],
              seasonLabel: '2025-2026',
              teamDisplayName: 'Edmonton Oilers',
              teamId: '22'
            },
            submissionId: 'submission-1'
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            acceptedPlayerId: '8477934',
            alternateContextCount: 0,
            matchesLiveAcceptedSnapshot: true,
            primaryMetadata: {
              completenessStatus: 'complete',
              gameType: 'regular_season',
              missingFields: [],
              seasonLabel: '2025-2026',
              teamDisplayName: 'Edmonton Oilers',
              teamId: '22'
            },
            submissionId: 'submission-1'
          }),
          { status: 200 }
        )
      );

    await expect(
      getConnectionMetadataContexts('match-1', 'submission-1', registeredSession)
    ).resolves.toMatchObject({
      kind: 'contexts'
    });
    await expect(
      getConnectionMetadataHistory('match-1', 'submission-1', guestSession)
    ).resolves.toMatchObject({
      kind: 'history'
    });
    await expect(
      getConnectionMetadataHistory('match-1', 'submission-1', adminSession)
    ).resolves.toMatchObject({
      kind: 'history'
    });
    await expect(
      getConnectionMetadataHistory('match-1', 'submission-1', adminSessionWithoutParticipant)
    ).resolves.toMatchObject({
      kind: 'history'
    });

    expect(fetchSpy.mock.calls[0]?.[1]).toMatchObject({
      headers: {
        'x-match-participant-id': 'participant-1',
        'x-session-id': 'session-1'
      }
    });
    expect(fetchSpy.mock.calls[1]?.[1]).toMatchObject({
      headers: {
        'x-guest-session-id': 'guest-1',
        'x-match-participant-id': 'participant-guest',
        'x-player-role': 'guest_user'
      }
    });
    expect(fetchSpy.mock.calls[2]?.[1]).toMatchObject({
      headers: {
        'x-match-participant-id': 'participant-admin',
        'x-player-role': 'admin'
      }
    });
    expect(fetchSpy.mock.calls[3]?.[1]).toMatchObject({
      headers: {
        'x-player-role': 'admin'
      }
    });
  });

  it('maps forbidden and not-found errors and throws on unexpected responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'connection_metadata_forbidden'
          }),
          { status: 403 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'connection_metadata_not_found',
            message: 'Missing contexts.'
          }),
          { status: 404 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'connection_metadata_not_found',
            message: 'Missing.'
          }),
          { status: 404 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'connection_metadata_forbidden',
            message: 'History forbidden.'
          }),
          { status: 403 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'teapot' }), {
          status: 418
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'history-teapot' }), {
          status: 418
        })
      );

    await expect(
      getConnectionMetadataContexts('match-1', 'submission-1', registeredSession)
    ).resolves.toMatchObject({
      kind: 'forbidden',
      message: 'You are not allowed to review these metadata contexts.'
    });
    await expect(
      getConnectionMetadataContexts('match-1', 'submission-1', registeredSession)
    ).resolves.toMatchObject({
      kind: 'not_found'
    });
    await expect(
      getConnectionMetadataHistory('match-1', 'submission-1', registeredSession)
    ).resolves.toMatchObject({
      kind: 'not_found'
    });
    await expect(
      getConnectionMetadataHistory('match-1', 'submission-1', registeredSession)
    ).resolves.toMatchObject({
      kind: 'forbidden'
    });
    await expect(
      getConnectionMetadataContexts('match-1', 'submission-1', registeredSession)
    ).rejects.toThrow(/Unexpected connection metadata contexts response/u);
    await expect(
      getConnectionMetadataHistory('match-1', 'submission-1', registeredSession)
    ).rejects.toThrow(/Unexpected connection metadata history response/u);
  });

  it('falls back to an undefined error code when the server does not return a string code', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          errorCode: 403,
          message: 'History forbidden.'
        }),
        { status: 403 }
      )
    );

    await expect(
      getConnectionMetadataHistory('match-1', 'submission-1', registeredSession)
    ).resolves.toMatchObject({
      errorCode: undefined,
      kind: 'forbidden',
      message: 'History forbidden.'
    });
  });
});
