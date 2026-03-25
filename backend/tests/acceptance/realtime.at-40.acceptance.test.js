/* Purpose: Exercise the AT-40 acceptance scenarios as automated UC-40 backend acceptance checks. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getOperationalSignals,
  getReliabilitySummary,
  postJoinMatchSession,
  postRealtimeMatchAction,
  postRealtimeMatchResync
} from '../helpers/http.js';
import { createRealtimeMatchHarness } from '../helpers/realtime-match-fixtures.js';

test('AT-40 automated acceptance coverage', async (t) => {
  await t.test('AT-40-01 and AT-40-02 propagate ordered updates to connected players', async () => {
    const harness = await createRealtimeMatchHarness();
    const observed = [];
    const unsubscribe =
      harness.context.realtimeMatch.realtime.subscribeMatchUpdates.subscribe(
        harness.matchId,
        (event) => observed.push(event)
      );

    await postRealtimeMatchAction(
      harness.app,
      harness.matchId,
      {
        actionId: 'at40-1',
        expectedVersion: 0,
        nextTurnOwnerParticipantId: 'participant-guest'
      },
      harness.headers.registered()
    );
    await postRealtimeMatchAction(
      harness.app,
      harness.matchId,
      {
        actionId: 'at40-2',
        expectedVersion: 1,
        nextTurnOwnerParticipantId: 'participant-host'
      },
      harness.headers.guest()
    );

    unsubscribe();
    assert.deepEqual(
      observed.map((event) => event.payload.stateVersion),
      [1, 2]
    );
  });

  await t.test('AT-40-03 and AT-40-04 resync to the current authoritative state', async () => {
    const harness = await createRealtimeMatchHarness();
    await postRealtimeMatchAction(
      harness.app,
      harness.matchId,
      {
        actionId: 'at40-sync-base',
        expectedVersion: 0,
        nextTurnOwnerParticipantId: 'participant-guest'
      },
      harness.headers.registered()
    );
    harness.context.realtimeMatch.services.realtimeMatchService.markParticipantDisconnected({
      matchId: harness.matchId,
      participantId: 'participant-guest'
    });

    const joinResponse = await postJoinMatchSession(
      harness.app,
      harness.matchId,
      {},
      harness.headers.guest()
    );
    const resyncResponse = await postRealtimeMatchResync(
      harness.app,
      harness.matchId,
      {
        resyncDelayMs: 3200
      },
      harness.headers.guest()
    );

    assert.equal(joinResponse.body.authoritativeState.stateVersion, 1);
    assert.equal(resyncResponse.body.authoritativeState.stateVersion, 1);
  });

  await t.test('AT-40-05 through AT-40-07 surface degraded/outage reliability and recovery data', async () => {
    const harness = await createRealtimeMatchHarness();
    harness.context.realtimeMatch.services.realtimeMatchService.recordDegradedRecovery({
      durationMs: 8600,
      matchId: harness.matchId
    });
    harness.context.realtimeMatch.services.realtimeMatchService.setServerAvailability({
      matchId: harness.matchId,
      status: 'temporarily_unavailable'
    });

    const outageResponse = await postRealtimeMatchAction(
      harness.app,
      harness.matchId,
      {
        actionId: 'at40-outage',
        expectedVersion: 0
      },
      harness.headers.registered()
    );

    harness.context.realtimeMatch.services.realtimeMatchService.setServerAvailability({
      matchId: harness.matchId,
      status: 'available'
    });
    harness.context.realtimeMatch.services.realtimeMatchService.recordOutageRecovery({
      durationMs: 2600,
      matchId: harness.matchId
    });

    const signalResponse = await getOperationalSignals(
      harness.app,
      harness.matchId,
      '',
      harness.headers.admin()
    );
    const summaryResponse = await getReliabilitySummary(
      harness.app,
      harness.matchId,
      harness.headers.admin()
    );

    assert.equal(outageResponse.status, 503);
    assert.equal(signalResponse.body.signals.length >= 1, true);
    assert.equal(summaryResponse.body.policyCompliant, true);
  });

  await t.test('AT-40-10 through AT-40-14 preserve batching, conflict handling, and timer-loss boundaries', async () => {
    const harness = await createRealtimeMatchHarness();
    await postRealtimeMatchAction(
      harness.app,
      harness.matchId,
      {
        actionId: 'at40-batch-1',
        expectedVersion: 0,
        nextTurnOwnerParticipantId: 'participant-guest'
      },
      harness.headers.registered()
    );
    const conflictResponse = await postRealtimeMatchAction(
      harness.app,
      harness.matchId,
      {
        actionId: 'at40-batch-2-conflict',
        expectedVersion: 0
      },
      harness.headers.guest()
    );
    harness.context.realtimeMatch.services.realtimeMatchService.markParticipantDisconnected({
      matchId: harness.matchId,
      participantId: 'participant-guest'
    });
    const beforeLoss = await postRealtimeMatchResync(
      harness.app,
      harness.matchId,
      {},
      harness.headers.guest()
    );
    harness.context.realtimeMatch.services.realtimeMatchService.applyTimerLoss({
      matchId: harness.matchId,
      participantId: 'participant-guest'
    });
    const afterLoss = await postRealtimeMatchResync(
      harness.app,
      harness.matchId,
      {},
      harness.headers.guest()
    );

    assert.equal(conflictResponse.status, 409);
    assert.equal(beforeLoss.status, 200);
    assert.equal(afterLoss.status, 409);
  });
});
