/* Purpose: Cover UC-06 helper models, services, and realtime channel branches for full backend coverage. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createJoinFlowLogger,
  createTurnSubmissionLogger
} from '../../src/observability/logger.js';
import {
  TURN_REASON_CODE,
  createRejectedTurnResponse,
  createTurnValidationError,
  createUnavailableTurnResponse
} from '../../src/api/errors/turnSubmissionErrors.js';
import { createChainEntry } from '../../src/models/ChainEntry.js';
import { createDisambiguationCandidate } from '../../src/models/DisambiguationCandidate.js';
import { createTurnSubmission } from '../../src/models/TurnSubmission.js';
import { createValidationResult } from '../../src/models/ValidationResult.js';
import { createTurnChannel } from '../../src/realtime/turnChannel.js';
import { createChainService } from '../../src/services/chainService.js';
import { createTeammateValidationService } from '../../src/services/teammateValidationService.js';
import { createTurnAdvanceService } from '../../src/services/turnAdvanceService.js';
import { createTurnAvailabilityService } from '../../src/services/turnAvailabilityService.js';
import { createTurnDuplicateService } from '../../src/services/turnDuplicateService.js';
import { createTurnInputService } from '../../src/services/turnInputService.js';

test('turn error helpers build stable rejected and unavailable response payloads', () => {
  const error = createTurnValidationError({
    canonicalPlayerId: '8477934',
    message: 'Duplicate player',
    nextStep: 'Pick another player',
    nextStepClass: 'choose_different_player',
    priorChainEntryId: 'chain-entry-1',
    priorOrderIndex: 1,
    reasonCategory: 'duplicate_submission',
    reasonCode: 'duplicate_player_in_chain'
  });
  const blockedNameError = createTurnValidationError({
    blockedPlayerName: 'John Smith',
    message: 'Ambiguous player',
    nextStep: 'Select one player',
    nextStepClass: 'correct_input',
    reasonCategory: 'rule_violation',
    reasonCode: 'ambiguous_player_name'
  });
  const rejected = createRejectedTurnResponse({
    errors: [error],
    status: 422,
    submissionId: 'submission-1'
  });
  const unavailable = createUnavailableTurnResponse({
    retryContext: {
      reasonCode: TURN_REASON_CODE.NHL_VALIDATION_TEMPORARILY_UNAVAILABLE,
      retryMode: 'auto_retry_then_manual',
      stateExpectation: 'match_progress_unchanged'
    },
    submissionId: 'submission-2'
  });

  assert.equal(error.reasonCode, 'duplicate_player_in_chain');
  assert.equal(blockedNameError.blockedPlayerName, 'John Smith');
  assert.equal(rejected.status, 422);
  assert.equal(rejected.body.validationStatus, 'rejected');
  assert.equal(unavailable.status, 503);
  assert.equal(unavailable.body.validationStatus, 'validation_unavailable');
});

test('turn models validate required fields and normalize optional metadata', () => {
  assert.throws(() => createTurnSubmission({}), /matchId must be a non-empty string/u);
  assert.throws(() => createChainEntry({}), /canonicalPlayerId must be a non-empty string/u);
  assert.throws(() => createValidationResult({}), /submissionId must be a non-empty string/u);
  assert.throws(() => createDisambiguationCandidate({}), /candidateId must be a non-empty string/u);
  assert.throws(
    () =>
      createChainEntry({
        canonicalPlayerId: '8477934',
        entryId: 'chain-entry-1',
        matchId: 'match-1',
        orderIndex: -1,
        submittedByParticipantId: 'participant-1',
        timestamp: '2026-03-15T18:00:00.000Z'
      }),
    /orderIndex must be a non-negative integer/u
  );
  assert.throws(
    () =>
      createDisambiguationCandidate({
        candidateId: 'player-1',
        displayName: ''
      }),
    /displayName must be a non-empty string/u
  );
  assert.throws(
    () =>
      createValidationResult({
        stateChanged: 'yes',
        submissionId: 'submission-1',
        turnAdvanced: true,
        validationStatus: 'accepted'
      }),
    /stateChanged and turnAdvanced must be booleans/u
  );
  assert.throws(
    () =>
      createValidationResult({
        stateChanged: true,
        submissionId: 'submission-1',
        turnAdvanced: true,
        validationStatus: ''
      }),
    /validationStatus must be a non-empty string/u
  );

  const submission = createTurnSubmission({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-1',
    submittedPlayerText: ' Leon Draisaitl ',
    turnId: 'turn-1'
  });
  const chainEntry = createChainEntry({
    canonicalPlayerId: '8477934',
    entryId: 'chain-entry-1',
    matchId: 'match-1',
    orderIndex: 1,
    submittedByParticipantId: 'participant-1',
    timestamp: '2026-03-15T18:00:00.000Z'
  });
  const result = createValidationResult({
    stateChanged: true,
    submissionId: 'submission-1',
    turnAdvanced: true,
    validationStatus: 'accepted'
  });
  const candidate = createDisambiguationCandidate({
    candidateId: 'player-1',
    displayName: 'John Smith'
  });

  assert.equal(submission.submittedPlayerText, 'Leon Draisaitl');
  assert.equal(chainEntry.orderIndex, 1);
  assert.equal(result.validationStatus, 'accepted');
  assert.equal(candidate.birthYear, 0);
  assert.equal(candidate.teamDisplayName, 'unknown');
});

test('turn input service validates text format and builds disambiguation payloads', () => {
  const service = createTurnInputService();

  const invalid = service.validateSubmittedPlayerText('!');
  const valid = service.validateSubmittedPlayerText('Connor McDavid');
  const accentedValid = service.validateSubmittedPlayerText('Olli Määttä');
  const emptyDisambiguation = service.createAmbiguousDisambiguationPayload({
    resolvedAt: '2026-03-15T18:00:00.000Z'
  });
  const disambiguation = service.createAmbiguousDisambiguationPayload({
    candidates: [
      {
        birthYear: 1991,
        canonicalPlayerId: 'player-1',
        displayName: 'John Smith',
        position: 'C',
        seasonLabel: '2025-2026',
        teamDisplayName: 'Edmonton Oilers'
      },
      {
        candidateId: 'player-2',
        displayName: 'Jane Doe',
        position: 'L'
      }
    ],
    resolvedAt: '2026-03-15T18:00:00.000Z'
  });

  assert.equal(invalid.isValid, false);
  assert.equal(invalid.error.reasonCode, 'invalid_submitted_player_text');
  assert.equal(valid.isValid, true);
  assert.equal(accentedValid.isValid, true);
  assert.deepEqual(emptyDisambiguation.candidates, []);
  assert.equal(disambiguation.candidates[0].candidateId, 'player-1');
  assert.equal(disambiguation.candidates[1].candidateId, 'player-2');
  assert.equal(service.validateSubmittedPlayerText(123).isValid, false);
  assert.equal(
    service.resolveCandidateFromDisambiguation({
      candidateId: 'player-1',
      disambiguation: undefined
    }),
    null
  );
  assert.equal(
    service.resolveCandidateFromDisambiguation({
      candidateId: 'player-1',
      disambiguation
    }).candidateId,
    'player-1'
  );
  assert.equal(
    service.resolveCandidateFromDisambiguation({
      candidateId: 'missing',
      disambiguation
    }),
    null
  );
});

test('duplicate and teammate wrappers return repository-backed outcomes', () => {
  const duplicateService = createTurnDuplicateService();
  const teammateValidationService = createTeammateValidationService({
    nhlEvidenceLookupService: {
      lookupEvidence({ currentPlayerId, submittedCanonicalPlayerId }) {
        return {
          currentPlayerId,
          qualifyingCandidates: [],
          submittedCanonicalPlayerId
        };
      }
    }
  });

  assert.equal(
    duplicateService.findDuplicate({
      canonicalPlayerId: '8477934',
      chainPlayerIds: ['8478402', '8477934']
    }).priorOrderIndex,
    1
  );
  assert.equal(
    duplicateService.findDuplicate({
      canonicalPlayerId: '8475786',
      chainPlayerIds: ['8478402', '8477934']
    }),
    null
  );
  assert.deepEqual(
    teammateValidationService.findTeammateEvidence({
      currentPlayerId: '8478402',
      submittedCanonicalPlayerId: '8477934'
    }),
    {
      currentPlayerId: '8478402',
      qualifyingCandidates: [],
      submittedCanonicalPlayerId: '8477934'
    }
  );
});

test('availability service tracks blocked state, alert threshold, and recovery logs', () => {
  const events = [];
  const service = createTurnAvailabilityService({
    alertThresholdSeconds: 30,
    logger: {
      record(event) {
        events.push(event);
      }
    }
  });

  service.markUnavailable('match-1', '2026-03-15T18:00:00.000Z');
  service.markUnavailable('match-1', '2026-03-15T18:00:10.000Z');
  service.markUnavailable('match-1', '2026-03-15T18:00:40.000Z');
  assert.equal(service.shouldBlock('match-1'), true);
  assert.equal(events.filter((event) => event.eventType === 'turn_validation_unavailable_alert').length, 1);

  service.clearUnavailable('match-1', '2026-03-15T18:00:45.000Z');
  service.clearUnavailable('match-1', '2026-03-15T18:00:46.000Z');
  assert.equal(service.shouldBlock('match-1'), false);
  assert.equal(service.buildRetryContext().reasonCode, 'nhl_validation_temporarily_unavailable');
});

test('availability service defaults are safe when no logger is provided', () => {
  const service = createTurnAvailabilityService();

  service.markUnavailable('match-default', '2026-03-15T18:00:00.000Z');
  assert.equal(service.shouldBlock('match-default'), true);
  service.clearUnavailable('match-default', '2026-03-15T18:00:10.000Z');
  assert.equal(service.shouldBlock('match-default'), false);
});

test('turn advance service handles connected, skipped, and paused outcomes', () => {
  const service = createTurnAdvanceService();

  assert.deepEqual(
    service.determineAdvance({
      currentParticipantId: 'participant-1',
      participants: []
    }),
    {
      nextParticipantId: null,
      paused: true,
      skippedParticipantIds: []
    }
  );

  assert.deepEqual(
    service.determineAdvance({
      currentParticipantId: 'participant-missing',
      participants: [
        {
          isConnected: true,
          participantId: 'participant-1'
        },
        {
          isConnected: true,
          participantId: 'participant-2'
        }
      ]
    }),
    {
      nextParticipantId: 'participant-2',
      paused: false,
      skippedParticipantIds: []
    }
  );

  assert.deepEqual(
    service.determineAdvance({
      currentParticipantId: 'participant-1',
      participants: [
        {
          isConnected: true,
          participantId: 'participant-1'
        },
        {
          isConnected: false,
          participantId: 'participant-2'
        },
        {
          isConnected: true,
          participantId: 'participant-3'
        }
      ]
    }),
    {
      nextParticipantId: 'participant-3',
      paused: false,
      skippedParticipantIds: ['participant-2']
    }
  );

  assert.deepEqual(
    service.determineAdvance({
      currentParticipantId: 'participant-1',
      participants: [
        {
          isConnected: false,
          participantId: 'participant-1'
        },
        {
          isConnected: false,
          participantId: 'participant-2'
        }
      ]
    }),
    {
      nextParticipantId: null,
      paused: true,
      skippedParticipantIds: ['participant-2', 'participant-1']
    }
  );
});

test('chain service and turn channel create stable entries and realtime event feeds', () => {
  const chainService = createChainService();
  const channel = createTurnChannel();

  const entry = chainService.createEntry({
    acceptedAt: '2026-03-15T18:00:00.000Z',
    canonicalPlayerId: '8477934',
    match: {
      chainPlayerIds: ['8478402'],
      matchId: 'match-1'
    },
    participantId: 'participant-1'
  });

  const observedEvents = [];
  const unsubscribe = channel.subscribe('match-1', (event) => {
    observedEvents.push(event);
  });

  channel.publishValidationResult({
    matchId: 'match-1',
    payload: {
      submissionId: 'submission-1',
      validationStatus: 'accepted'
    }
  });
  channel.publishTurnState({
    matchId: 'match-1',
    payload: {
      currentParticipantId: 'participant-2',
      mostRecentPlayer: '8477934',
      timerRemainingSeconds: 29
    }
  });
  channel.publishTurnAdvance({
    matchId: 'match-1',
    payload: {
      nextParticipantId: 'participant-2',
      paused: false,
      skippedParticipantIds: []
    }
  });
  channel.publishTurnDesync({
    matchId: 'match-1',
    payload: {
      participantId: 'participant-2',
      resyncRequestedAt: '2026-03-15T18:00:01.000Z'
    }
  });
  channel.publishTurnResyncFailed({
    matchId: 'match-1',
    payload: {
      errorMessage: 'snapshot timeout',
      participantId: 'participant-2',
      serverTimestamp: '2026-03-15T18:00:02.000Z'
    }
  });
  channel.publishTurnPause({
    matchId: 'match-1',
    payload: {
      activePlayerId: 'participant-2',
      serverTimestamp: '2026-03-15T18:00:03.000Z',
      statusMessage: 'Waiting for reconnect.',
      turnId: 'turn-2'
    }
  });
  unsubscribe();

  assert.equal(entry.entryId, 'chain-entry-1');
  assert.equal(channel.listPublishedEvents('match-1').length, 6);
  assert.equal(observedEvents.length, 6);
  channel.clear();
  assert.equal(channel.listPublishedEvents('match-1').length, 0);
});

test('turn submission logger records numeric blocked durations and resets cleanly', () => {
  const turnLogger = createTurnSubmissionLogger();
  const joinLogger = createJoinFlowLogger();

  turnLogger.record({
    blockedForMilliseconds: 45,
    eventType: 'turn_validation_unavailable_alert',
    matchId: 'match-1',
    occurredAt: '2026-03-15T18:00:00.000Z'
  });
  turnLogger.record({
    eventType: 'turn_validation_recovered',
    matchId: 'match-1',
    occurredAt: '2026-03-15T18:01:00.000Z'
  });
  joinLogger.record({
    eventType: 'join_complete',
    occurredAt: '2026-03-15T18:02:00.000Z',
    playerIdentity: 'account-1'
  });

  assert.equal(turnLogger.listEvents()[0].blockedForMilliseconds, 45);
  assert.equal(turnLogger.listEvents()[1].blockedForMilliseconds, null);
  turnLogger.reset();
  assert.equal(turnLogger.listEvents().length, 0);
  assert.equal(joinLogger.listEvents().length, 1);
});
