/* Purpose: Close UC-29 backend coverage gaps for leaderboard models, policy ordering, and non-temporary service errors. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createCompetitiveLeaderboardEntry,
  createFallbackViewDescriptor,
  createOwnRankContext,
  sanitizeCompetitiveLeaderboardMetadata
} from '../../src/models/leaderboards/competitiveLeaderboard.js';
import { createCompetitiveLeaderboardController } from '../../src/api/leaderboards/competitiveLeaderboardController.js';
import { createCompetitiveLeaderboardOperationalEventModel } from '../../src/models/leaderboards/competitiveLeaderboardOperationalEventModel.js';
import { createCompetitiveLeaderboardPolicy } from '../../src/policies/leaderboards/competitiveLeaderboardPolicy.js';
import { createCompetitiveLeaderboardRepository } from '../../src/repositories/leaderboards/competitiveLeaderboardRepository.js';
import { createCompetitiveLeaderboardService } from '../../src/services/leaderboards/competitiveLeaderboardService.js';

test('leaderboard model helpers sanitize arrays and secret fields while preserving visible metadata', () => {
  const sanitized = sanitizeCompetitiveLeaderboardMetadata([
    {
      child: {
        keep: 'ok',
        token: 'hidden-token'
      },
      keep: 'visible',
      password: 'hidden-password'
    }
  ]);

  assert.equal(Array.isArray(sanitized), true);
  assert.equal(sanitized[0].keep, 'visible');
  assert.equal('password' in sanitized[0], false);
  assert.equal(sanitized[0].child.keep, 'ok');
  assert.equal('token' in sanitized[0].child, false);

  assert.deepEqual(
    createCompetitiveLeaderboardEntry({
      currentElo: 1400,
      lossCount: 3,
      playerId: 'account-1',
      playerName: 'player-1',
      rankPosition: 2,
      winCount: 5
    }),
    {
      currentElo: 1400,
      isRequestingPlayer: false,
      lossCount: 3,
      playerId: 'account-1',
      playerName: 'player-1',
      rankPosition: 2,
      winCount: 5
    }
  );
  assert.deepEqual(createOwnRankContext({ contextState: 'unranked' }), {
    contextState: 'unranked',
    rankPosition: null
  });
  assert.deepEqual(
    createFallbackViewDescriptor({
      scope: 'global'
    }),
    {
      qualifier: null,
      scope: 'global'
    }
  );
});

test('leaderboard operational event model covers metadata and event-id fallback branches', () => {
  const model = createCompetitiveLeaderboardOperationalEventModel();

  const explicitEvent = model.create({
    eventId: 'event-explicit',
    eventType: 'stale_result_suppressed',
    occurredAt: '2026-03-17T00:00:00.000Z',
    requestId: 'request-explicit',
    viewQualifier: null,
    viewScope: 'global'
  });
  const generatedEvent = model.create({
    eventType: 'leaderboard_retrieval_temporarily_unavailable',
    metadata: {
      reason: 'storage_unavailable'
    },
    occurredAt: '2026-03-17T00:01:00.000Z',
    requestId: 'request-generated',
    viewQualifier: 'na',
    viewScope: 'regional'
  });

  assert.equal(explicitEvent.eventId, 'event-explicit');
  assert.equal(typeof generatedEvent.eventId, 'string');
  assert.equal(generatedEvent.eventId.length > 0, true);
  assert.equal(Array.isArray(model.list()), true);
  assert.equal(model.list().length, 2);
});

test('leaderboard policy validates regional qualifiers and applies stable tie ordering', () => {
  const policy = createCompetitiveLeaderboardPolicy();
  const defaultedView = policy.assertViewRequest({
    qualifier: null,
    scope: undefined
  });

  assert.equal(defaultedView.scope, 'global');
  assert.equal(defaultedView.qualifier, null);
  assert.equal(policy.assertSource(undefined), 'page_open');

  const unknownSeasonEntries = policy.mapRowsToScopedEntries([
    {
      accountId: 'account-unknown-season',
      eloRating: 1300,
      initializedAt: 'invalid-date',
      lossCount: 0,
      playerName: 'unknown-season',
      winCount: 0
    }
  ]);

  assert.equal(unknownSeasonEntries[0].seasonQualifier, 'unknown');

  const fallbackVisibleLimitPolicy = createCompetitiveLeaderboardPolicy({
    visibleLimit: 0
  });
  assert.equal(fallbackVisibleLimitPolicy.visibleLimit, policy.visibleLimit);

  assert.throws(
    () => {
      policy.assertViewRequest({
        qualifier: null,
        scope: 'planetary'
      });
    },
    {
      message: /scope must be one of global, regional, or seasonal/i
    }
  );

  assert.throws(
    () => {
      policy.assertViewRequest({
        qualifier: 'mars',
        scope: 'regional'
      });
    },
    {
      message: /regional qualifier must be one of na, eu, or apac/i
    }
  );

  const ordered = policy.sortEntries([
    {
      accountId: 'account-b',
      eloRating: 1400,
      lossCount: 3,
      playerName: 'same',
      winCount: 7
    },
    {
      accountId: 'account-a',
      eloRating: 1400,
      lossCount: 3,
      playerName: 'same',
      winCount: 7
    },
    {
      accountId: 'account-c',
      eloRating: 1400,
      lossCount: 3,
      playerName: 'alpha',
      winCount: 7
    }
  ]);

  assert.equal(ordered[0].playerName, 'alpha');
  assert.equal(ordered[1].accountId, 'account-a');
  assert.equal(ordered[2].accountId, 'account-b');

  const orderedByWins = policy.sortEntries([
    {
      accountId: 'account-win-low',
      eloRating: 1400,
      lossCount: 1,
      playerName: 'wins-low',
      winCount: 4
    },
    {
      accountId: 'account-win-high',
      eloRating: 1400,
      lossCount: 4,
      playerName: 'wins-high',
      winCount: 9
    }
  ]);
  assert.equal(orderedByWins[0].accountId, 'account-win-high');

  const orderedByLosses = policy.sortEntries([
    {
      accountId: 'account-loss-high',
      eloRating: 1400,
      lossCount: 7,
      playerName: 'losses-high',
      winCount: 10
    },
    {
      accountId: 'account-loss-low',
      eloRating: 1400,
      lossCount: 2,
      playerName: 'losses-low',
      winCount: 10
    }
  ]);
  assert.equal(orderedByLosses[0].accountId, 'account-loss-low');
});

test('leaderboard repository normalizes nullable totals from database and test-control rows', async () => {
  const policy = {
    buildAvailableViewDescriptors() {
      return [];
    },
    filterEntriesForView(entries) {
      return entries;
    },
    mapRowsToScopedEntries(rows) {
      return rows.map((row) => ({
        ...row,
        regionQualifier: 'na',
        seasonQualifier: '2026'
      }));
    },
    sortEntries(entries) {
      return entries;
    },
    visibleLimit: 10
  };

  const dbRows = [
    {
      accountId: 'account-db-null',
      eloRating: 1500,
      initializedAt: '2026-03-17T00:00:00.000Z',
      playerName: 'db-null'
    },
    {
      accountId: 'account-db-counted',
      eloRating: 1490,
      initializedAt: '2026-03-17T00:00:00.000Z',
      playerName: 'db-counted'
    }
  ];
  const dbMatchTotals = [
    {
      accountId: 'account-db-null',
      lossCount: null,
      winCount: null
    },
    {
      accountId: 'account-db-counted',
      lossCount: 2,
      winCount: 5
    }
  ];

  const repositoryFromDatabase = createCompetitiveLeaderboardRepository({
    db: {
      prepare(sql) {
        if (sql.includes('FROM player_competitive_profiles')) {
          return {
            all() {
              return dbRows;
            }
          };
        }

        if (sql.includes('FROM player_match_results')) {
          return {
            all() {
              return dbMatchTotals;
            }
          };
        }

        throw new Error('Unexpected SQL statement in repository test stub.');
      }
    },
    policy
  });

  const databaseResult = await repositoryFromDatabase.fetchLeaderboardView({
    qualifier: null,
    scope: 'global',
    viewerAccountId: 'account-db-counted'
  });

  assert.equal(
    databaseResult.orderedEntries.find((entry) => entry.accountId === 'account-db-null')?.winCount,
    0
  );
  assert.equal(
    databaseResult.orderedEntries.find((entry) => entry.accountId === 'account-db-null')?.lossCount,
    0
  );
  assert.equal(
    databaseResult.orderedEntries.find((entry) => entry.accountId === 'account-db-counted')?.winCount,
    5
  );
  assert.equal(
    databaseResult.orderedEntries.find((entry) => entry.accountId === 'account-db-counted')?.lossCount,
    2
  );

  const repositoryFromTestControls = createCompetitiveLeaderboardRepository({
    db: {
      prepare() {
        return {
          all() {
            return [];
          }
        };
      }
    },
    policy,
    testControls: {
      competitiveLeaderboardRows: [
        {
          accountId: 'account-override-explicit',
          eloRating: 1480,
          initializedAt: '2026-03-17T00:00:00.000Z',
          lossCount: 3,
          playerName: 'override-explicit',
          winCount: 7
        },
        {
          accountId: 'account-override-default',
          eloRating: 1470,
          initializedAt: '2026-03-17T00:00:00.000Z',
          playerName: 'override-default'
        }
      ]
    }
  });

  const overrideResult = await repositoryFromTestControls.fetchLeaderboardView({
    qualifier: null,
    scope: 'global',
    viewerAccountId: 'account-override-default'
  });

  assert.equal(
    overrideResult.orderedEntries.find((entry) => entry.accountId === 'account-override-explicit')?.winCount,
    7
  );
  assert.equal(
    overrideResult.orderedEntries.find((entry) => entry.accountId === 'account-override-explicit')?.lossCount,
    3
  );
  assert.equal(
    overrideResult.orderedEntries.find((entry) => entry.accountId === 'account-override-default')?.winCount,
    0
  );
  assert.equal(
    overrideResult.orderedEntries.find((entry) => entry.accountId === 'account-override-default')?.lossCount,
    0
  );
});

test('leaderboard service rethrows non-temporary repository failures', async () => {
  const service = createCompetitiveLeaderboardService({
    clock: {
      now: () => new Date('2026-03-17T00:00:00.000Z')
    },
    operationalEventModel: createCompetitiveLeaderboardOperationalEventModel(),
    repository: {
      async fetchLeaderboardView() {
        throw new Error('boom');
      }
    }
  });

  await assert.rejects(
    () =>
      service.getLeaderboardResult({
        requestId: 'request-non-temporary-error',
        sessionContext: {
          accountId: 'account-1',
          playerType: 'registered_user'
        },
        source: 'page_open',
        view: {
          qualifier: null,
          scope: 'global'
        }
      }),
    {
      message: 'boom'
    }
  );
});

test('leaderboard service defaults temporary-unavailable reason metadata when repository omits reason', async () => {
  const service = createCompetitiveLeaderboardService({
    clock: {
      now: () => new Date('2026-03-17T00:00:00.000Z')
    },
    operationalEventModel: createCompetitiveLeaderboardOperationalEventModel(),
    repository: {
      async fetchLeaderboardView() {
        const error = new Error('temporary');
        error.code = 'COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE';
        throw error;
      }
    }
  });

  const result = await service.getLeaderboardResult({
    requestId: 'request-temporary-no-reason',
    sessionContext: {
      accountId: 'account-1',
      playerType: 'registered_user'
    },
    source: 'page_open',
    view: {
      qualifier: null,
      scope: 'global'
    }
  });

  assert.equal(result.status, 'temporary_unavailable');
  assert.equal(result.nextAutoRetrySeconds, 5);

  const events = service.listOperationalEvents();
  assert.equal(events.length, 2);
  assert.equal(events[0].metadata.reason, 'storage_unavailable');
  assert.equal(events[1].metadata.reason, 'storage_unavailable');
});

test('leaderboard controller falls back to the original session when presence refresh returns null', async () => {
  const router = createCompetitiveLeaderboardController({
    authenticatedSessionModel: {
      findById(sessionId) {
        return {
          accountId: 'account-controller-fallback',
          role: 'registered_user',
          sessionId,
          status: 'active'
        };
      }
    },
    competitiveLeaderboardPolicy: {
      assertSource(source) {
        return source ?? 'page_open';
      },
      assertViewRequest() {
        return {
          qualifier: null,
          scope: 'global'
        };
      }
    },
    competitiveLeaderboardService: {
      async getLeaderboardResult({ sessionContext }) {
        assert.deepEqual(sessionContext, {
          accountId: 'account-controller-fallback',
          playerType: 'registered_user',
          sessionId: 'session-controller-fallback'
        });

        return {
          emptyStateVisible: false,
          entries: [],
          generatedAt: '2026-03-17T00:00:00.000Z',
          ownRankContext: null,
          panelState: 'ready',
          qualifier: null,
          rankingPolicy: {
            visibleLimit: 10
          },
          scope: 'global',
          stateMessageKey: 'competitiveLeaderboard.ready',
          status: 'success',
          temporaryNoticeVisible: false
        };
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    },
    sessionPresenceService: {
      touchSession() {
        return null;
      }
    }
  });
  const handler = router.stack[0].route.stack[0].handle;
  const request = {
    headers: {
      'x-session-id': 'session-controller-fallback'
    },
    query: {
      scope: 'global',
      source: 'page_open'
    }
  };
  const response = {
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    statusCode: null,
    json(payload) {
      this.body = payload;
      return this;
    }
  };
  let forwardedError;

  await handler(request, response, (error) => {
    forwardedError = error;
  });

  assert.equal(forwardedError, undefined);
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.scope, 'global');
});
