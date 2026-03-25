/* Purpose: Close the last operational-signal repository branch gaps with direct list/record coverage. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { MATCH_OPERATIONAL_SIGNAL_TYPE } from '../../src/models/realtime/matchOperationalSignal.js';
import { createOperationalSignalRepository } from '../../src/services/realtime/operationalSignalRepository.js';

test('operational signal repository handles empty and existing match buckets without sharing references', () => {
  const repository = createOperationalSignalRepository();

  assert.deepEqual(repository.listByMatch('match-ops-direct-empty'), []);

  const first = repository.record({
    details: {
      delayMs: 100
    },
    matchId: 'match-ops-direct-existing',
    recordedAt: '2026-03-25T12:00:00.000Z',
    signalType: MATCH_OPERATIONAL_SIGNAL_TYPE.RESYNC_DELAY,
    value: 100
  });
  const second = repository.record({
    details: {
      delayMs: 200
    },
    matchId: 'match-ops-direct-existing',
    participantId: 'participant-2',
    recordedAt: '2026-03-25T12:00:01.000Z',
    signalType: MATCH_OPERATIONAL_SIGNAL_TYPE.RESYNC_DELAY,
    value: 200
  });

  first.details.delayMs = -1;
  second.details.delayMs = -2;

  const listed = repository.listByMatch('match-ops-direct-existing');
  assert.equal(listed.length, 2);
  assert.equal(listed[0].details.delayMs, 100);
  assert.equal(listed[1].details.delayMs, 200);

  listed[0].details.delayMs = 999;
  assert.equal(repository.listByMatch('match-ops-direct-existing')[0].details.delayMs, 100);
});
