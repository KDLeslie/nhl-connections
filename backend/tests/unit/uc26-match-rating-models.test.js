/* Purpose: Close UC-26 backend model coverage gaps for match rating records. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createMatchRatingPersistenceAttempt
} from '../../src/models/matchRating/matchRatingPersistenceAttemptModel.js';
import {
  createMatchRatingProcessingRequest
} from '../../src/models/matchRating/matchRatingProcessingRequestModel.js';
import {
  createParticipantRatingState
} from '../../src/models/matchRating/participantRatingStateModel.js';
import {
  createPostMatchRatingOutcome
} from '../../src/models/matchRating/postMatchRatingOutcomeModel.js';
import {
  createRatingDeltaComputation
} from '../../src/models/matchRating/ratingDeltaComputationModel.js';
import {
  createRatingReconciliationItem
} from '../../src/models/matchRating/ratingReconciliationItemModel.js';
import {
  createMatchRatingOperationalEventModel
} from '../../src/models/matchRating/matchRatingOperationalEventModel.js';

test('rating delta computation model validates required values and optional withheld status', () => {
  const computed = createRatingDeltaComputation({
    ratingDeltaComputationId: 'comp-1',
    processingRequestId: 'request-1',
    participantAccountId: 'account-1',
    preMatchEloRating: 1500,
    expectedOutcomeProfile: 'standard_expected',
    actualOutcome: 'win',
    appliedPolicyType: 'standard',
    ratingDelta: 12,
    postMatchEloRating: 1512,
    computationStatus: 'calculated',
    computedAt: '2026-03-24T00:00:00.000Z'
  });
  const withheld = createRatingDeltaComputation({
    ratingDeltaComputationId: 'comp-2',
    processingRequestId: 'request-1',
    participantAccountId: 'account-2',
    preMatchEloRating: 1500,
    expectedOutcomeProfile: 'standard_expected',
    actualOutcome: 'loss',
    appliedPolicyType: 'standard',
    computationStatus: 'withheld',
    computedAt: '2026-03-24T00:00:00.000Z'
  });

  assert.equal(computed.ratingDelta, 12);
  assert.equal(withheld.ratingDelta, null);

  assert.throws(() => {
    createRatingDeltaComputation({
      ratingDeltaComputationId: 'comp-3',
      processingRequestId: 'request-1',
      participantAccountId: 'account-1',
      preMatchEloRating: 1500,
      expectedOutcomeProfile: 'standard_expected',
      actualOutcome: 'unknown',
      appliedPolicyType: 'standard',
      ratingDelta: 10,
      postMatchEloRating: 1510,
      computationStatus: 'calculated',
      computedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /actualOutcome must be one of/i);
  assert.throws(() => {
    createRatingDeltaComputation({
      ratingDeltaComputationId: 'comp-4',
      processingRequestId: 'request-1',
      participantAccountId: 'account-1',
      preMatchEloRating: 1500,
      expectedOutcomeProfile: 'standard_expected',
      actualOutcome: 'win',
      appliedPolicyType: 'standard',
      computationStatus: 'calculated',
      computedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /ratingDelta and postMatchEloRating are required/i);
  assert.throws(() => {
    createRatingDeltaComputation({
      ratingDeltaComputationId: 'comp-5',
      processingRequestId: 'request-1',
      participantAccountId: 'account-1',
      preMatchEloRating: 'invalid',
      expectedOutcomeProfile: 'standard_expected',
      actualOutcome: 'win',
      appliedPolicyType: 'standard',
      ratingDelta: 5,
      postMatchEloRating: 1505,
      computationStatus: 'calculated',
      computedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /preMatchEloRating must be a number/i);
  assert.throws(() => {
    createRatingDeltaComputation({
      ratingDeltaComputationId: '',
      processingRequestId: 'request-1',
      participantAccountId: 'account-1',
      preMatchEloRating: 1500,
      expectedOutcomeProfile: 'standard_expected',
      actualOutcome: 'win',
      appliedPolicyType: 'standard',
      ratingDelta: 5,
      postMatchEloRating: 1505,
      computationStatus: 'calculated',
      computedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /ratingDeltaComputationId must be a non-empty string/i);
});

test('processing request and persistence attempt models validate enum and numeric fields', () => {
  const request = createMatchRatingProcessingRequest({
    processingRequestId: 'request-1',
    matchId: 'match-1',
    authoritativeResultId: 'result-1',
    participantCount: 2,
    matchStatusAtStart: 'finalized_valid',
    processingStatus: 'pending_retrieval',
    triggeredAt: '2026-03-24T00:00:00.000Z'
  });
  assert.equal(request.processingStatus, 'pending_retrieval');

  assert.throws(() => {
    createMatchRatingProcessingRequest({
      processingRequestId: 'request-2',
      matchId: 'match-1',
      authoritativeResultId: 'result-1',
      participantCount: 3,
      matchStatusAtStart: 'finalized_valid',
      processingStatus: 'pending_retrieval',
      triggeredAt: '2026-03-24T00:00:00.000Z'
    });
  }, /participantCount must be 2/i);
  assert.throws(() => {
    createMatchRatingProcessingRequest({
      processingRequestId: 'request-3',
      matchId: 'match-1',
      authoritativeResultId: 'result-1',
      participantCount: 2,
      matchStatusAtStart: 'finalized_valid',
      processingStatus: 'invalid',
      triggeredAt: '2026-03-24T00:00:00.000Z'
    });
  }, /processingStatus must be one of/i);
  assert.throws(() => {
    createMatchRatingProcessingRequest({
      processingRequestId: '',
      matchId: 'match-1',
      authoritativeResultId: 'result-1',
      participantCount: 2,
      matchStatusAtStart: 'finalized_valid',
      processingStatus: 'pending_retrieval',
      triggeredAt: '2026-03-24T00:00:00.000Z'
    });
  }, /processingRequestId must be a non-empty string/i);
  assert.throws(() => {
    createMatchRatingProcessingRequest({
      processingRequestId: 'request-4',
      matchId: 'match-1',
      authoritativeResultId: 'result-1',
      participantCount: 2,
      matchStatusAtStart: 'unknown',
      processingStatus: 'pending_retrieval',
      triggeredAt: '2026-03-24T00:00:00.000Z'
    });
  }, /matchStatusAtStart must be one of/i);

  const attempt = createMatchRatingPersistenceAttempt({
    persistenceAttemptId: 'attempt-1',
    ratingDeltaComputationId: 'comp-1',
    attemptNumber: 1,
    attemptStatus: 'persisted',
    attemptedAt: '2026-03-24T00:00:00.000Z'
  });
  assert.equal(attempt.attemptNumber, 1);

  assert.throws(() => {
    createMatchRatingPersistenceAttempt({
      persistenceAttemptId: 'attempt-2',
      ratingDeltaComputationId: 'comp-1',
      attemptNumber: 0,
      attemptStatus: 'persisted',
      attemptedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /attemptNumber must be a positive integer/i);
  assert.throws(() => {
    createMatchRatingPersistenceAttempt({
      persistenceAttemptId: 'attempt-3',
      ratingDeltaComputationId: 'comp-1',
      attemptNumber: 1,
      attemptStatus: 'invalid',
      attemptedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /attemptStatus must be one of/i);
  assert.throws(() => {
    createMatchRatingPersistenceAttempt({
      persistenceAttemptId: '',
      ratingDeltaComputationId: 'comp-1',
      attemptNumber: 1,
      attemptStatus: 'persisted',
      attemptedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /persistenceAttemptId must be a non-empty string/i);
});

test('post match rating outcome model enforces status and pending reason consistency', () => {
  const finalized = createPostMatchRatingOutcome({
    postMatchRatingOutcomeId: 'outcome-1',
    matchId: 'match-1',
    requestingAccountId: 'account-1',
    outcomeStatus: 'finalized',
    pendingReason: 'none',
    ratingDelta: 12,
    updatedEloRating: 1512,
    policyLabel: 'standard',
    messageCode: 'NONE',
    generatedAt: '2026-03-24T00:00:00.000Z'
  });
  const pending = createPostMatchRatingOutcome({
    postMatchRatingOutcomeId: 'outcome-2',
    matchId: 'match-1',
    requestingAccountId: 'account-1',
    outcomeStatus: 'pending',
    pendingReason: 'persistence_retry',
    policyLabel: 'none',
    messageCode: 'RATING_PENDING',
    generatedAt: '2026-03-24T00:00:00.000Z'
  });

  assert.equal(finalized.pendingReason, 'none');
  assert.equal(pending.ratingDelta, null);

  assert.throws(() => {
    createPostMatchRatingOutcome({
      postMatchRatingOutcomeId: 'outcome-3',
      matchId: 'match-1',
      requestingAccountId: 'account-1',
      outcomeStatus: 'finalized',
      pendingReason: 'processing_not_started',
      ratingDelta: 1,
      updatedEloRating: 1501,
      policyLabel: 'standard',
      messageCode: 'NONE',
      generatedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /pendingReason must be none/i);
  assert.throws(() => {
    createPostMatchRatingOutcome({
      postMatchRatingOutcomeId: 'outcome-4',
      matchId: 'match-1',
      requestingAccountId: 'account-1',
      outcomeStatus: 'pending',
      pendingReason: 'persistence_retry',
      ratingDelta: 1,
      updatedEloRating: 1501,
      policyLabel: 'none',
      messageCode: 'RATING_PENDING',
      generatedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /only allowed for finalized outcomes/i);
  assert.throws(() => {
    createPostMatchRatingOutcome({
      postMatchRatingOutcomeId: 'outcome-5',
      matchId: 'match-1',
      requestingAccountId: 'account-1',
      outcomeStatus: 'under_adjudication',
      pendingReason: 'processing_not_started',
      policyLabel: 'none',
      messageCode: 'RATING_UNDER_REVIEW',
      generatedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /pendingReason must be adjudication_hold/i);
  assert.throws(() => {
    createPostMatchRatingOutcome({
      postMatchRatingOutcomeId: 'outcome-6',
      matchId: 'match-1',
      requestingAccountId: 'account-1',
      outcomeStatus: 'pending',
      pendingReason: 'adjudication_hold',
      policyLabel: 'none',
      messageCode: 'RATING_PENDING',
      generatedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /requires under_adjudication/i);
  assert.throws(() => {
    createPostMatchRatingOutcome({
      postMatchRatingOutcomeId: 'outcome-7',
      matchId: 'match-1',
      requestingAccountId: 'account-1',
      visibilityScope: 'public',
      outcomeStatus: 'pending',
      pendingReason: 'processing_not_started',
      policyLabel: 'none',
      messageCode: 'RATING_PENDING',
      generatedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /visibilityScope must be self_only/i);
  assert.throws(() => {
    createPostMatchRatingOutcome({
      postMatchRatingOutcomeId: 'outcome-8',
      matchId: 'match-1',
      requestingAccountId: 'account-1',
      outcomeStatus: 'finalized',
      pendingReason: 'none',
      policyLabel: 'standard',
      messageCode: 'NONE',
      generatedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /ratingDelta and updatedEloRating are required/i);
  assert.throws(() => {
    createPostMatchRatingOutcome({
      postMatchRatingOutcomeId: 'outcome-9',
      matchId: 'match-1',
      requestingAccountId: 'account-1',
      outcomeStatus: 'unknown',
      pendingReason: 'none',
      policyLabel: 'none',
      messageCode: 'NONE',
      generatedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /outcomeStatus must be one of/i);
  assert.throws(() => {
    createPostMatchRatingOutcome({
      postMatchRatingOutcomeId: 'outcome-10',
      matchId: 'match-1',
      requestingAccountId: 'account-1',
      outcomeStatus: 'pending',
      pendingReason: 'processing_not_started',
      policyLabel: 'none',
      messageCode: '',
      generatedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /messageCode must be a non-empty string/i);
});

test('reconciliation and participant state models validate required fields', () => {
  const item = createRatingReconciliationItem({
    reconciliationItemId: 'recon-1',
    processingRequestId: 'request-1',
    participantAccountId: 'account-1',
    reconciliationStatus: 'pending_retry',
    pendingReason: 'storage_failure',
    createdAt: '2026-03-24T00:00:00.000Z'
  });
  assert.equal(item.reconciliationStatus, 'pending_retry');

  assert.throws(() => {
    createRatingReconciliationItem({
      reconciliationItemId: 'recon-2',
      processingRequestId: 'request-1',
      participantAccountId: 'account-1',
      reconciliationStatus: 'invalid',
      pendingReason: 'storage_failure',
      createdAt: '2026-03-24T00:00:00.000Z'
    });
  }, /reconciliationStatus must be one of/i);
  assert.throws(() => {
    createRatingReconciliationItem({
      reconciliationItemId: 'recon-3',
      processingRequestId: 'request-1',
      participantAccountId: 'account-1',
      reconciliationStatus: 'pending_retry',
      pendingReason: 'invalid',
      createdAt: '2026-03-24T00:00:00.000Z'
    });
  }, /pendingReason must be one of/i);
  assert.throws(() => {
    createRatingReconciliationItem({
      reconciliationItemId: '',
      processingRequestId: 'request-1',
      participantAccountId: 'account-1',
      reconciliationStatus: 'pending_retry',
      pendingReason: 'storage_failure',
      createdAt: '2026-03-24T00:00:00.000Z'
    });
  }, /reconciliationItemId must be a non-empty string/i);

  const state = createParticipantRatingState({
    participantRatingStateId: 'state-1',
    processingRequestId: 'request-1',
    participantAccountId: 'account-1',
    participantRole: 'registered_user',
    ratingPolicyType: 'provisional',
    currentEloRating: 1450,
    stateAvailability: 'available',
    evaluatedAt: '2026-03-24T00:00:00.000Z'
  });
  assert.equal(state.ratingPolicyType, 'provisional');

  assert.throws(() => {
    createParticipantRatingState({
      participantRatingStateId: 'state-2',
      processingRequestId: 'request-1',
      participantAccountId: 'account-1',
      participantRole: 'guest_user',
      ratingPolicyType: 'standard',
      currentEloRating: 1400,
      stateAvailability: 'available',
      evaluatedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /participantRole must be registered_user/i);
  assert.throws(() => {
    createParticipantRatingState({
      participantRatingStateId: 'state-3',
      processingRequestId: 'request-1',
      participantAccountId: 'account-1',
      participantRole: 'registered_user',
      ratingPolicyType: 'standard',
      stateAvailability: 'available',
      evaluatedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /currentEloRating is required/i);
  assert.throws(() => {
    createParticipantRatingState({
      participantRatingStateId: 'state-4',
      processingRequestId: 'request-1',
      participantAccountId: 'account-1',
      participantRole: 'registered_user',
      ratingPolicyType: 'invalid',
      stateAvailability: 'available',
      currentEloRating: 1400,
      evaluatedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /ratingPolicyType must be one of/i);
  assert.throws(() => {
    createParticipantRatingState({
      participantRatingStateId: '',
      processingRequestId: 'request-1',
      participantAccountId: 'account-1',
      participantRole: 'registered_user',
      ratingPolicyType: 'standard',
      stateAvailability: 'available',
      currentEloRating: 1400,
      evaluatedAt: '2026-03-24T00:00:00.000Z'
    });
  }, /participantRatingStateId must be a non-empty string/i);
});

test('operational event model defaults ids and supports clearing', () => {
  const model = createMatchRatingOperationalEventModel();
  const created = model.create({
    correlationProcessingRequestId: 'request-1',
    eventType: 'adjudication_hold_started',
    matchId: 'match-1',
    occurredAt: '2026-03-24T00:00:00.000Z'
  });
  assert.equal(created.participantAccountId, null);
  assert.equal(typeof created.eventId, 'string');
  assert.equal(model.list().length, 1);
  model.clear();
  assert.deepEqual(model.list(), []);
});
