/* Purpose: Cover UC-07 turn-guess models, timer/rate-limit services, and realtime event publishing branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createTurnAttempt } from '../../src/models/turnAttempt.js';
import { createRateLimitState } from '../../src/models/rateLimitState.js';
import { createValidationFeedback } from '../../src/models/validationFeedback.js';
import { createTimerState } from '../../src/models/timerState.js';
import { createRateLimitService } from '../../src/services/rateLimitService.js';
import { createTurnTimerService } from '../../src/services/turnTimerService.js';
import { createValidationFeedbackService } from '../../src/services/validationFeedbackService.js';
import { createTurnChannel } from '../../src/realtime/turnChannel.js';
import {
  TURN_EVENT_TYPE,
  createAcceptedTurnEvent,
  createRateLimitedTurnEvent,
  createRejectedTurnEvent,
  createTimerTickTurnEvent,
  createValidationPendingTurnEvent
} from '../../src/events/turnEvents.js';
import { createTurnEventsPublisher } from '../../src/events/turnEventsPublisher.js';
import { createTurnGuessService } from '../../src/services/turnGuessService.js';

function createFixedClock(initialIso) {
  let timestamp = Date.parse(initialIso);
  return {
    advanceByMilliseconds(milliseconds) {
      timestamp += milliseconds;
    },
    now() {
      return new Date(timestamp);
    }
  };
}

test('UC-07 models validate required fields and normalize optional values', () => {
  assert.throws(() => createTurnAttempt({}), /attemptId must be a non-empty string/u);
  assert.throws(
    () =>
      createTurnAttempt({
        attemptId: 'attempt-1',
        inputText: 'name',
        matchId: 'match-1',
        playerId: 'participant-1',
        serverTimestamp: '2026-03-20T18:00:00.000Z',
        status: 'bad_status',
        submittedAt: '2026-03-20T18:00:00.000Z',
        turnId: 'turn-1'
      }),
    /status must be one of pending, accepted, rejected, or rate_limited/u
  );
  assert.throws(() => createRateLimitState({}), /playerId must be a non-empty string/u);
  assert.throws(
    () =>
      createRateLimitState({
        cooldownUntil: null,
        playerId: 'participant-1',
        submissionCount: -1,
        turnId: 'turn-1',
        windowStartAt: '2026-03-20T18:00:00.000Z'
      }),
    /submissionCount must be a non-negative integer/u
  );
  assert.throws(
    () =>
      createRateLimitState({
        cooldownUntil: 123,
        playerId: 'participant-1',
        submissionCount: 1,
        turnId: 'turn-1',
        windowStartAt: '2026-03-20T18:00:00.000Z'
      }),
    /cooldownUntil must be a string timestamp or null/u
  );
  assert.throws(() => createValidationFeedback({}), /attemptId must be a non-empty string/u);
  assert.throws(
    () =>
      createValidationFeedback({
        attemptId: 'attempt-1',
        createdAt: '2026-03-20T18:00:00.000Z',
        displayMode: 'banner',
        feedbackId: 'feedback-1',
        message: 'Message',
        type: 'rejected'
      }),
    /displayMode must be either full_screen or compact/u
  );
  assert.throws(
    () =>
      createValidationFeedback({
        attemptId: 'attempt-1',
        createdAt: '2026-03-20T18:00:00.000Z',
        displayMode: 'compact',
        feedbackId: 'feedback-1',
        message: 'Message',
        type: 'invalid'
      }),
    /type must be validating, rejected, rate_limited, or warning/u
  );
  assert.throws(() => createTimerState({}), /expiresAt must be a non-empty string/u);
  assert.throws(
    () =>
      createTimerState({
        expiresAt: '2026-03-20T18:00:30.000Z',
        matchId: 'match-1',
        remainingMs: -1,
        serverTimestamp: '2026-03-20T18:00:15.000Z',
        startedAt: '2026-03-20T18:00:00.000Z',
        turnId: 'turn-1'
      }),
    /remainingMs must be a non-negative integer/u
  );

  const attempt = createTurnAttempt({
    attemptId: 'attempt-1',
    inputText: ' Wayne Gretzky ',
    matchId: 'match-1',
    playerId: 'participant-1',
    rejectReason: ' Duplicate ',
    serverTimestamp: '2026-03-20T18:00:00.000Z',
    status: 'rejected',
    submittedAt: '2026-03-20T18:00:00.000Z',
    turnId: 'turn-1',
    warningType: ' repeat_invalid_guess '
  });
  const rateLimitState = createRateLimitState({
    cooldownUntil: null,
    playerId: 'participant-1',
    submissionCount: 3,
    turnId: 'turn-1',
    windowStartAt: '2026-03-20T18:00:00.000Z'
  });
  const feedback = createValidationFeedback({
    attemptId: 'attempt-1',
    createdAt: '2026-03-20T18:00:01.000Z',
    displayMode: 'full_screen',
    feedbackId: 'attempt-1:rejected',
    message: 'Invalid teammate.',
    type: 'rejected'
  });
  const timerState = createTimerState({
    expiresAt: '2026-03-20T18:00:30.000Z',
    matchId: 'match-1',
    remainingMs: 15000,
    serverTimestamp: '2026-03-20T18:00:15.000Z',
    startedAt: '2026-03-20T18:00:00.000Z',
    turnId: 'turn-1'
  });

  assert.equal(attempt.inputText, 'Wayne Gretzky');
  assert.equal(attempt.warningType, 'repeat_invalid_guess');
  assert.equal(rateLimitState.submissionCount, 3);
  assert.equal(feedback.displayMode, 'full_screen');
  assert.equal(timerState.remainingMs, 15000);
});

test('rate-limit service enforces window threshold and cooldown reset behavior', () => {
  const service = createRateLimitService({
    cooldownMilliseconds: 2000,
    maxSubmissionsPerWindow: 2,
    windowMilliseconds: 1000
  });

  const first = service.evaluateSubmission({
    matchId: 'match-1',
    playerId: 'participant-1',
    serverTimestamp: '2026-03-20T18:00:00.000Z',
    turnId: 'turn-1'
  });
  const second = service.evaluateSubmission({
    matchId: 'match-1',
    playerId: 'participant-1',
    serverTimestamp: '2026-03-20T18:00:00.500Z',
    turnId: 'turn-1'
  });
  const third = service.evaluateSubmission({
    matchId: 'match-1',
    playerId: 'participant-1',
    serverTimestamp: '2026-03-20T18:00:00.600Z',
    turnId: 'turn-1'
  });
  const blockedDuringCooldown = service.evaluateSubmission({
    matchId: 'match-1',
    playerId: 'participant-1',
    serverTimestamp: '2026-03-20T18:00:01.000Z',
    turnId: 'turn-1'
  });
  const afterCooldown = service.evaluateSubmission({
    matchId: 'match-1',
    playerId: 'participant-1',
    serverTimestamp: '2026-03-20T18:00:03.000Z',
    turnId: 'turn-1'
  });

  assert.equal(first.allowed, true);
  assert.equal(second.allowed, true);
  assert.equal(third.allowed, false);
  assert.equal(blockedDuringCooldown.allowed, false);
  assert.equal(afterCooldown.allowed, true);
  assert.equal(service.getState({
    matchId: 'match-1',
    playerId: 'participant-1',
    turnId: 'turn-1'
  }).submissionCount, 1);
  service.resetScope({
    matchId: 'match-1',
    playerId: 'participant-1',
    turnId: 'turn-1'
  });
  assert.equal(service.getState({
    matchId: 'match-1',
    playerId: 'participant-1',
    turnId: 'turn-1'
  }), null);
});

test('turn timer service creates timers, supports overrides, and compares expiry ordering', () => {
  const clock = createFixedClock('2026-03-20T18:00:00.000Z');
  const service = createTurnTimerService({
    clock,
    defaultTurnDurationMilliseconds: 30000
  });

  const first = service.ensureTurnTimer({
    matchId: 'match-1',
    turnId: 'turn-1'
  });
  clock.advanceByMilliseconds(1000);
  const second = service.ensureTurnTimer({
    matchId: 'match-1',
    turnId: 'turn-1'
  });
  const overridden = service.setTurnTimer({
    durationMilliseconds: 1000,
    matchId: 'match-1',
    startedAt: '2026-03-20T18:00:10.000Z',
    turnId: 'turn-2'
  });
  const withDefaultStart = service.setTurnTimer({
    durationMilliseconds: 2000,
    matchId: 'match-2',
    turnId: 'turn-1'
  });

  assert.equal(first.remainingMs, 30000);
  assert.equal(second.remainingMs, 29000);
  assert.equal(service.listTimers().length, 3);
  assert.equal(service.getTurnTimer({
    matchId: 'missing',
    turnId: 'turn-1'
  }), null);
  assert.equal(typeof withDefaultStart.startedAt, 'string');
  assert.equal(
    service.isSubmissionBeforeExpiry({
      expiresAt: overridden.expiresAt,
      serverTimestamp: '2026-03-20T18:00:10.500Z'
    }),
    true
  );
  assert.equal(
    service.isSubmissionBeforeExpiry({
      expiresAt: overridden.expiresAt,
      serverTimestamp: overridden.expiresAt
    }),
    false
  );
});

test('validation feedback service maps full-screen, compact, and validating payloads', () => {
  const service = createValidationFeedbackService();

  const rejection = service.formatRejectionFeedback({
    attemptId: 'attempt-1',
    createdAt: '2026-03-20T18:00:00.000Z',
    message: 'Invalid teammate.',
    repeatedGuess: false
  });
  const warning = service.formatRejectionFeedback({
    attemptId: 'attempt-1',
    createdAt: '2026-03-20T18:00:00.500Z',
    message: 'Invalid teammate.',
    repeatedGuess: true
  });
  const rateLimited = service.formatRateLimitFeedback({
    attemptId: 'attempt-2',
    createdAt: '2026-03-20T18:00:01.000Z',
    message: 'Slow down.'
  });
  const validating = service.formatValidatingFeedback({
    attemptId: 'attempt-3',
    createdAt: '2026-03-20T18:00:02.000Z'
  });

  assert.equal(rejection.displayMode, 'full_screen');
  assert.equal(warning.type, 'warning');
  assert.equal(rateLimited.type, 'rate_limited');
  assert.equal(validating.message, 'Validating...');
});

test('turn event builders and publisher preserve event types and payload contracts', () => {
  const accepted = createAcceptedTurnEvent({
    attemptId: 'attempt-1',
    matchId: 'match-1',
    nextPlayerId: 'participant-2',
    serverTimestamp: '2026-03-20T18:00:00.000Z',
    turnId: 'turn-1'
  });
  const rejected = createRejectedTurnEvent({
    attemptId: 'attempt-2',
    displayMode: 'compact',
    matchId: 'match-1',
    reason: 'Invalid teammate.',
    serverTimestamp: '2026-03-20T18:00:01.000Z',
    turnId: 'turn-1'
  });
  const rateLimited = createRateLimitedTurnEvent({
    cooldownUntil: '2026-03-20T18:00:02.000Z',
    matchId: 'match-1',
    message: 'Slow down.',
    playerId: 'participant-1',
    serverTimestamp: '2026-03-20T18:00:01.000Z',
    turnId: 'turn-1'
  });
  const pending = createValidationPendingTurnEvent({
    attemptId: 'attempt-3',
    matchId: 'match-1',
    serverTimestamp: '2026-03-20T18:00:01.500Z',
    turnId: 'turn-1'
  });
  const tick = createTimerTickTurnEvent({
    matchId: 'match-1',
    remainingMs: 1234,
    serverTimestamp: '2026-03-20T18:00:01.500Z',
    turnId: 'turn-1'
  });

  assert.equal(accepted.eventType, TURN_EVENT_TYPE.GUESS_ACCEPTED);
  assert.equal(rejected.eventType, TURN_EVENT_TYPE.GUESS_REJECTED);
  assert.equal(rateLimited.eventType, TURN_EVENT_TYPE.RATE_LIMITED);
  assert.equal(pending.eventType, TURN_EVENT_TYPE.VALIDATION_PENDING);
  assert.equal(tick.eventType, TURN_EVENT_TYPE.TIMER_TICK);

  const turnChannel = createTurnChannel();
  const publisher = createTurnEventsPublisher({
    turnChannel
  });

  publisher.publishAccepted(accepted.payload);
  publisher.publishRejected(rejected.payload);
  publisher.publishRateLimited(rateLimited.payload);
  publisher.publishValidationPending(pending.payload);
  publisher.publishTimerTick(tick.payload);

  assert.deepEqual(
    turnChannel.listPublishedEvents('match-1').map((event) => event.eventType),
    [
      TURN_EVENT_TYPE.GUESS_ACCEPTED,
      TURN_EVENT_TYPE.GUESS_REJECTED,
      TURN_EVENT_TYPE.RATE_LIMITED,
      TURN_EVENT_TYPE.VALIDATION_PENDING,
      TURN_EVENT_TYPE.TIMER_TICK
    ]
  );
});

test('turn guess service handles accepted, repeated invalid, rate-limited, and expired branches', async () => {
  const clock = createFixedClock('2026-03-20T18:00:00.000Z');
  const events = [];
  const turnChannel = createTurnChannel();
  turnChannel.subscribe('match-1', (event) => {
    events.push(event);
  });
  const service = createTurnGuessService({
    clock,
    connectionValidationService: {
      submitConnection({ submittedPlayerText }) {
        if (submittedPlayerText === 'Leon Draisaitl') {
          return {
            body: {
              nextParticipantId: 'participant-2',
              validationStatus: 'accepted'
            },
            status: 202
          };
        }

        return {
          body: {
            errors: [
              {
                message: 'Invalid teammate.'
              }
            ],
            validationStatus: 'rejected'
          },
          status: 422
        };
      }
    },
    observabilityLogger: {
      record(event) {
        events.push({
          eventType: `log:${event.eventType}`,
          payload: event
        });
      }
    },
    rateLimitService: createRateLimitService({
      cooldownMilliseconds: 2000,
      maxSubmissionsPerWindow: 5,
      windowMilliseconds: 3000
    }),
    turnEventsPublisher: createTurnEventsPublisher({
      turnChannel
    }),
    turnTimerService: createTurnTimerService({
      clock,
      defaultTurnDurationMilliseconds: 5000
    }),
    validationFeedbackService: createValidationFeedbackService(),
    validatingIndicatorMilliseconds: 10,
    validationDelayMillisecondsResolver({ inputText }) {
      return inputText === 'Delayed Guess' ? 20 : 0;
    }
  });

  const accepted = await service.submitGuess({
    inputText: 'Leon Draisaitl',
    matchId: 'match-1',
    playerId: 'participant-1',
    turnId: 'turn-1'
  });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.body.status, 'accepted');

  const rejectedFirst = await service.submitGuess({
    inputText: 'Invalid Name',
    matchId: 'match-1',
    playerId: 'participant-1',
    turnId: 'turn-1'
  });
  const rejectedSecond = await service.submitGuess({
    inputText: 'Invalid Name',
    matchId: 'match-1',
    playerId: 'participant-1',
    turnId: 'turn-1'
  });
  assert.equal(rejectedFirst.body.warningType, null);
  assert.equal(rejectedSecond.body.warningType, 'repeat_invalid_guess');

  await service.submitGuess({
    inputText: 'Delayed Guess',
    matchId: 'match-1',
    playerId: 'participant-1',
    turnId: 'turn-1'
  });
  assert.equal(
    events.some((event) => event.eventType === TURN_EVENT_TYPE.VALIDATION_PENDING),
    true
  );

  const sixth = await service.submitGuess({
    inputText: 'Guess A',
    matchId: 'match-1',
    playerId: 'participant-2',
    turnId: 'turn-1'
  });
  const seventh = await service.submitGuess({
    inputText: 'Guess B',
    matchId: 'match-1',
    playerId: 'participant-2',
    turnId: 'turn-1'
  });
  const eighth = await service.submitGuess({
    inputText: 'Guess C',
    matchId: 'match-1',
    playerId: 'participant-2',
    turnId: 'turn-1'
  });
  const ninth = await service.submitGuess({
    inputText: 'Guess D',
    matchId: 'match-1',
    playerId: 'participant-2',
    turnId: 'turn-1'
  });
  const tenth = await service.submitGuess({
    inputText: 'Guess E',
    matchId: 'match-1',
    playerId: 'participant-2',
    turnId: 'turn-1'
  });
  const rateLimited = await service.submitGuess({
    inputText: 'Guess F',
    matchId: 'match-1',
    playerId: 'participant-2',
    turnId: 'turn-1'
  });

  assert.equal(sixth.status, 200);
  assert.equal(seventh.status, 200);
  assert.equal(eighth.status, 200);
  assert.equal(ninth.status, 200);
  assert.equal(tenth.status, 200);
  assert.equal(rateLimited.status, 429);
  assert.equal(typeof rateLimited.body.cooldownUntil, 'string');

  clock.advanceByMilliseconds(6000);
  const expired = await service.submitGuess({
    inputText: 'Expired Guess',
    matchId: 'match-1',
    playerId: 'participant-1',
    turnId: 'turn-1'
  });
  assert.equal(expired.status, 200);
  assert.equal(expired.body.status, 'rejected');
  assert.equal(
    events.some((event) => event.eventType === `log:turn_guess_rate_limit_activated`),
    true
  );
});

test('turn guess service supports message and default rejection fallbacks when validation payloads are sparse', async () => {
  const clock = createFixedClock('2026-03-20T18:00:00.000Z');
  const service = createTurnGuessService({
    clock,
    connectionValidationService: {
      submitConnection() {
        return {
          body: {
            message: 'Message fallback from server.'
          },
          status: 409
        };
      }
    },
    rateLimitService: createRateLimitService(),
    turnEventsPublisher: createTurnEventsPublisher({
      turnChannel: createTurnChannel()
    }),
    turnTimerService: createTurnTimerService({
      clock
    }),
    validationFeedbackService: createValidationFeedbackService(),
    validationDelayMillisecondsResolver() {
      return Number.NaN;
    },
    validatingIndicatorMilliseconds: 0
  });

  const messageFallback = await service.submitGuess({
    inputText: 'Invalid One',
    matchId: 'match-1',
    playerId: 'participant-1',
    turnId: 'turn-1'
  });
  assert.equal(messageFallback.body.reason, 'Message fallback from server.');

  const defaultFallbackService = createTurnGuessService({
    clock,
    connectionValidationService: {
      submitConnection() {
        return {
          body: {
            errors: [{}]
          },
          status: 409
        };
      }
    },
    rateLimitService: createRateLimitService(),
    turnEventsPublisher: createTurnEventsPublisher({
      turnChannel: createTurnChannel()
    }),
    turnTimerService: createTurnTimerService({
      clock
    }),
    validationFeedbackService: createValidationFeedbackService(),
    validatingIndicatorMilliseconds: 0
  });
  const defaultFallback = await defaultFallbackService.submitGuess({
    inputText: 'Invalid Two',
    matchId: 'match-2',
    playerId: 'participant-1',
    turnId: 'turn-1'
  });

  assert.equal(defaultFallback.body.reason, 'Submission rejected.');
});

test('turn guess service publishes accepted events with null next player when validation omits next participant', async () => {
  const clock = createFixedClock('2026-03-20T18:00:00.000Z');
  const turnChannel = createTurnChannel();
  const service = createTurnGuessService({
    clock,
    connectionValidationService: {
      submitConnection() {
        return {
          body: {
            validationStatus: 'accepted'
          },
          status: 202
        };
      }
    },
    rateLimitService: createRateLimitService(),
    turnEventsPublisher: createTurnEventsPublisher({
      turnChannel
    }),
    turnTimerService: createTurnTimerService({
      clock
    }),
    validationFeedbackService: createValidationFeedbackService(),
    validatingIndicatorMilliseconds: 0
  });

  const accepted = await service.submitGuess({
    inputText: 'Sidney Crosby',
    matchId: 'match-accepted-null-next',
    playerId: 'participant-1',
    turnId: 'turn-1'
  });
  const acceptedEvent = turnChannel
    .listPublishedEvents('match-accepted-null-next')
    .find((event) => event.eventType === TURN_EVENT_TYPE.GUESS_ACCEPTED);

  assert.equal(accepted.status, 200);
  assert.equal(accepted.body.status, 'accepted');
  assert.equal(acceptedEvent?.payload?.nextPlayerId, null);
});

test('turn guess service calls the default observability logger during rate-limit activation', async () => {
  const clock = createFixedClock('2026-03-20T18:00:00.000Z');
  const service = createTurnGuessService({
    clock,
    connectionValidationService: {
      submitConnection() {
        return {
          body: {
            errors: [
              {
                message: 'Invalid teammate.'
              }
            ],
            validationStatus: 'rejected'
          },
          status: 422
        };
      }
    },
    rateLimitService: createRateLimitService({
      cooldownMilliseconds: 2000,
      maxSubmissionsPerWindow: 1,
      windowMilliseconds: 3000
    }),
    turnEventsPublisher: createTurnEventsPublisher({
      turnChannel: createTurnChannel()
    }),
    turnTimerService: createTurnTimerService({
      clock
    }),
    validationFeedbackService: createValidationFeedbackService(),
    validatingIndicatorMilliseconds: 0
  });

  const first = await service.submitGuess({
    inputText: 'First guess',
    matchId: 'match-default-logger',
    playerId: 'participant-1',
    turnId: 'turn-1'
  });
  const second = await service.submitGuess({
    inputText: 'Second guess',
    matchId: 'match-default-logger',
    playerId: 'participant-1',
    turnId: 'turn-1'
  });

  assert.equal(first.status, 200);
  assert.equal(second.status, 429);
});

test('turn guess service uses the default timeout realtime publisher for resolved non-duplicate expiries', async () => {
  const clock = createFixedClock('2026-03-20T18:00:00.000Z');
  const turnChannel = createTurnChannel();
  const service = createTurnGuessService({
    clock,
    connectionValidationService: {
      submitConnection() {
        throw new Error('submitConnection should not execute when timer is expired');
      }
    },
    rateLimitService: createRateLimitService(),
    timeoutResolutionService: {
      resolveTimeout() {
        return {
          timeoutResult: {
            matchId: 'match-timeout-default-realtime',
            outcome: 'eliminated',
            participantId: 'participant-1',
            reason: 'timeout',
            resolvedAt: '2026-03-20T18:00:00.000Z',
            winnerParticipantId: null
          },
          wasDuplicate: false
        };
      }
    },
    turnEventsPublisher: createTurnEventsPublisher({
      turnChannel
    }),
    turnTimerService: {
      ensureTurnTimer() {
        return {
          expiresAt: '2026-03-20T17:59:59.000Z',
          remainingMs: 0
        };
      },
      isSubmissionBeforeExpiry() {
        return false;
      }
    },
    validationFeedbackService: createValidationFeedbackService(),
    validatingIndicatorMilliseconds: 0
  });

  const response = await service.submitGuess({
    inputText: 'Expired Guess',
    matchId: 'match-timeout-default-realtime',
    playerId: 'participant-1',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 200);
  assert.equal(response.body.status, 'rejected');
  assert.equal(response.body.timeoutResult?.outcome, 'eliminated');
});

test('turn guess service rejects non-string guesses after normalization path executes', async () => {
  const clock = createFixedClock('2026-03-20T18:00:00.000Z');
  const service = createTurnGuessService({
    clock,
    connectionValidationService: {
      submitConnection() {
        return {
          body: {
            errors: [
              {
                message: 'Invalid teammate.'
              }
            ],
            validationStatus: 'rejected'
          },
          status: 422
        };
      }
    },
    rateLimitService: createRateLimitService(),
    turnEventsPublisher: createTurnEventsPublisher({
      turnChannel: createTurnChannel()
    }),
    turnTimerService: createTurnTimerService({
      clock
    }),
    validationFeedbackService: createValidationFeedbackService(),
    validatingIndicatorMilliseconds: 0
  });

  await assert.rejects(
    () =>
      service.submitGuess({
        inputText: null,
        matchId: 'match-non-string-guess',
        playerId: 'participant-1',
        turnId: 'turn-1'
      }),
    /inputText must be a non-empty string\./u
  );
});
