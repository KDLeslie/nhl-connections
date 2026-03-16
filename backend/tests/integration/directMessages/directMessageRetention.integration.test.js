/* Purpose: Verify UC-24 retention expiry and earlier-removal behavior for persistent direct messages. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postDirectMessage } from '../../helpers/http.js';
import { createDirectMessagesHarness } from '../../helpers/direct-messages-harness.js';

test('direct-message retention purges expired threads and supports earlier removal', async () => {
  const harness = await createDirectMessagesHarness({
    now: '2026-03-16T20:00:00.000Z'
  });

  try {
    const acceptedSend = await postDirectMessage(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      {
        clientMessageId: 'retention-1',
        content: 'persisted for retention'
      },
      harness.requesterHeaders
    );
    assert.equal(acceptedSend.status, 201);

    harness.clock.advanceByMilliseconds(366 * 24 * 60 * 60 * 1000);
    const purgedThreadIds = harness.context.services.directMessageRetentionService.purgeExpiredHistory({
      now: harness.clock.now().toISOString()
    });
    assert.deepEqual(purgedThreadIds, [acceptedSend.body.threadId]);
    assert.equal(
      harness.context.models.directMessageRepository.findThreadById(acceptedSend.body.threadId),
      null
    );

    const secondSend = await postDirectMessage(
      harness.server.baseUrl,
      harness.offlineFriend.accountId,
      {
        clientMessageId: 'retention-2',
        content: 'remove me early'
      },
      harness.requesterHeaders
    );
    assert.equal(secondSend.status, 201);
    assert.equal(
      harness.context.services.directMessageRetentionService.applyEarlierRemoval({
        threadId: secondSend.body.threadId
      }),
      true
    );
    assert.equal(
      harness.context.models.directMessageRepository.findThreadById(secondSend.body.threadId),
      null
    );
  } finally {
    await harness.close();
  }
});

