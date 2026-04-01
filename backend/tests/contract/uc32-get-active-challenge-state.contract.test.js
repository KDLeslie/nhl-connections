/* Purpose: Verify UC-32 practice state responses expose only owner-scoped challenge data. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getSinglePlayerPracticeState } from '../helpers/http.js';
import { createPracticeHarness } from '../helpers/practice-harness.js';

test('UC-32 active challenge state returns owner-scoped chain data and blocks non-owner access', async () => {
  const harness = await createPracticeHarness();

  try {
    const started = await harness.startAttempt();
    const practiceAttemptId = started.body.practiceAttemptId;

    assert.equal(started.status, 201);

    const ownerState = await getSinglePlayerPracticeState(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );
    const nonOwnerState = await getSinglePlayerPracticeState(
      harness.app,
      practiceAttemptId,
      harness.otherHeaders
    );
    const adminState = await getSinglePlayerPracticeState(
      harness.app,
      practiceAttemptId,
      harness.adminHeaders
    );

    assert.equal(ownerState.status, 200);
    assert.equal(ownerState.body.practiceAttemptId, practiceAttemptId);
    assert.equal(ownerState.body.status, 'active');
    assert.deepEqual(ownerState.body.startPlayer, {
      displayName: 'Connor McDavid',
      playerId: '8478402'
    });
    assert.deepEqual(ownerState.body.currentPlayer, {
      displayName: 'Connor McDavid',
      playerId: '8478402'
    });
    assert.deepEqual(ownerState.body.endPlayer, {
      displayName: 'Zach Hyman',
      playerId: '8475786'
    });
    assert.equal(ownerState.body.stepCount, 0);
    assert.deepEqual(ownerState.body.chain, [
      {
        displayName: 'Connor McDavid',
        playerId: '8478402'
      }
    ]);

    assert.equal('accountId' in ownerState.body, false);
    assert.equal('email' in ownerState.body, false);
    assert.equal('guestSessionId' in ownerState.body, false);
    assert.equal('profileId' in ownerState.body, false);
    assert.equal('sessionId' in ownerState.body, false);
    assert.equal('sessionKey' in ownerState.body, false);

    assert.equal(nonOwnerState.status, 403);
    assert.equal(nonOwnerState.body.errorCode, 'practice_attempt_forbidden');

    assert.equal(adminState.status, 401);
    assert.equal(adminState.body.errorCode, 'practice_session_invalid');
  } finally {
    await harness.close();
  }
});
