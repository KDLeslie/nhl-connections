/* Purpose: Verify overlapping selection paths suppress duplicate assignment attempts for the same player. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getRankedMatchmakingRequest,
  postRankedMatchmakingRequest
} from '../../../backend/tests/helpers/http.js';
import { createUc28Harness } from '../../helpers/uc28-test-harness.js';

test('duplicate assignment prevention keeps reserved players out of overlapping assignment attempts', async () => {
  const harness = await createUc28Harness();

  try {
    const candidateEntry = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.candidateHighConnection
    );

    const repository = harness.context.rankedMatchmaking.repositories.rankedMatchmakingRepository;
    repository.reservePlayers({
      assignmentAttemptId: 'manual-reservation',
      playerIds: ['account:account-uc28-high-connection']
    });

    const requesterEntry = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.requester
    );

    const requesterStatus = await getRankedMatchmakingRequest(
      harness.app,
      requesterEntry.body.requestId,
      harness.headers.requester
    );

    assert.equal(requesterStatus.status, 200);
    assert.notEqual(requesterStatus.body.status, 'matched');

    const requesterEvents = repository.listOperationalEvents(requesterEntry.body.requestId);
    assert.equal(
      requesterEvents.some((event) => event.eventType === 'duplicate_assignment_prevented'),
      true
    );

    repository.releaseReservedPlayers('manual-reservation');

    const candidateStatus = await getRankedMatchmakingRequest(
      harness.app,
      candidateEntry.body.requestId,
      harness.headers.candidateHighConnection
    );
    assert.equal(candidateStatus.status, 200);
  } finally {
    await harness.close();
  }
});
