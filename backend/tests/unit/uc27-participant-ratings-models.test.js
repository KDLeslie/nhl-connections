/* Purpose: Close UC-027 backend model coverage gaps for request, view, policy, attempt, panel-state, and operational-event helpers. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createMatchParticipantRatingOperationalEventModel
} from '../../src/models/matchParticipantRatings/matchParticipantRatingOperationalEventModel.js';
import {
  createMatchParticipantRatingPanelState
} from '../../src/models/matchParticipantRatings/matchParticipantRatingPanelStateModel.js';
import {
  createMatchParticipantRatingRetrievalAttempt
} from '../../src/models/matchParticipantRatings/matchParticipantRatingRetrievalAttemptModel.js';
import {
  createMatchParticipantRatingView,
  toMatchParticipantRatingLabelKey
} from '../../src/models/matchParticipantRatings/matchParticipantRatingViewModel.js';
import {
  createMatchParticipantRatingViewRequest
} from '../../src/models/matchParticipantRatings/matchParticipantRatingViewRequestModel.js';
import {
  createMatchRatingVisibilityPolicyEvaluation
} from '../../src/models/matchParticipantRatings/matchRatingVisibilityPolicyEvaluationModel.js';

test('participant-rating request model trims values and validates required enum and string fields', () => {
  const request = createMatchParticipantRatingViewRequest({
    matchId: ' match-1 ',
    matchMode: 'ranked',
    matchPhase: 'pre_match',
    privacyRestricted: 0,
    requestId: 'request-1',
    requestingParticipantId: ' participant-1 ',
    requestingRole: 'registered_user',
    requestOutcome: 'success',
    requestSource: 'roster_open',
    requestedAt: '2026-03-24T00:00:00.000Z'
  });

  assert.deepEqual(request, {
    matchId: 'match-1',
    matchMode: 'ranked',
    matchPhase: 'pre_match',
    privacyRestricted: false,
    requestId: 'request-1',
    requestingParticipantId: 'participant-1',
    requestingRole: 'registered_user',
    requestOutcome: 'success',
    requestSource: 'roster_open',
    requestedAt: '2026-03-24T00:00:00.000Z'
  });

  assert.throws(
    () =>
      createMatchParticipantRatingViewRequest({
        matchId: '',
        matchMode: 'ranked',
        matchPhase: 'pre_match',
        privacyRestricted: false,
        requestingParticipantId: 'participant-1',
        requestingRole: 'registered_user',
        requestOutcome: 'success',
        requestSource: 'roster_open',
        requestedAt: '2026-03-24T00:00:00.000Z'
      }),
    /matchId must be a non-empty string/i
  );
  assert.throws(
    () =>
      createMatchParticipantRatingViewRequest({
        matchId: 'match-1',
        matchMode: 'casual',
        matchPhase: 'pre_match',
        privacyRestricted: false,
        requestingParticipantId: 'participant-1',
        requestingRole: 'registered_user',
        requestOutcome: 'success',
        requestSource: 'roster_open',
        requestedAt: '2026-03-24T00:00:00.000Z'
      }),
    /matchMode must be one of ranked, non_ranked/i
  );
});

test('participant-rating view model maps label keys and rejects inconsistent exact-rating inputs', () => {
  assert.equal(toMatchParticipantRatingLabelKey('rating_hidden'), 'RATING_HIDDEN');

  const exactView = createMatchParticipantRatingView({
    displayName: ' Opponent ',
    exactEloRating: 1632,
    generatedAt: '2026-03-24T00:00:00.000Z',
    participantId: ' participant-2 ',
    policyReason: 'ranked_exact_display',
    ratingState: 'exact_rating',
    requestId: ' request-1 ',
    viewId: 'view-1'
  });

  assert.deepEqual(exactView, {
    displayName: 'Opponent',
    exactEloRating: 1632,
    generatedAt: '2026-03-24T00:00:00.000Z',
    isCurrentRosterMember: true,
    participantId: 'participant-2',
    policyReason: 'ranked_exact_display',
    ratingState: 'exact_rating',
    requestId: 'request-1',
    stateLabelKey: 'EXACT_RATING',
    viewId: 'view-1'
  });

  assert.throws(() => toMatchParticipantRatingLabelKey('unknown'), /ratingState must be one of/i);
  assert.throws(
    () =>
      createMatchParticipantRatingView({
        displayName: '',
        generatedAt: '2026-03-24T00:00:00.000Z',
        participantId: 'participant-2',
        policyReason: 'no_established_rating',
        ratingState: 'provisional_unrated',
        requestId: 'request-1'
      }),
    /displayName must be a non-empty string/i
  );
  assert.throws(
    () =>
      createMatchParticipantRatingView({
        displayName: 'Opponent',
        generatedAt: '2026-03-24T00:00:00.000Z',
        participantId: 'participant-2',
        policyReason: 'ranked_exact_display',
        ratingState: 'exact_rating',
        requestId: 'request-1'
      }),
    /exactEloRating is required/i
  );
  assert.throws(
    () =>
      createMatchParticipantRatingView({
        displayName: 'Opponent',
        exactEloRating: 1200,
        generatedAt: '2026-03-24T00:00:00.000Z',
        participantId: 'participant-2',
        policyReason: 'privacy_restriction',
        ratingState: 'rating_hidden',
        requestId: 'request-1'
      }),
    /exactEloRating is only allowed/i
  );
});

test('visibility-policy evaluation model allows ranked exact visibility and rejects invalid combinations', () => {
  const evaluation = createMatchRatingVisibilityPolicyEvaluation({
    allowedDisplay: 'rating_hidden',
    evaluatedAt: '2026-03-24T00:00:00.000Z',
    matchMode: 'non_ranked',
    policyEvaluationId: 'policy-1',
    privacyRestricted: false,
    requestId: ' request-1 '
  });

  assert.deepEqual(evaluation, {
    allowedDisplay: 'rating_hidden',
    evaluatedAt: '2026-03-24T00:00:00.000Z',
    matchMode: 'non_ranked',
    policyEvaluationId: 'policy-1',
    privacyRestricted: false,
    requestId: 'request-1'
  });

  assert.throws(
    () =>
      createMatchRatingVisibilityPolicyEvaluation({
        allowedDisplay: 'masked',
        evaluatedAt: '2026-03-24T00:00:00.000Z',
        matchMode: 'ranked',
        privacyRestricted: false,
        requestId: 'request-1'
      }),
    /allowedDisplay must be one of exact_rating, rating_hidden/i
  );
  assert.throws(
    () =>
      createMatchRatingVisibilityPolicyEvaluation({
        allowedDisplay: 'exact_rating',
        evaluatedAt: '',
        matchMode: 'ranked',
        privacyRestricted: false,
        requestId: 'request-1'
      }),
    /evaluatedAt must be a non-empty string/i
  );
  assert.throws(
    () =>
      createMatchRatingVisibilityPolicyEvaluation({
        allowedDisplay: 'exact_rating',
        evaluatedAt: '2026-03-24T00:00:00.000Z',
        matchMode: 'non_ranked',
        privacyRestricted: false,
        requestId: 'request-1'
      }),
    /exact_rating visibility is allowed only/i
  );
  assert.throws(
    () =>
      createMatchRatingVisibilityPolicyEvaluation({
        allowedDisplay: 'rating_hidden',
        evaluatedAt: '2026-03-24T00:00:00.000Z',
        matchMode: 'ranked',
        privacyRestricted: false,
        requestId: 'request-1'
      }),
    /rating_hidden visibility requires non-ranked mode or a privacy restriction/i
  );
});

test('retrieval-attempt and panel-state models apply defaults and validate bad inputs', () => {
  const attempt = createMatchParticipantRatingRetrievalAttempt({
    attemptId: 'attempt-1',
    attemptStatus: 'partially_succeeded',
    attemptType: 'manual_retry',
    nextRetryDueAt: null,
    requestId: ' request-1 ',
    resolvedAt: null,
    retrySequenceNumber: 2,
    retryable: true,
    startedAt: '2026-03-24T00:00:00.000Z'
  });

  assert.deepEqual(attempt, {
    attemptId: 'attempt-1',
    attemptStatus: 'partially_succeeded',
    attemptType: 'manual_retry',
    nextRetryDueAt: null,
    requestId: 'request-1',
    resolvedAt: null,
    retrySequenceNumber: 2,
    retryable: true,
    startedAt: '2026-03-24T00:00:00.000Z'
  });

  const panelState = createMatchParticipantRatingPanelState({
    lastUpdatedAt: '2026-03-24T00:00:00.000Z',
    loadingVisible: false,
    manualRetryAvailable: true,
    panelAvailability: 'partial_success',
    participantIds: ['participant-1'],
    requestId: ' request-1 ',
    retryControlsOperable: true,
    temporaryNoticeVisible: true
  });

  assert.equal(panelState.noticeTextKey, 'MATCH_PARTICIPANT_RATINGS_TEMPORARILY_UNAVAILABLE');
  assert.equal(panelState.loadingVisible, false);
  assert.equal(panelState.manualRetryAvailable, true);
  assert.deepEqual(panelState.participantIds, ['participant-1']);
  assert.equal(panelState.requestId, 'request-1');

  assert.throws(
    () =>
      createMatchParticipantRatingRetrievalAttempt({
        attemptStatus: 'unknown',
        attemptType: 'manual_retry',
        requestId: 'request-1',
        retryable: false,
        startedAt: '2026-03-24T00:00:00.000Z'
      }),
    /attemptStatus must be one of/i
  );
  assert.throws(
    () =>
      createMatchParticipantRatingRetrievalAttempt({
        attemptStatus: 'succeeded',
        attemptType: 'manual_retry',
        requestId: '',
        retryable: false,
        startedAt: '2026-03-24T00:00:00.000Z'
      }),
    /requestId must be a non-empty string/i
  );
  assert.throws(
    () =>
      createMatchParticipantRatingPanelState({
        lastUpdatedAt: '2026-03-24T00:00:00.000Z',
        panelAvailability: 'unsupported',
        requestId: 'request-1'
      }),
    /panelAvailability must be one of/i
  );
  assert.throws(
    () =>
      createMatchParticipantRatingPanelState({
        lastUpdatedAt: '',
        panelAvailability: 'loaded',
        requestId: 'request-1'
      }),
    /lastUpdatedAt must be a non-empty string/i
  );
});

test('operational-event model supports generated defaults and clear semantics', () => {
  const operationalEventModel = createMatchParticipantRatingOperationalEventModel();

  const created = operationalEventModel.create({
    eventType: 'participant_alignment_suppressed',
    matchId: 'match-1',
    occurredAt: '2026-03-24T00:00:00.000Z',
    requestId: 'request-1'
  });

  assert.equal(created.affectedParticipantId, null);
  assert.equal(typeof created.eventId, 'string');
  assert.deepEqual(created.metadata, {});
  assert.equal(operationalEventModel.list().length, 1);

  operationalEventModel.clear();
  assert.deepEqual(operationalEventModel.list(), []);
});
