/* Purpose: Verify the UC-22 spectator-chain HTTP routes expose snapshot and evidence contracts. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSpectatorChain,
  getSpectatorChainEvidence,
  getSpectatorPowerupFeed,
  postMatchSubmission
} from '../../backend/tests/helpers/http.js';
import {
  createUc22Harness,
  createUc22SubmissionPayload
} from '../helpers/uc22-test-harness.js';

test('GET spectator chain returns an authoritative snapshot and evidence payload', async () => {
  const harness = await createUc22Harness();

  try {
    const acceptedResponse = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc22SubmissionPayload(),
      harness.submitterHeaders
    );
    assert.equal(acceptedResponse.status, 202);

    const snapshotResponse = await getSpectatorChain(
      harness.app,
      harness.matchId,
      harness.spectatorHeaders
    );
    assert.equal(snapshotResponse.status, 200);
    assert.equal(snapshotResponse.body.matchId, harness.matchId);
    assert.equal(snapshotResponse.body.visibilityStatus, 'available');
    assert.equal(snapshotResponse.body.snapshotVersion, 1);
    assert.equal(snapshotResponse.body.lastEntryIndex, 1);
    assert.equal(snapshotResponse.body.entries.length, 2);
    assert.deepEqual(
      snapshotResponse.body.entries.map((entry) => entry.playerId),
      ['8478402', '8477934']
    );
    assert.deepEqual(
      snapshotResponse.body.entries.map((entry) => entry.playerName),
      ['Connor McDavid', 'Leon Draisaitl']
    );

    const evidenceResponse = await getSpectatorChainEvidence(
      harness.app,
      harness.matchId,
      1,
      harness.spectatorHeaders
    );
    assert.equal(evidenceResponse.status, 200);
    assert.equal(evidenceResponse.body.entryIndex, 1);
    assert.equal(evidenceResponse.body.teamName, 'Edmonton Oilers');
    assert.equal(evidenceResponse.body.season, '2025-2026');
  } finally {
    await harness.close();
  }
});

test('GET spectator chain returns the exact restricted-live message without partial chain data', async () => {
  const harness = await createUc22Harness({
    restrictedLive: true
  });

  try {
    const snapshotResponse = await getSpectatorChain(
      harness.app,
      harness.matchId,
      harness.spectatorHeaders
    );
    assert.equal(snapshotResponse.status, 200);
    assert.equal(snapshotResponse.body.visibilityStatus, 'restricted_live');
    assert.equal(snapshotResponse.body.message, 'Chain view unavailable in this match.');
    assert.equal('entries' in snapshotResponse.body, false);
  } finally {
    await harness.close();
  }
});

test('GET spectator powerup feed returns spectator-visible review history without participant auth', async () => {
  const harness = await createUc22Harness();

  try {
    const response = await getSpectatorPowerupFeed(
      harness.app,
      harness.matchId,
      harness.spectatorHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.matchId, harness.matchId);
    assert.deepEqual(response.body.feedbackHistory, []);
    assert.deepEqual(response.body.opponentUsageReviewRecords, []);
  } finally {
    await harness.close();
  }
});
