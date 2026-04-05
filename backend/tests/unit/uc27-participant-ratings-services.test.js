/* Purpose: Close UC-027 backend coverage gaps for repository helpers, request policy, operational-event sanitization, and full-unavailable query behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createMatchParticipantRatingOperationalEventModel } from '../../src/models/matchParticipantRatings/matchParticipantRatingOperationalEventModel.js';
import { createMatchParticipantRatingsRepository } from '../../src/repositories/matchParticipantRatings/matchParticipantRatingsRepository.js';
import { createMatchParticipantRatingsOperationalEventService } from '../../src/services/matchParticipantRatings/matchParticipantRatingsOperationalEventService.js';
import { createMatchParticipantRatingsQueryService } from '../../src/services/matchParticipantRatings/matchParticipantRatingsQueryService.js';
import { createMatchParticipantRatingsRequestPolicy } from '../../src/services/matchParticipantRatings/matchParticipantRatingsRequestPolicy.js';
import { createMatchParticipantRatingsResponseMapper } from '../../src/services/matchParticipantRatings/matchParticipantRatingsResponseMapper.js';
import { createMatchParticipantRatingsRetryService } from '../../src/services/matchParticipantRatings/matchParticipantRatingsRetryService.js';
import { createMatchParticipantRatingsVisibilityPolicyService } from '../../src/services/matchParticipantRatings/matchParticipantRatingsVisibilityPolicyService.js';
import { GUEST_SESSION_STATUS } from '../../src/models/guest/guestSessionModel.js';
import { ROLES } from '../../src/security/roles.js';

test('participant-rating repository resolves roster labels, snapshots, timestamps, and unavailable-id shapes', async () => {
  const matches = new Map([
    [
      'match-active',
      {
        guestParticipationAllowed: true,
        matchId: 'match-active',
        participants: [
          {
            accountId: 'account-label',
            participantId: 'participant-label',
            playerLabel: ' Captain ',
            role: 'registered_user'
          },
          {
            accountId: 'account-display',
            displayName: ' Visible Name ',
            participantId: 'participant-display',
            role: 'registered_user'
          },
          {
            accountId: 'account-username',
            participantId: 'participant-username',
            role: 'registered_user'
          },
          {
            guestSessionId: 'guest-4',
            participantId: 'participant-guest',
            role: 'guest_user'
          },
          {
            guestSessionId: 'guest-5',
            participantId: 'participant-guest-label',
            playerLabel: ' Guest Captain ',
            role: 'guest_user'
          },
          {
            displayName: ' Guest Visible ',
            guestSessionId: 'guest-6',
            participantId: 'participant-guest-display',
            role: 'guest_user'
          },
          {
            participantId: 'participant-guest-fallback',
            role: 'guest_user'
          },
          {
            participantId: 'participant-fallback',
            role: 'registered_user'
          }
        ],
        status: 'active'
      }
    ],
    [
      'match-pending',
      {
        guestParticipationAllowed: false,
        matchId: 'match-pending',
        matchMode: undefined,
        participants: undefined,
        status: 'waiting'
      }
    ]
  ]);
  const repository = createMatchParticipantRatingsRepository({
    clock: {
      now: () => new Date('2026-03-24T00:00:00.000Z')
    },
    guestSessionModel: {
      findById(guestSessionId) {
        if (guestSessionId === 'guest-4') {
          return {
            createdAt: '2026-03-19T00:00:00.000Z',
            playerState: {
              sessionCompetitiveProfile: {
                eloRating: 1042,
                initializedAt: '2026-03-19T00:00:00.000Z'
              }
            }
          };
        }

        if (guestSessionId === 'guest-5') {
          return {
            createdAt: '2026-03-18T00:00:00.000Z',
            playerState: {}
          };
        }

        return null;
      }
    },
    matchRuntimeService: {
      getMatch(matchId) {
        return matches.get(matchId) ?? null;
      }
    },
    playerAccountModel: {
      findById(accountId) {
        if (accountId === 'account-username') {
          return {
            username: 'AccountUser'
          };
        }

        return null;
      }
    },
    playerCompetitiveProfileModel: {
      findByAccountId(accountId) {
        if (accountId === 'account-label') {
          return {
            eloRating: 1550,
            initializedAt: '2026-03-20T00:00:00.000Z'
          };
        }

        return null;
      }
    },
    testControls: {
      matchParticipantRatingsRequestFailuresRemainingByMatchId: {
        'match-active': 1
      },
      matchParticipantRatingsTemporarilyUnavailableParticipantIdsByMatchId: {
        'match-active': new Set(['participant-display']),
        'match-pending': ['participant-fallback']
      }
    }
  });

  assert.deepEqual(await repository.consumeConfiguredRequestFailure('match-active'), {
    reason: 'rating_service_unavailable'
  });
  assert.equal(await repository.consumeConfiguredRequestFailure('match-active'), null);

  assert.deepEqual(await repository.listRosterParticipants('match-active'), [
    {
      accountId: 'account-label',
      displayName: 'Captain',
      guestSessionId: null,
      isConnected: true,
      participantId: 'participant-label',
      role: 'registered_user'
    },
    {
      accountId: 'account-display',
      displayName: 'Visible Name',
      guestSessionId: null,
      isConnected: true,
      participantId: 'participant-display',
      role: 'registered_user'
    },
    {
      accountId: 'account-username',
      displayName: 'AccountUser',
      guestSessionId: null,
      isConnected: true,
      participantId: 'participant-username',
      role: 'registered_user'
    },
    {
      accountId: null,
      displayName: 'Guest guest-4',
      guestSessionId: 'guest-4',
      isConnected: true,
      participantId: 'participant-guest',
      role: 'guest_user'
    },
    {
      accountId: null,
      displayName: 'Guest Captain',
      guestSessionId: 'guest-5',
      isConnected: true,
      participantId: 'participant-guest-label',
      role: 'guest_user'
    },
    {
      accountId: null,
      displayName: 'Guest Visible',
      guestSessionId: 'guest-6',
      isConnected: true,
      participantId: 'participant-guest-display',
      role: 'guest_user'
    },
    {
      accountId: null,
      displayName: 'participant-guest-fallback',
      guestSessionId: null,
      isConnected: true,
      participantId: 'participant-guest-fallback',
      role: 'guest_user'
    },
    {
      accountId: null,
      displayName: 'participant-fallback',
      guestSessionId: null,
      isConnected: true,
      participantId: 'participant-fallback',
      role: 'registered_user'
    }
  ]);

  assert.deepEqual(repository.getCurrentMatchContext('match-pending'), {
    guestParticipationAllowed: false,
    matchId: 'match-pending',
    matchMode: 'non_ranked',
    phase: 'pre_match',
    privacyRestricted: false,
    status: 'waiting'
  });
  assert.deepEqual(repository.getCurrentMatchContext('match-active'), {
    guestParticipationAllowed: true,
    matchId: 'match-active',
    matchMode: 'non_ranked',
    phase: 'in_match',
    privacyRestricted: false,
    status: 'active'
  });

  const savedRequest = repository.saveRequest({
    requestId: 'request-1'
  });
  const savedPanelState = repository.savePanelState({
    panelState: {
      participantIds: ['participant-label'],
      requestId: 'request-1'
    },
    viewerKey: 'match-active::participant-label'
  });
  repository.saveAttempt({
    requestId: 'request-1'
  });

  assert.deepEqual(savedRequest, {
    requestId: 'request-1'
  });
  assert.deepEqual(savedPanelState, {
    participantIds: ['participant-label'],
    requestId: 'request-1'
  });
  assert.equal(repository.listRequests().length, 1);
  assert.equal(repository.listPanelStates().length, 1);
  assert.equal(repository.listAttempts('request-1').length, 1);
  assert.deepEqual(repository.listAttempts('missing-request'), []);
  assert.deepEqual(repository.getLatestPanelState('match-active::participant-label'), {
    participantIds: ['participant-label'],
    requestId: 'request-1'
  });

  assert.deepEqual(
    repository.getTemporarilyUnavailableParticipantIds('match-active'),
    new Set(['participant-display'])
  );
  assert.deepEqual(
    repository.getTemporarilyUnavailableParticipantIds('match-pending'),
    new Set(['participant-fallback'])
  );
  assert.deepEqual(repository.getTemporarilyUnavailableParticipantIds('missing'), new Set());
  assert.deepEqual(await repository.listRosterParticipants('match-pending'), []);

  assert.equal(repository.loadRatingRecord({ accountId: 'account-label' }).eloRating, 1550);
  assert.equal(repository.loadRatingRecord({ guestSessionId: 'guest-4' }).eloRating, 1042);
  assert.equal(repository.loadRatingRecord({ guestSessionId: 'guest-5' }).eloRating, 1000);
  assert.equal(repository.loadRatingRecord({ accountId: '' }), null);
  assert.equal(repository.normalizeViewerKey({ matchId: 'match-active', participantId: 'viewer' }), 'match-active::viewer');
  assert.equal(repository.getRetrySequence('viewer-key'), 0);
  assert.equal(repository.setRetrySequence('viewer-key', 3), 3);
  assert.equal(repository.getRetrySequence('viewer-key'), 3);
  repository.resetRetrySequence('viewer-key');
  assert.equal(repository.getRetrySequence('viewer-key'), 0);
  assert.equal(repository.getTimestamp(), '2026-03-24T00:00:00.000Z');

  assert.throws(() => repository.getCurrentMatchContext('missing'), /no current match roster exists/i);
});

test('participant-rating repository applies configured response delays before reading roster or failure state', async () => {
  const repository = createMatchParticipantRatingsRepository({
    clock: {
      now: () => new Date('2026-03-24T00:00:00.000Z')
    },
    matchRuntimeService: {
      getMatch(matchId) {
        if (matchId !== 'match-delay') {
          return null;
        }

        return {
          guestParticipationAllowed: true,
          matchId: 'match-delay',
          participants: [
            {
              accountId: 'account-delay',
              participantId: 'participant-delay',
              role: 'registered_user'
            }
          ],
          status: 'active'
        };
      }
    },
    playerAccountModel: {
      findById() {
        return {
          username: 'DelayedUser'
        };
      }
    },
    playerCompetitiveProfileModel: {
      findByAccountId() {
        return null;
      }
    },
    testControls: {
      matchParticipantRatingsResponseDelayMsByMatchId: {
        'match-delay': 1
      }
    }
  });

  assert.equal(await repository.consumeConfiguredRequestFailure('match-delay'), null);
  assert.deepEqual(await repository.listRosterParticipants('match-delay'), [
    {
      accountId: 'account-delay',
      displayName: 'DelayedUser',
      guestSessionId: null,
      isConnected: true,
      participantId: 'participant-delay',
      role: 'registered_user'
    }
  ]);
});

test('participant-rating operational-event service removes secret and hidden fields while preserving visible metadata', () => {
  const operationalEventService = createMatchParticipantRatingsOperationalEventService({
    clock: {
      now: () => new Date('2026-03-24T00:00:00.000Z')
    },
    operationalEventModel: createMatchParticipantRatingOperationalEventModel()
  });

  const event = operationalEventService.recordEvent({
    eventType: 'rating_retrieval_temporarily_unavailable',
    matchId: 'match-1',
    metadata: {
      cookie: 'hidden-cookie',
      nested: {
        exactEloRating: 1600,
        keep: 'visible'
      },
      tokens: [
        {
          authToken: 'hidden',
          keep: 'entry'
        }
      ]
    },
    requestId: 'request-1'
  });

  assert.deepEqual(event.metadata, {
    nested: {
      keep: 'visible'
    }
  });
  assert.equal(operationalEventService.listEvents().length, 1);
});

test('participant-rating request policy validates inputs and authorizes registered and guest actors', () => {
  const authorizeCalls = [];
  const policy = createMatchParticipantRatingsRequestPolicy({
    authenticatedSessionModel: {
      findById(sessionId) {
        const sessions = {
          'session-registered': {
            accountId: 'account-1',
            role: ROLES.REGISTERED_USER,
            status: 'active'
          },
          'session-admin': {
            accountId: 'account-admin',
            role: ROLES.ADMIN,
            status: 'active'
          },
          'session-service': {
            accountId: 'account-service',
            role: ROLES.BACKEND_SERVICE,
            status: 'active'
          },
          'session-inactive': {
            accountId: 'account-inactive',
            role: ROLES.REGISTERED_USER,
            status: 'revoked'
          }
        };

        return sessions[sessionId] ?? null;
      }
    },
    guestSessionModel: {
      findById(guestSessionId) {
        const sessions = {
          'guest-active': {
            guestSessionId: 'guest-active',
            role: ROLES.GUEST_USER,
            status: GUEST_SESSION_STATUS.ACTIVE
          },
          'guest-terminated': {
            guestSessionId: 'guest-terminated',
            role: ROLES.GUEST_USER,
            status: GUEST_SESSION_STATUS.TERMINATED
          }
        };

        return sessions[guestSessionId] ?? null;
      }
    },
    matchRuntimeService: {
      authorizeParticipantActor(payload) {
        authorizeCalls.push(payload);
        return {
          participant: {
            participantId: payload.participantId
          }
        };
      }
    }
  });

  assert.equal(policy.assertPhase(' pre_match '), 'pre_match');
  assert.equal(policy.assertSource(' manual_retry '), 'manual_retry');

  const registeredAuthorization = policy.authorizeMatchParticipant({
    headers: {
      'x-match-participant-id': 'participant-1',
      'x-session-id': 'session-registered'
    },
    params: {
      matchId: 'match-1'
    }
  });
  assert.equal(registeredAuthorization.actor.accountId, 'account-1');

  const guestAuthorization = policy.authorizeMatchParticipant({
    headers: {
      'x-guest-session-id': 'guest-active',
      'x-match-participant-id': 'participant-guest',
      'x-player-role': 'guest_user'
    },
    params: {
      matchId: 'match-1'
    }
  });
  assert.equal(guestAuthorization.actor.guestSessionId, 'guest-active');

  assert.deepEqual(authorizeCalls[0].actor, {
    accountId: 'account-1',
    role: 'registered_user'
  });
  assert.deepEqual(authorizeCalls[1].actor, {
    guestSessionId: 'guest-active',
    role: 'guest_user'
  });

  assert.throws(() => policy.assertPhase(undefined), /phase must be one of pre_match or in_match/i);
  assert.throws(() => policy.assertPhase('later'), /phase must be one of pre_match or in_match/i);
  assert.throws(() => policy.assertSource(undefined), /source must be one of/i);
  assert.throws(() => policy.assertSource('refresh'), /source must be one of/i);
  assert.throws(
    () =>
      policy.authorizeMatchParticipant({
        headers: {
          'x-player-role': 'guest_user'
        },
        params: {
          matchId: 'match-1'
        }
      }),
    /valid guest session is required/i
  );
  assert.throws(
    () =>
      policy.authorizeMatchParticipant({
        headers: {
          'x-session-id': 'session-inactive'
        },
        params: {
          matchId: 'match-1'
        }
      }),
    /valid session is required/i
  );
  assert.throws(
    () =>
      policy.authorizeMatchParticipant({
        headers: {
          'x-session-id': 'session-admin'
        },
        params: {
          matchId: 'match-1'
        }
      }),
    /admin sessions do not have a live opponent-rating spectator override/i
  );
  assert.throws(
    () =>
      policy.authorizeMatchParticipant({
        headers: {
          'x-session-id': 'session-service'
        },
        params: {
          matchId: 'match-1'
        }
      }),
    /this session role is not allowed/i
  );
  assert.throws(
    () =>
      policy.authorizeMatchParticipant({
        headers: {
          'x-guest-session-id': 'guest-terminated',
          'x-player-role': 'guest_user'
        },
        params: {
          matchId: 'match-1'
        }
      }),
    /valid guest session is required/i
  );
  assert.throws(
    () =>
      policy.authorizeMatchParticipant({
        headers: {},
        params: {
          matchId: 'match-1'
        }
      }),
    /valid session is required/i
  );
  assert.throws(
    () =>
      policy.authorizeMatchParticipant({
        headers: {
          'x-session-id': 'session-registered'
        },
        params: {
          matchId: 'match-1'
        }
      }),
    /active match participant identifier is required/i
  );
});

test('participant-rating query service returns full temporary-unavailable payloads when every participant is unavailable on retry', async () => {
  const savedAttempts = [];
  const savedPanelStates = [];
  const savedRequests = [];
  const recordedEvents = [];
  let retrySequence = 0;

  const repository = {
    async consumeConfiguredRequestFailure() {
      return null;
    },
    getCurrentMatchContext() {
      return {
        matchMode: 'ranked',
        privacyRestricted: false
      };
    },
    getLatestPanelState() {
      return null;
    },
    getRetrySequence() {
      return retrySequence;
    },
    getTemporarilyUnavailableParticipantIds() {
      return new Set(['participant-1', 'participant-2']);
    },
    async listRosterParticipants() {
      return [
        {
          accountId: 'account-1',
          displayName: 'One',
          participantId: 'participant-1',
          role: 'registered_user'
        },
        {
          accountId: 'account-2',
          displayName: 'Two',
          participantId: 'participant-2',
          role: 'registered_user'
        }
      ];
    },
    loadRatingRecord(accountId) {
      return {
        accountId,
        eloRating: 1500,
        initializedAt: '2026-03-24T00:00:00.000Z'
      };
    },
    normalizeViewerKey({ matchId, participantId }) {
      return `${matchId}::${participantId}`;
    },
    resetRetrySequence() {
      retrySequence = 0;
    },
    saveAttempt(attempt) {
      savedAttempts.push(attempt);
      return attempt;
    },
    savePanelState(payload) {
      savedPanelStates.push(payload);
      return payload;
    },
    saveRequest(requestRecord) {
      savedRequests.push(requestRecord);
      return requestRecord;
    },
    setRetrySequence(_viewerKey, nextSequence) {
      retrySequence = nextSequence;
      return retrySequence;
    }
  };
  const clock = {
    now: () => new Date('2026-03-24T00:00:00.000Z')
  };
  const queryService = createMatchParticipantRatingsQueryService({
    clock,
    operationalEventService: {
      recordEvent(event) {
        recordedEvents.push(event);
        return event;
      }
    },
    repository,
    responseMapper: createMatchParticipantRatingsResponseMapper(),
    retryService: createMatchParticipantRatingsRetryService({ repository }),
    visibilityPolicyService: createMatchParticipantRatingsVisibilityPolicyService({ clock })
  });

  const result = await queryService.getParticipantRatings({
    matchId: 'match-1',
    participantId: 'participant-1',
    phase: 'in_match',
    sessionContext: {
      playerType: 'registered_user'
    },
    source: 'reconnect_reload'
  });

  assert.equal(result.status, 503);
  assert.equal(result.body.panelState, 'temporarily_unavailable');
  assert.equal(result.body.nextAutoRetrySeconds, 5);
  assert.equal(savedRequests[0].requestOutcome, 'success');
  assert.equal(savedAttempts[0].attemptStatus, 'failed_temporary');
  assert.equal(savedAttempts[0].attemptType, 'reconnect_reload');
  assert.equal(savedAttempts[0].nextRetryDueAt, '2026-03-24T00:00:05.000Z');
  assert.equal(savedPanelStates[0].panelState.panelAvailability, 'temporarily_unavailable');
  assert.deepEqual(recordedEvents[0].metadata.participantIds, ['participant-1', 'participant-2']);
});

test('participant-rating query service returns exact ratings for all guest participants with guest-session profiles', async () => {
  const repository = {
    async consumeConfiguredRequestFailure() {
      return null;
    },
    getCurrentMatchContext() {
      return {
        matchMode: 'ranked',
        privacyRestricted: false
      };
    },
    getLatestPanelState() {
      return null;
    },
    getTemporarilyUnavailableParticipantIds() {
      return new Set();
    },
    async listRosterParticipants() {
      return [
        {
          displayName: 'Guest Viewer',
          guestSessionId: 'guest-self',
          participantId: 'participant-guest-self',
          role: 'guest_user'
        },
        {
          displayName: 'Guest Opponent',
          guestSessionId: 'guest-opponent',
          participantId: 'participant-guest-opponent',
          role: 'guest_user'
        },
        {
          accountId: 'account-registered',
          displayName: 'Registered Opponent',
          participantId: 'participant-registered',
          role: 'registered_user'
        }
      ];
    },
    loadRatingRecord({ accountId = null, guestSessionId = null } = {}) {
      if (accountId === 'account-registered') {
        return {
          accountId,
          eloRating: 1610,
          initializedAt: '2026-03-24T00:00:00.000Z'
        };
      }

      if (guestSessionId === 'guest-self') {
        return {
          eloRating: 1474,
          guestSessionId,
          initializedAt: '2026-03-24T00:00:00.000Z'
        };
      }

      if (guestSessionId === 'guest-opponent') {
        return {
          eloRating: 1388,
          guestSessionId,
          initializedAt: '2026-03-24T00:00:00.000Z'
        };
      }

      return null;
    },
    normalizeViewerKey({ matchId, participantId }) {
      return `${matchId}::${participantId}`;
    },
    resetRetrySequence() {},
    saveAttempt(attempt) {
      return attempt;
    },
    savePanelState(payload) {
      return payload;
    },
    saveRequest(requestRecord) {
      return requestRecord;
    },
    setRetrySequence(_viewerKey, nextSequence) {
      return nextSequence;
    }
  };
  const clock = {
    now: () => new Date('2026-03-24T00:00:00.000Z')
  };
  const queryService = createMatchParticipantRatingsQueryService({
    clock,
    operationalEventService: {
      recordEvent(event) {
        return event;
      }
    },
    repository,
    responseMapper: createMatchParticipantRatingsResponseMapper(),
    retryService: createMatchParticipantRatingsRetryService({ repository }),
    visibilityPolicyService: createMatchParticipantRatingsVisibilityPolicyService({ clock })
  });

  const result = await queryService.getParticipantRatings({
    matchId: 'match-guest',
    participantId: 'participant-guest-self',
    phase: 'in_match',
    sessionContext: {
      playerType: 'guest_user'
    },
    source: 'panel_open'
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.panelState, 'loaded');
  assert.equal(
    result.body.participants.find(
      (participant) => participant.participantId === 'participant-guest-self'
    ).ratingState,
    'exact_rating'
  );
  assert.equal(
    result.body.participants.find(
      (participant) => participant.participantId === 'participant-guest-self'
    ).exactEloRating,
    1474
  );
  assert.equal(
    result.body.participants.find(
      (participant) => participant.participantId === 'participant-guest-opponent'
    ).ratingState,
    'exact_rating'
  );
  assert.equal(
    result.body.participants.find(
      (participant) => participant.participantId === 'participant-guest-opponent'
    ).exactEloRating,
    1388
  );
  assert.equal(
    result.body.participants.find(
      (participant) => participant.participantId === 'participant-registered'
    ).ratingState,
    'exact_rating'
  );
});

test('participant-rating repository returns null for missing guest sessions and default guest lookups', () => {
  const repositoryWithGuestModel = createMatchParticipantRatingsRepository({
    clock: {
      now: () => new Date('2026-03-24T00:00:00.000Z')
    },
    guestSessionModel: {
      findById(guestSessionId) {
        if (guestSessionId === 'guest-without-created-at') {
          return {
            playerState: {}
          };
        }

        return null;
      }
    },
    matchRuntimeService: {
      getMatch() {
        return null;
      }
    },
    playerAccountModel: {
      findById() {
        return null;
      }
    },
    playerCompetitiveProfileModel: {
      findByAccountId() {
        return null;
      }
    }
  });
  const repositoryWithDefaultGuestModel = createMatchParticipantRatingsRepository({
    clock: {
      now: () => new Date('2026-03-24T00:00:00.000Z')
    },
    matchRuntimeService: {
      getMatch() {
        return null;
      }
    },
    playerAccountModel: {
      findById() {
        return null;
      }
    },
    playerCompetitiveProfileModel: {
      findByAccountId() {
        return null;
      }
    }
  });

  assert.equal(
    repositoryWithGuestModel.loadRatingRecord({
      guestSessionId: 'guest-missing'
    }),
    null
  );
  assert.deepEqual(
    repositoryWithGuestModel.loadRatingRecord({
      guestSessionId: 'guest-without-created-at'
    }),
    {
      eloRating: 1000,
      guestSessionId: 'guest-without-created-at',
      initializedAt: null
    }
  );
  assert.equal(
    repositoryWithDefaultGuestModel.loadRatingRecord({
      guestSessionId: 'guest-default-missing'
    }),
    null
  );
});

test('participant-rating repository falls back to participant ids and registered labels when roster data is sparse', async () => {
  const repository = createMatchParticipantRatingsRepository({
    clock: {
      now: () => new Date('2026-03-24T00:00:00.000Z')
    },
    matchRuntimeService: {
      getMatch(matchId) {
        if (matchId !== 'match-roster-fallbacks') {
          return null;
        }

        return {
          matchId,
          participants: [
            {
              accountId: 'account-roster-1',
              participantId: 'participant-roster-1',
              playerId: 'account:account-roster-1',
              playerLabel: '   ',
              role: 'registered_user'
            },
            {
              guestSessionId: 'guest-roster-1',
              participantId: 'participant-roster-guest-session',
              role: 'guest_user'
            },
            {
              accountId: null,
              participantId: 'participant-roster-guest',
              playerId: 'guest:guest-roster',
              role: 'guest_user'
            },
            {
              role: 'guest_user'
            },
            {
              accountId: null,
              participantId: null,
              playerId: null,
              role: 'registered_user'
            }
          ]
        };
      }
    },
    playerAccountModel: {
      findById(accountId) {
        if (accountId === 'account-roster-1') {
          return {
            username: 'roster_username'
          };
        }

        return null;
      }
    },
    playerCompetitiveProfileModel: {
      findByAccountId() {
        return null;
      }
    }
  });

  assert.deepEqual(await repository.listRosterParticipants('match-roster-fallbacks'), [
    {
      accountId: 'account-roster-1',
      displayName: 'roster_username',
      guestSessionId: null,
      isConnected: true,
      participantId: 'participant-roster-1',
      role: 'registered_user'
    },
    {
      accountId: null,
      displayName: 'Guest guest-roster-1',
      guestSessionId: 'guest-roster-1',
      isConnected: true,
      participantId: 'participant-roster-guest-session',
      role: 'guest_user'
    },
    {
      accountId: null,
      displayName: 'participant-roster-guest',
      guestSessionId: null,
      isConnected: true,
      participantId: 'participant-roster-guest',
      role: 'guest_user'
    },
    {
      accountId: null,
      displayName: 'Guest player',
      guestSessionId: null,
      isConnected: true,
      participantId: undefined,
      role: 'guest_user'
    },
    {
      accountId: null,
      displayName: 'Registered player',
      guestSessionId: null,
      isConnected: true,
      participantId: null,
      role: 'registered_user'
    }
  ]);
});
