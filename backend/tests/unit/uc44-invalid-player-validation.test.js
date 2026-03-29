/* Purpose: Cover UC-44 normalization, lifecycle, retry-boundary, and signal/state helpers. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { selectGuidance } from '../../src/validation/uc44/guidance-policy.js';
import { createMessageGroupLifecycle } from '../../src/validation/uc44/message-group-lifecycle.js';
import { normalizePlayerSubmissionText } from '../../src/validation/uc44/normalization.js';
import { evaluateRetryBoundary } from '../../src/validation/uc44/retry-boundary.js';
import { createOperationalSignalsService } from '../../src/services/operationalSignalsService.js';
import { createPlayerSubmissionValidationService } from '../../src/services/playerSubmissionValidationService.js';

test('normalizePlayerSubmissionText trims, collapses whitespace, and lowercases lookup text', () => {
  const normalized = normalizePlayerSubmissionText('  CoNnOr   McDaViD  ');

  assert.equal(normalized.trimmedText, 'CoNnOr   McDaViD');
  assert.equal(normalized.collapsedText, 'CoNnOr McDaViD');
  assert.equal(normalized.lookupText, 'connor mcdavid');
  assert.equal(normalized.normalizationApplied, true);
  assert.equal(normalized.whitespaceAdjusted, true);
  assert.equal(normalized.caseAdjusted, true);
});

test('selectGuidance maps player-not-found and validation-unavailable states', () => {
  const playerNotFound = selectGuidance({
    normalization: normalizePlayerSubmissionText('  Connor  McDvid '),
    reasonCategory: 'player_not_found'
  });
  const autoRetry = selectGuidance({
    manualRetryRequired: false,
    reasonCategory: 'validation_unavailable'
  });
  const manualRetry = selectGuidance({
    manualRetryRequired: true,
    reasonCategory: 'validation_unavailable'
  });

  assert.equal(playerNotFound.nextStepClass, 'correct_input');
  assert.match(playerNotFound.nextStep, /spacing and case/i);
  assert.equal(autoRetry.nextStepClass, 'wait_for_recovery');
  assert.equal(manualRetry.nextStepClass, 'retry_now');
});

test('evaluateRetryBoundary keeps auto retry active through exactly 30000 milliseconds', () => {
  assert.deepEqual(evaluateRetryBoundary({ elapsedMs: 30_000 }), {
    autoRetryActive: true,
    boundaryInclusiveMs: 30_000,
    manualRetryRequired: false,
    manualRetryStartsWhenElapsedMsGt: 30_000,
    retryWindowRemainingMs: 0,
    retryWindowRemainingSeconds: 0
  });
  assert.equal(evaluateRetryBoundary({ elapsedMs: 30_001 }).manualRetryRequired, true);
});

test('message-group lifecycle replaces active groups and prunes expired groups', () => {
  const lifecycle = createMessageGroupLifecycle();

  const first = lifecycle.registerGroup({
    matchId: 'match-1',
    participantId: 'participant-1',
    serverTimestamp: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-1',
    validationStatus: 'rejected'
  });
  const second = lifecycle.registerGroup({
    matchId: 'match-1',
    participantId: 'participant-1',
    serverTimestamp: '2026-03-27T18:00:01.000Z',
    submissionId: 'submission-2',
    validationStatus: 'rejected'
  });

  assert.equal(first.replacedPriorMessageGroup, false);
  assert.equal(second.replacedPriorMessageGroup, true);
  assert.equal(second.replacedPriorMessageGroupId, first.messageGroupId);
  assert.equal(
    lifecycle.getActiveGroup({
      matchId: 'match-1',
      participantId: 'participant-1',
      serverTimestamp: '2026-03-27T18:00:05.500Z'
    }),
    null
  );
});

test('operationalSignalsService records reason, timer, and retry-terminal signals per submission', () => {
  const signals = createOperationalSignalsService();

  signals.recordRejectedReasonCategories({
    errors: [
      {
        reasonCategory: 'player_not_found'
      },
      {
        reasonCategory: 'duplicate_submission'
      }
    ],
    matchId: 'match-1',
    participantId: 'participant-1',
    recordedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-1'
  });
  signals.recordTimerIntegrityUnchanged({
    matchId: 'match-1',
    participantId: 'participant-1',
    recordedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-1'
  });
  signals.recordRetryTerminalOutcome({
    matchId: 'match-1',
    participantId: 'participant-1',
    recordedAt: '2026-03-27T18:00:30.100Z',
    signalValue: 'manual_retry_required',
    submissionId: 'submission-1'
  });

  const recorded = signals.listSubmissionSignals({
    matchId: 'match-1',
    submissionId: 'submission-1'
  });

  assert.deepEqual(
    recorded.map((signal) => signal.signalType),
    ['rejected_reason_category', 'rejected_reason_category', 'timer_integrity_outcome', 'retry_terminal_outcome']
  );
});

test('playerSubmissionValidationService builds rejected, unavailable, retry, reconnect, and cancel responses', () => {
  let nowIso = '2026-03-27T18:00:00.000Z';
  let finalizedSubmission = null;
  const storedSubmission = {
    outcome: 'blocked_ambiguous_identity',
    participantId: 'participant-1',
    response: {
      body: {
        errors: [
          {
            message: 'Player not found.',
            reasonCode: 'player_not_recognized'
          }
        ],
        submissionId: 'submission-1',
        validationStatus: 'rejected'
      }
    }
  };
  const service = createPlayerSubmissionValidationService({
    clock: {
      now() {
        return new Date(nowIso);
      }
    },
    matchRuntimeService: {
      finalizeSubmission(input) {
        finalizedSubmission = input;
        return input;
      },
      getSubmission(_matchId, submissionId) {
        return submissionId === 'submission-1' ? storedSubmission : null;
      }
    },
    turnAvailabilityService: {
      shouldBlock() {
        return true;
      }
    }
  });

  const rejected = service.buildRejectedResponse({
    errors: [
      {
        message: 'Player not found.',
        reasonCategory: 'player_not_found',
        reasonCode: 'player_not_recognized'
      }
    ],
    matchId: 'match-1',
    participantId: 'participant-1',
    serverTimestamp: nowIso,
    submissionId: 'submission-1',
    validationStatus: 'rejected'
  });
  const unavailable = service.buildUnavailableResponse({
    matchId: 'match-1',
    participantId: 'participant-1',
    serverTimestamp: nowIso,
    submissionId: 'submission-2'
  });
  const reconnectContext = service.getReconnectContext({
    matchId: 'match-1',
    participantId: 'participant-1'
  });

  assert.equal(rejected.body.messageGroupId !== undefined, true);
  assert.equal(rejected.body.timerBehavior, 'running_unchanged');
  assert.equal(unavailable.body.retryContext.manualRetryRequired, false);
  assert.equal(reconnectContext, null);

  nowIso = '2026-03-27T18:00:30.001Z';
  const retryStatus = service.getRetryStatus({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-2'
  });

  assert.equal(retryStatus.body.validationStatus, 'ready_for_manual_retry');

  const canceled = service.cancelSubmission({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-1'
  });

  assert.equal(canceled.body.validationStatus, 'canceled');
  assert.equal(finalizedSubmission?.outcome, 'canceled');
});
