/* Purpose: Verify UC-027 exact-rating availability, guest access, and match-scoped denial contract behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { seedRegisteredAccount, seedSession } from '../../../backend/tests/helpers/auth-fixtures.js';
import { getMatchParticipantRatings } from '../../../backend/tests/helpers/http.js';
import { createUc27Harness } from '../../helpers/uc27-test-harness.js';

test('GET /api/matches/:matchId/participants/ratings returns exact-rating payloads for registered and allowed guest participants', async () => {
  const registeredHarness = await createUc27Harness({
    phase: 'pre_match'
  });
  const guestHarness = await createUc27Harness({
    useGuestViewer: true
  });
  const mixedRosterHarness = await createUc27Harness();

  try {
    registeredHarness.setMatch({
      nextPhase: 'pre_match'
    });
    const registeredResponse = await getMatchParticipantRatings(
      registeredHarness.app,
      registeredHarness.matchId,
      {
        phase: 'pre_match',
        source: 'roster_open'
      },
      registeredHarness.registeredViewerHeaders
    );
    const guestResponse = await getMatchParticipantRatings(
      guestHarness.app,
      guestHarness.matchId,
      {
        phase: 'in_match',
        source: 'panel_open'
      },
      guestHarness.guestViewerHeaders
    );
    mixedRosterHarness.setMatch({
      participants: [
        mixedRosterHarness.registeredViewerParticipant,
        mixedRosterHarness.guestOpponentParticipant
      ]
    });
    const mixedRosterResponse = await getMatchParticipantRatings(
      mixedRosterHarness.app,
      mixedRosterHarness.matchId,
      {
        phase: 'in_match',
        source: 'panel_open'
      },
      mixedRosterHarness.registeredViewerHeaders
    );

    assert.equal(registeredResponse.status, 200);
    assert.equal(registeredResponse.body.panelState, 'loaded');
    assert.equal(registeredResponse.body.visibilityPolicy, 'exact_rating_display');
    assert.equal(Array.isArray(registeredResponse.body.participants), true);
    assert.equal(
      registeredResponse.body.participants.every(
        (participant) =>
          participant.ratingState === 'exact_rating' &&
          participant.stateLabelKey === 'EXACT_RATING' &&
          typeof participant.exactEloRating === 'number'
      ),
      true
    );

    assert.equal(guestResponse.status, 200);
    assert.equal(guestResponse.body.panelState, 'loaded');
    assert.equal(guestResponse.body.visibilityPolicy, 'exact_rating_display');
    assert.equal(
      guestResponse.body.participants.some(
        (participant) =>
          participant.participantId === guestHarness.guestViewerParticipant.participantId &&
          participant.ratingState === 'exact_rating' &&
          participant.exactEloRating === 1474
      ),
      true
    );
    assert.equal(
      guestResponse.body.participants.some(
        (participant) =>
          participant.participantId === guestHarness.opponentParticipant.participantId &&
          participant.ratingState === 'exact_rating' &&
          typeof participant.exactEloRating === 'number'
      ),
      true
    );

    assert.equal(mixedRosterResponse.status, 200);
    assert.equal(mixedRosterResponse.body.panelState, 'loaded');
    assert.equal(mixedRosterResponse.body.visibilityPolicy, 'exact_rating_display');
    assert.equal(
      mixedRosterResponse.body.participants.some(
        (participant) =>
          participant.participantId === mixedRosterHarness.guestOpponentParticipant.participantId &&
          participant.ratingState === 'exact_rating' &&
          participant.exactEloRating === 1388
      ),
      true
    );
  } finally {
    await registeredHarness.close();
    await guestHarness.close();
    await mixedRosterHarness.close();
  }
});

test('GET /api/matches/:matchId/participants/ratings denies admin and non-participant viewers with match-scoped errors', async () => {
  const harness = await createUc27Harness();

  try {
    const outsiderAccount = await seedRegisteredAccount(harness.context, {
      accountId: 'account-uc27-outsider',
      createProfile: true,
      suffix: 'uc27-outsider',
      username: 'outsider_uc27'
    });
    const outsiderSession = seedSession(harness.context, {
      accountId: outsiderAccount.accountId,
      sessionId: 'session-uc27-outsider'
    });

    const adminResponse = await getMatchParticipantRatings(
      harness.app,
      harness.matchId,
      {
        phase: 'in_match',
        source: 'panel_open'
      },
      harness.adminHeaders
    );
    const outsiderResponse = await getMatchParticipantRatings(
      harness.app,
      harness.matchId,
      {
        phase: 'in_match',
        source: 'panel_open'
      },
      {
        'x-match-participant-id': harness.registeredViewerParticipant.participantId,
        'x-session-id': outsiderSession.sessionId
      }
    );

    assert.equal(adminResponse.status, 403);
    assert.equal(adminResponse.body.errorCode, 'MATCH_PARTICIPANT_RATINGS_FORBIDDEN');

    assert.equal(outsiderResponse.status, 403);
    assert.equal(outsiderResponse.body.errorCode, 'match_submission_forbidden');
  } finally {
    await harness.close();
  }
});
