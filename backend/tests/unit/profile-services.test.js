/* Purpose: Verify the UC-04 profile services cover snapshot construction, partial states, and session validation branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { errorHandler } from '../../src/api/error-handler.js';
import { createProfileRouter } from '../../src/api/profileRoutes.js';
import { createProfileDataAccessService } from '../../src/services/profileDataAccessService.js';
import {
  createProfileErrorStateService,
  PROFILE_ERROR_CODES
} from '../../src/services/profileErrorStateService.js';
import { createProfileSessionValidationService } from '../../src/services/profileSessionValidationService.js';
import { createProfileSummaryService } from '../../src/services/profileSummaryService.js';
import {
  createFullProfileHistoryView,
  createGuestSummarySnapshot,
  createPartialProfileSummary,
  createRegisteredSummarySnapshot,
  summarizeWinsAndLosses
} from '../../src/models/profileSummaryModel.js';
import { createTestApp } from '../helpers/test-app.js';
import {
  seedGuestSession,
  seedMatchHistory,
  seedRegisteredAccount,
  seedSession
} from '../helpers/auth-fixtures.js';
import { getProfileHistory } from '../helpers/http.js';

test('profile summary builders create the expected payloads and win-loss totals', () => {
  assert.deepEqual(
    summarizeWinsAndLosses([
      { outcome: 'win' },
      { outcome: 'loss' },
      { outcome: 'draw' },
      { outcome: 'unknown' }
    ]),
    {
      losses: 1,
      wins: 1
    }
  );

  assert.equal(createGuestSummarySnapshot({ snapshotCapturedAt: '2026-03-14T12:00:00.000Z' }).eloRating, 1000);
  assert.equal(
    createRegisteredSummarySnapshot({
      eloRating: 1210,
      losses: 3,
      recentGames: [],
      snapshotCapturedAt: '2026-03-14T12:00:00.000Z',
      wins: 7
    }).playerType,
    'registered_user'
  );
  assert.deepEqual(
    createPartialProfileSummary({
      availableData: {
        eloRating: 1010
      },
      message: 'Partial.',
      missingFields: ['recentGames'],
      snapshotCapturedAt: '2026-03-14T12:00:00.000Z'
    }).missingFields,
    ['recentGames']
  );
  assert.equal(
    createFullProfileHistoryView({
      accountId: 'account-1',
      games: [],
      retrievedAt: '2026-03-14T12:00:00.000Z'
    }).accountId,
    'account-1'
  );
});

test('profile summary builders normalize unknown, blank, registered, and passthrough opponent labels', () => {
  const snapshot = createRegisteredSummarySnapshot({
    eloRating: 1210,
    losses: 3,
    recentGames: [
      { opponentLabel: undefined },
      { opponentLabel: '   ' },
      { opponentLabel: 'participant-123' },
      { opponentLabel: 'account-abc' },
      { opponentLabel: 'account:xyz' },
      { opponentLabel: 'Friendly Rival' }
    ],
    snapshotCapturedAt: '2026-03-14T12:00:00.000Z',
    wins: 7
  });

  assert.deepEqual(snapshot.recentGames.map((game) => game.opponentLabel), [
    'Unknown player',
    'Unknown player',
    'Registered player',
    'Registered player',
    'Registered player',
    'Friendly Rival'
  ]);

  assert.deepEqual(
    createPartialProfileSummary({
      availableData: {
        recentGames: [{ opponentLabel: 'account:abc' }]
      },
      message: 'Partial.',
      missingFields: ['recentGames'],
      snapshotCapturedAt: '2026-03-14T12:00:00.000Z'
    }).availableData.recentGames[0].opponentLabel,
    'Registered player'
  );
});

test('profile data access service returns complete, partial, failed, and full-history outcomes', async () => {
  const { context } = createTestApp({
    testControls: {
      profileSummaryModeByAccountId: {}
    }
  });
  const account = await seedRegisteredAccount(context, {
    eloRating: 1333,
    suffix: 'profile-data-access'
  });
  seedMatchHistory(context, {
    accountId: account.accountId,
    games: [
      {
        gameId: 'game-1',
        opponentLabel: 'Opponent 1',
        outcome: 'win',
        playedAt: '2026-03-14T11:00:00.000Z'
      },
      {
        gameId: 'game-2',
        opponentLabel: 'Opponent 2',
        outcome: 'loss',
        playedAt: '2026-03-14T10:00:00.000Z'
      }
    ]
  });
  const service = createProfileDataAccessService({
    clock: {
      now: () => new Date('2026-03-14T12:00:00.000Z')
    },
    playerCompetitiveProfileModel: context.models.playerCompetitiveProfileModel,
    playerMatchHistoryModel: context.models.playerMatchHistoryModel,
    testControls: {
      profileSummaryModeByAccountId: {}
    }
  });

  const complete = service.loadRegisteredProfile(account.accountId);
  assert.equal(complete.status, 'complete');
  assert.equal(complete.availableData.eloRating, 1333);
  assert.equal(complete.availableData.wins, 1);
  assert.equal(complete.availableData.losses, 1);

  const fullHistory = service.loadFullHistory(account.accountId);
  assert.equal(fullHistory.games.length, 2);

  const partialRecentGamesService = createProfileDataAccessService({
    clock: {
      now: () => new Date('2026-03-14T12:00:00.000Z')
    },
    playerCompetitiveProfileModel: context.models.playerCompetitiveProfileModel,
    playerMatchHistoryModel: context.models.playerMatchHistoryModel,
    testControls: {
      profileSummaryModeByAccountId: {
        [account.accountId]: 'missing_recent_games'
      }
    }
  });
  assert.deepEqual(partialRecentGamesService.loadRegisteredProfile(account.accountId).missingFields, ['recentGames']);

  const partialRecordService = createProfileDataAccessService({
    clock: {
      now: () => new Date('2026-03-14T12:00:00.000Z')
    },
    playerCompetitiveProfileModel: context.models.playerCompetitiveProfileModel,
    playerMatchHistoryModel: context.models.playerMatchHistoryModel,
    testControls: {
      profileSummaryModeByAccountId: {
        [account.accountId]: 'missing_record'
      }
    }
  });
  assert.deepEqual(partialRecordService.loadRegisteredProfile(account.accountId).missingFields, ['wins', 'losses']);

  const partialEloService = createProfileDataAccessService({
    clock: {
      now: () => new Date('2026-03-14T12:00:00.000Z')
    },
    playerCompetitiveProfileModel: context.models.playerCompetitiveProfileModel,
    playerMatchHistoryModel: context.models.playerMatchHistoryModel,
    testControls: {
      profileSummaryModeByAccountId: {
        [account.accountId]: 'missing_elo'
      }
    }
  });
  assert.deepEqual(partialEloService.loadRegisteredProfile(account.accountId).missingFields, ['eloRating']);

  const failedService = createProfileDataAccessService({
    clock: {
      now: () => new Date('2026-03-14T12:00:00.000Z')
    },
    playerCompetitiveProfileModel: context.models.playerCompetitiveProfileModel,
    playerMatchHistoryModel: context.models.playerMatchHistoryModel,
    testControls: {
      profileSummaryModeByAccountId: {
        [account.accountId]: 'failed'
      }
    }
  });
  assert.equal(failedService.loadRegisteredProfile(account.accountId).status, 'failed');

  const updatedProfile = context.models.playerCompetitiveProfileModel.updateByAccountId({
    accountId: account.accountId,
    eloRating: 1401,
    matchHistoryEnabled: false
  });
  assert.equal(updatedProfile?.eloRating, 1401);
  assert.equal(updatedProfile?.matchHistoryEnabled, false);
});

test('profile summary service maps guest, complete, partial, and failed branches', () => {
  const service = createProfileSummaryService({
    clock: {
      now: () => new Date('2026-03-14T12:00:00.000Z')
    },
    guestSessionModel: {
      findById(guestSessionId) {
        if (guestSessionId !== 'guest-1') {
          return null;
        }

        return {
          playerState: {
            sessionCompetitiveProfile: {
              eloRating: 1042,
              losses: 2,
              recentGames: [
                {
                  gameId: 'guest-game-1',
                  opponentLabel: 'Rival',
                  outcome: 'win',
                  playedAt: '2026-03-14T11:00:00.000Z'
                }
              ],
              wins: 3
            }
          }
        };
      }
    },
    profileDataAccessService: {
      loadFullHistory(accountId) {
        return {
          accountId,
          games: [],
          retrievedAt: '2026-03-14T12:00:00.000Z'
        };
      },
      loadRegisteredProfile() {
        return {
          availableData: {
            eloRating: 1200,
            losses: 4,
            recentGames: [],
            wins: 6
          },
          message: 'Loaded.',
          missingFields: [],
          snapshotCapturedAt: '2026-03-14T12:00:00.000Z',
          status: 'complete'
        };
      }
    }
  });

  const guestSummary = service.getSummary({
    guestSessionId: 'guest-1',
    playerType: 'guest_user'
  }).summary;
  assert.equal(guestSummary.playerType, 'guest_user');
  assert.equal(guestSummary.eloRating, 1042);
  assert.equal(guestSummary.wins, 3);
  assert.equal(guestSummary.losses, 2);
  assert.equal(guestSummary.recentGames.length, 1);
  assert.equal(service.getSummary({ accountId: 'account-1', playerType: 'registered_user' }).status, 'complete');
  assert.equal(service.getFullHistory({ accountId: 'account-1', playerType: 'registered_user' }).accountId, 'account-1');

  const partialService = createProfileSummaryService({
    clock: {
      now: () => new Date('2026-03-14T12:00:00.000Z')
    },
    profileDataAccessService: {
      loadFullHistory() {
        return {
          accountId: 'account-1',
          games: [],
          retrievedAt: '2026-03-14T12:00:00.000Z'
        };
      },
      loadRegisteredProfile() {
        return {
          availableData: {
            eloRating: 1200
          },
          message: 'Partial.',
          missingFields: ['recentGames'],
          snapshotCapturedAt: '2026-03-14T12:00:00.000Z',
          status: 'partial'
        };
      }
    }
  });
  assert.equal(partialService.getSummary({ accountId: 'account-1', playerType: 'registered_user' }).status, 'partial');

  const failedService = createProfileSummaryService({
    clock: {
      now: () => new Date('2026-03-14T12:00:00.000Z')
    },
    profileDataAccessService: {
      loadFullHistory() {
        return {
          accountId: 'account-1',
          games: [],
          retrievedAt: '2026-03-14T12:00:00.000Z'
        };
      },
      loadRegisteredProfile() {
        return {
          message: 'Unavailable.',
          status: 'failed'
        };
      }
    }
  });
  assert.equal(failedService.getSummary({ accountId: 'account-1', playerType: 'registered_user' }).status, 'failed');
});

test('profile error state service returns consistent response payloads', () => {
  const service = createProfileErrorStateService();

  assert.deepEqual(service.buildHistoryForbiddenResponse(), {
    errorCode: PROFILE_ERROR_CODES.PROFILE_HISTORY_REGISTERED_ONLY,
    message: 'Only registered players can view full profile history.'
  });
  assert.deepEqual(
    service.buildPartialResponse({
      availableData: {
        eloRating: 1010
      },
      message: 'Partial.',
      missingFields: ['recentGames'],
      snapshotCapturedAt: '2026-03-14T12:00:00.000Z'
    }),
    {
      availableData: {
        eloRating: 1010
      },
      message: 'Partial.',
      missingFields: ['recentGames'],
      playerType: 'registered_user',
      snapshotCapturedAt: '2026-03-14T12:00:00.000Z'
    }
  );
  assert.equal(
    service.buildSessionDeniedResponse({
      message: 'Denied.',
      recoveryAction: 'relogin'
    }).errorCode,
    PROFILE_ERROR_CODES.PROFILE_ACCESS_DENIED_SESSION_INVALID
  );
  assert.equal(service.buildUnavailableResponse().retryable, true);
});

test('profile session validation service accepts valid registered and guest sessions and rejects invalid ones', async () => {
  const { context } = createTestApp();
  const account = await seedRegisteredAccount(context, {
    suffix: 'profile-validation'
  });
  const session = seedSession(context, {
    accountId: account.accountId,
    sessionId: 'session-valid'
  });
  const guestSession = seedGuestSession(context, {
    guestSessionId: 'guest-valid'
  });
  const service = createProfileSessionValidationService({
    authenticatedSessionModel: context.models.authenticatedSessionModel,
    guestSessionModel: context.models.guestSessionModel
  });

  assert.deepEqual(
    service.validateSummaryRequest({
      headers: {
        'x-session-id': session.sessionId
      }
    }),
    {
      accountId: account.accountId,
      playerType: 'registered_user',
      sessionId: session.sessionId
    }
  );
  assert.deepEqual(
    service.validateSummaryRequest({
      headers: {
        'x-guest-session-id': guestSession.guestSessionId,
        'x-player-role': 'guest_user'
      }
    }),
    {
      guestSessionId: guestSession.guestSessionId,
      playerType: 'guest_user'
    }
  );
  assert.equal(
    service.validateHistoryRequest({
      headers: {
        'x-guest-session-id': guestSession.guestSessionId,
        'x-player-role': 'guest_user'
      }
    }).playerType,
    'guest_user'
  );

  assert.throws(
    () =>
      service.validateSummaryRequest({
        headers: {}
      }),
    {
      message: /invalid or expired/u
    }
  );
  assert.throws(
    () =>
      service.validateSummaryRequest({
        headers: {
          'x-guest-session-id': guestSession.guestSessionId
        }
      }),
    {
      message: /guest session is invalid or expired/u
    }
  );
  assert.throws(
    () =>
      service.validateSummaryRequest({
        headers: {
          'x-player-role': 'guest_user'
        }
      }),
    {
      message: /guest session is invalid or expired/u
    }
  );
  assert.throws(
    () =>
      service.validateHistoryRequest({
        headers: {}
      }),
    {
      message: /invalid or expired/u
    }
  );

  context.models.authenticatedSessionModel.update({
    ...session,
    status: 'terminated',
    terminatedAt: '2026-03-14T12:30:00.000Z',
    terminationReason: 'logout',
    updatedAt: '2026-03-14T12:30:00.000Z'
  });
  context.models.guestSessionModel.update(guestSession.guestSessionId, (current) => ({
    ...current,
    status: 'terminated'
  }));

  assert.throws(
    () =>
      service.validateHistoryRequest({
        headers: {
          'x-session-id': session.sessionId
        }
      }),
    {
      message: /invalid or expired/u
    }
  );
  assert.throws(
    () =>
      service.validateSummaryRequest({
        headers: {
          'x-guest-session-id': guestSession.guestSessionId,
          'x-player-role': 'guest_user'
        }
      }),
    {
      message: /guest session is invalid or expired/u
    }
  );
});

test('profile router forwards history-route exceptions to the shared error handler', async () => {
  const app = express();
  app.use(
    '/api/profile',
    createProfileRouter({
      profileErrorStateService: createProfileErrorStateService(),
      profileSessionValidationService: {
        validateHistoryRequest() {
          throw new Error('history exploded');
        },
        validateSummaryRequest() {
          throw new Error('unused');
        }
      },
      profileSummaryService: {
        getFullHistory() {
          return {
            accountId: 'unused',
            games: [],
            retrievedAt: '2026-03-14T12:00:00.000Z'
          };
        },
        getSummary() {
          return {
            status: 'complete',
            summary: createGuestSummarySnapshot({
              snapshotCapturedAt: '2026-03-14T12:00:00.000Z'
            })
          };
        }
      }
    })
  );
  app.use(errorHandler);

  const response = await getProfileHistory(app, {
    'x-session-id': 'session-1'
  });

  assert.equal(response.status, 500);
  assert.deepEqual(response.body, {
    errorCode: 'INTERNAL_SERVER_ERROR',
    message: 'The server could not complete the request.'
  });
});
