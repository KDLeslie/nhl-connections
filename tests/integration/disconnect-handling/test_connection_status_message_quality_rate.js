/* Purpose: Verify SC-006 connection-status message quality rate >= 95%. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc46Harness } from '../../helpers/uc46-test-harness.js';

test('connection status messages include identity and correct state labels', async () => {
  const harness = await createUc46Harness();
  try {
    const { disconnectDetectionService } = harness.context.disconnectHandling.services;
    const { connectionStatusGateway } = harness.context.disconnectHandling.realtime;
    const match = harness.context.realtimeMatch.services.realtimeMatchService.getMatch(
      harness.matchId
    );

    for (let i = 0; i < 10; i += 1) {
      disconnectDetectionService.markDisconnected({
        match,
        participantId: harness.participantBId
      });
      disconnectDetectionService.markReconnected({
        match,
        participantId: harness.participantBId
      });
    }

    const events = connectionStatusGateway.listPublishedEvents(harness.matchId);
    const total = events.length;
    const correct = events.filter((event) => {
      const payload = event.payload;
      const hasIdentity = payload.subjectParticipantId === harness.participantBId;
      const hasStateLabel =
        payload.eventType === 'opponent_disconnected'
          ? payload.statusText.includes('disconnected')
          : payload.statusText.includes('reconnected');
      return hasIdentity && hasStateLabel;
    }).length;

    const rate = total > 0 ? correct / total : 0;
    assert.equal(rate >= 0.95, true);
  } finally {
    await harness.close();
  }
});
