/* Purpose: Verify the UC-43 suspicious audit summary and feed endpoints expose documented fields. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc43Harness } from '../../helpers/uc43-authoritative-harness.js';

test('suspicious audit summary and feed expose threshold and record metadata', async () => {
  const harness = await createUc43Harness();

  await harness.postAction({
    actionId: 'suspicious-action',
    actorParticipantId: 'spoofed-participant',
    payload: {
      password: 'pw',
      toPlayerId: 'player-2'
    }
  }, harness.headers.registered());

  const summary = await harness.getSuspiciousAuditSummary(harness.headers.admin());
  const feed = await harness.getSuspiciousAuditFeed(harness.headers.admin());

  assert.equal(summary.status, 200);
  assert.equal(summary.body.highSeverityCountThreshold, 5);
  assert.equal(summary.body.highSeverityWindowMinutes, 10);
  assert.equal(summary.body.suspiciousRejectionCount, 1);

  assert.equal(feed.status, 200);
  assert.equal(feed.body.records.length, 1);
  assert.equal(feed.body.records[0].reasonCode, 'participant_spoof_detected');
  assert.equal(feed.body.records[0].severity, 'normal');
});

