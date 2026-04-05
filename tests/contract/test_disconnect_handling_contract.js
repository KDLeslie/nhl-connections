/* Purpose: Verify UC-46 disconnect handling contract payloads and reconnect semantics. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getDisconnectDiagnostics, postMatchReconnect } from '../../backend/tests/helpers/http.js';
import { createUc46Harness } from '../helpers/uc46-test-harness.js';

test('connection-status events include required disconnect/reconnect payload fields', async () => {
  const harness = await createUc46Harness();
  try {
    const { connectionStatusGateway } = harness.context.disconnectHandling.realtime;
    const { disconnectDetectionService } = harness.context.disconnectHandling.services;
    const match = harness.context.realtimeMatch.services.realtimeMatchService.getMatch(
      harness.matchId
    );

    disconnectDetectionService.markDisconnected({
      match,
      participantId: harness.participantBId
    });
    disconnectDetectionService.markReconnected({
      match,
      participantId: harness.participantBId
    });

    const events = connectionStatusGateway.listPublishedEvents(harness.matchId);
    const disconnectEvent = events.find((event) => event.payload.eventType === 'opponent_disconnected');
    const reconnectEvent = events.find((event) => event.payload.eventType === 'opponent_reconnected');

    assert.ok(disconnectEvent);
    assert.equal(disconnectEvent.payload.matchId, harness.matchId);
    assert.equal(disconnectEvent.payload.subjectParticipantId, harness.participantBId);
    assert.equal(typeof disconnectEvent.payload.statusText, 'string');
    assert.ok(disconnectEvent.payload.occurredAt);

    assert.ok(reconnectEvent);
    assert.equal(reconnectEvent.payload.matchId, harness.matchId);
    assert.equal(reconnectEvent.payload.subjectParticipantId, harness.participantBId);
    assert.equal(typeof reconnectEvent.payload.statusText, 'string');
    assert.ok(reconnectEvent.payload.occurredAt);
  } finally {
    await harness.close();
  }
});

test('turn timer remains authoritative when disconnected participant is turn owner', async () => {
  const harness = await createUc46Harness();
  try {
    const { disconnectDetectionService, turnTimerAuthorityService } =
      harness.context.disconnectHandling.services;
    const match = harness.context.realtimeMatch.services.realtimeMatchService.getMatch(
      harness.matchId
    );
    match.state.timerRemainingMs = 1000;
    match.state.turnOwnerParticipantId = harness.participantBId;

    disconnectDetectionService.markDisconnected({
      match,
      participantId: harness.participantBId
    });

    const result = turnTimerAuthorityService.applyTimerTick({
      match,
      elapsedMs: 1000
    });

    assert.equal(result.turnExpired, true);
    assert.equal(result.turnLostParticipantId, harness.participantBId);
    assert.equal(match.state.turnOwnerParticipantId, harness.participantAId);
  } finally {
    await harness.close();
  }
});

test('reconnect endpoint returns blocked-until-resync success response', async () => {
  const harness = await createUc46Harness();
  try {
    const response = await postMatchReconnect(
      harness.app,
      harness.matchId,
      {
        participantId: harness.participantBId,
        sessionId: 'session-uc46-b'
      },
      harness.participantBHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.reconnectStatus, 'restored');
    assert.equal(response.body.matchId, harness.matchId);
    assert.equal(response.body.participantId, harness.participantBId);
    assert.equal(response.body.resyncRequired, true);
    assert.equal(response.body.actionEligibility, 'blocked_until_resync');
  } finally {
    await harness.close();
  }
});

test('reconnect identity mismatch is rejected with 403', async () => {
  const harness = await createUc46Harness();
  try {
    const response = await postMatchReconnect(
      harness.app,
      harness.matchId,
      {
        participantId: harness.participantBId,
        sessionId: 'session-uc46-a'
      },
      harness.participantAHeaders
    );

    assert.equal(response.status, 403);
    assert.equal(response.body.reconnectStatus, 'rejected_identity_mismatch');
    assert.equal(response.body.actionEligibility, 'not_allowed');
  } finally {
    await harness.close();
  }
});

test('timeout outcome payload includes delivery timing fields within deadline', async () => {
  const harness = await createUc46Harness();
  try {
    const { timeoutOutcomeResolver, timeoutResultDeliveryService } =
      harness.context.disconnectHandling.services;
    const { timeoutOutcomeGateway } = harness.context.disconnectHandling.realtime;
    const match = harness.context.realtimeMatch.services.realtimeMatchService.getMatch(
      harness.matchId
    );

    const outcome = timeoutOutcomeResolver.resolve({ match });
    timeoutResultDeliveryService.deliverOutcome({ match, outcome });

    const events = timeoutOutcomeGateway.listPublishedEvents(harness.matchId);
    assert.equal(events.length > 0, true);
    const payload = events[0].payload;
    assert.ok(payload.resolutionFinalizedAt);
    assert.equal(payload.deliveryDeadlineMs, 2000);
    assert.equal(typeof payload.deliveryLatencyMs, 'number');
    assert.equal(payload.deliveryLatencyMs <= 2000, true);
  } finally {
    await harness.close();
  }
});

test('disconnect diagnostics endpoint returns summary payload', async () => {
  const harness = await createUc46Harness();
  try {
    const response = await getDisconnectDiagnostics(
      harness.app,
      harness.matchId,
      harness.adminHeaders
    );
    assert.equal(response.status, 200);
    assert.equal(response.body.matchId, harness.matchId);
    assert.equal(typeof response.body.reconnectSuccessRate, 'number');
  } finally {
    await harness.close();
  }
});
