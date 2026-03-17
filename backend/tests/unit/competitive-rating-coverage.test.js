/* Purpose: Close UC-025 backend branch coverage gaps for policy, service, and event edge paths. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/api/error-handler.js';
import { createCompetitiveRatingOperationalEventModel } from '../../src/models/competitiveRating/competitiveRatingOperationalEventModel.js';
import { createCompetitiveRatingAccessService } from '../../src/services/competitiveRating/competitiveRatingAccessService.js';
import { createCompetitiveRatingEnsureService } from '../../src/services/competitiveRating/competitiveRatingEnsureService.js';
import { createCompetitiveRatingOperationalEventService } from '../../src/services/competitiveRating/competitiveRatingOperationalEventService.js';
import { createCompetitiveRatingReadService } from '../../src/services/competitiveRating/competitiveRatingReadService.js';
import { createCompetitiveRatingRequestPolicy } from '../../src/services/competitiveRating/competitiveRatingRequestPolicy.js';

test('request policy rejects invalid guest, invalid registered, and non-registered active sessions', () => {
  const policy = createCompetitiveRatingRequestPolicy({
    authenticatedSessionModel: {
      findById(sessionId) {
        if (sessionId === 'admin-session') {
          return {
            accountId: 'account-admin',
            role: 'admin',
            sessionId,
            status: 'active'
          };
        }

        return null;
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    }
  });

  assert.throws(
    () =>
      policy.resolveAnySession({
        headers: {
          'x-guest-session-id': 'missing-guest',
          'x-player-role': 'guest_user'
        }
      }),
    (error) =>
      error instanceof ApiError &&
      error.errorCode === 'COMPETITIVE_RATING_SESSION_INVALID' &&
      /guest session is invalid or expired/i.test(error.message)
  );

  assert.throws(
    () =>
      policy.resolveAnySession({
        headers: {
          'x-player-role': 'guest_user'
        }
      }),
    (error) =>
      error instanceof ApiError &&
      error.errorCode === 'COMPETITIVE_RATING_SESSION_INVALID' &&
      /guest session is invalid or expired/i.test(error.message)
  );

  assert.throws(
    () =>
      policy.resolveAnySession({
        headers: {
          'x-session-id': 'missing-session'
        }
      }),
    (error) =>
      error instanceof ApiError &&
      error.errorCode === 'COMPETITIVE_RATING_SESSION_INVALID' &&
      /registered session is invalid or expired/i.test(error.message)
  );

  assert.throws(
    () =>
      policy.resolveAnySession({
        headers: {
          'x-session-id': 'admin-session'
        }
      }),
    (error) =>
      error instanceof ApiError && error.errorCode === 'COMPETITIVE_RATING_ACCOUNT_REQUIRED'
  );
});

test('access service covers ranked-match restriction and storage-unavailable read messaging', () => {
  const accessService = createCompetitiveRatingAccessService();

  const guestOutcome = accessService.buildGuestRestrictedOutcome({
    requestedContext: 'ranked_match'
  });
  const readUnavailable = accessService.buildReadTemporaryUnavailableResponse({
    reason: 'storage_unavailable'
  });

  assert.equal(guestOutcome.rankedEntryBlocked, true);
  assert.equal(guestOutcome.contextAccessAllowed, false);
  assert.equal(readUnavailable.reason, 'storage_unavailable');
  assert.match(readUnavailable.message, /storage recovers/i);
});

test('ensure service rethrows unexpected repository errors', () => {
  const ensureService = createCompetitiveRatingEnsureService({
    accessService: createCompetitiveRatingAccessService(),
    operationalEventService: {
      recordEvent() {}
    },
    repository: {
      ensureRecord() {
        throw new Error('unexpected ensure failure');
      }
    }
  });

  assert.throws(
    () =>
      ensureService.ensure({
        accountId: 'account-1',
        correlationRequestId: 'coverage-ensure-throw',
        requestedContext: 'competitive_profile'
      }),
    /unexpected ensure failure/
  );
});

test('read service handles storage failures and rethrows unknown read failures', () => {
  const accessService = createCompetitiveRatingAccessService();
  const recordedEvents = [];
  const readServiceWithStorageFailure = createCompetitiveRatingReadService({
    accessService,
    matchProjectionService: {
      createProjection() {
        return {
          accountId: 'account-1',
          displayContext: 'ranked_match',
          warningState: 'none'
        };
      }
    },
    operationalEventService: {
      recordEvent(event) {
        recordedEvents.push(event);
      }
    },
    repository: {
      loadRecord() {
        const error = new Error('storage offline');
        error.code = 'COMPETITIVE_RATING_STORAGE_UNAVAILABLE';
        throw error;
      },
      touchLastRetrievedAt() {
        return 'unused';
      }
    }
  });

  const unavailable = readServiceWithStorageFailure.getCurrentRating({
    accountId: 'account-1',
    correlationRequestId: 'coverage-read-storage'
  });
  assert.equal(unavailable.status, 'temporary_unavailable');
  assert.equal(unavailable.reason, 'storage_unavailable');
  assert.equal(recordedEvents.length, 1);

  const readServiceWithUnexpectedFailure = createCompetitiveRatingReadService({
    accessService,
    matchProjectionService: {
      createProjection() {
        return {
          accountId: 'account-1',
          displayContext: 'ranked_match',
          warningState: 'none'
        };
      }
    },
    operationalEventService: {
      recordEvent() {}
    },
    repository: {
      loadRecord() {
        throw new Error('unexpected read failure');
      },
      touchLastRetrievedAt() {
        return 'unused';
      }
    }
  });

  assert.throws(
    () =>
      readServiceWithUnexpectedFailure.getCurrentRating({
        accountId: 'account-2',
        correlationRequestId: 'coverage-read-throw'
      }),
    /unexpected read failure/
  );
});

test('operational event model clear removes all stored events', () => {
  const eventModel = createCompetitiveRatingOperationalEventModel();
  const explicitEvent = eventModel.create({
    correlationRequestId: 'explicit-event',
    eventId: 'event-fixed',
    eventType: 'creation_temporarily_unavailable',
    occurredAt: '2026-03-16T12:00:00.000Z',
    sourceContext: 'competitive_profile'
  });

  assert.equal(explicitEvent.eventId, 'event-fixed');
  assert.equal(explicitEvent.accountId, null);
  assert.deepEqual(explicitEvent.metadata, {});

  const eventService = createCompetitiveRatingOperationalEventService({
    clock: {
      now() {
        return new Date('2026-03-16T12:00:00.000Z');
      }
    },
    operationalEventModel: eventModel
  });

  eventService.recordEvent({
    accountId: 'account-1',
    correlationRequestId: 'coverage-clear',
    eventType: 'creation_temporarily_unavailable',
    metadata: {
      safe: true
    },
    sourceContext: 'competitive_profile'
  });
  assert.equal(eventService.listEvents().length, 2);

  eventModel.clear();
  assert.deepEqual(eventService.listEvents(), []);
});
