/* Purpose: Verify private-lobby add-time, speed-up, and block powerups apply authoritative timer and validation effects. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchPowerupActivation, postMatchSubmission } from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';
import { createMatchPowerupOptionFixture } from '../fixtures/matchPowerupFixtures.js';
import {
  createUc44Harness,
  createUc44SubmissionPayload
} from '../../../tests/helpers/uc44-test-harness.js';

test('add_time resets the active turn timer to the full configured duration', async () => {
  const harness = await createUc13Harness({
    runtimeMatchMode: 'private_lobby',
    runtimeSelectedPowerupIdsByParticipant: {
      [harnessParticipantId('registered')]: ['add_time']
    },
    seedPowerupRuntime: false
  });

  try {
    const configuredTurnDurationMs =
      harness.context.validation.services.matchRuntimeService.getMatch(harness.ids.matchId).turnTimerSeconds *
      1000;
    harness.context.validation.services.turnTimerService.setTurnTimer({
      durationMilliseconds: 5_000,
      matchId: harness.ids.matchId,
      startedAt: '2026-03-28T18:00:00.000Z',
      turnId: 'turn-1'
    });

    const response = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'add_time'
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.outcome, 'consumed');
    assert.equal(response.body.powerupId, 'add_time');

    const timerState = harness.context.validation.services.turnTimerService.getTurnTimer({
      matchId: harness.ids.matchId,
      turnId: 'turn-1'
    });
    assert.equal(timerState.remainingMs, configuredTurnDurationMs);
    assert.equal(harness.control.getSnapshot().turnTimerRemainingMs, configuredTurnDurationMs);

    const turnEvents = harness.context.validation.realtime.turnChannel.listPublishedEvents(
      harness.ids.matchId
    );
    const turnStateEvent = turnEvents.at(-1);
    assert.equal(turnStateEvent.eventType, 'match.turn.state');
    assert.equal(turnStateEvent.payload.remainingMs, configuredTurnDurationMs);
  } finally {
    await harness.close();
  }
});

test('speed_up is usable on the opponent turn and caps the authoritative timer at 10 seconds', async () => {
  const registeredParticipantId = 'account:account-uc13-registered';
  const harness = await createUc13Harness({
    registeredMatchParticipantId: registeredParticipantId,
    runtimeMatchMode: 'private_lobby',
    runtimeSelectedPowerupIdsByParticipant: {
      [registeredParticipantId]: ['speed_up']
    },
    seedPowerupRuntime: false
  });

  try {
    harness.context.validation.services.matchRuntimeService.advanceTurnWithoutSubmission({
      matchId: harness.ids.matchId,
      participantId: registeredParticipantId
    });
    harness.context.validation.services.turnTimerService.setTurnTimer({
      durationMilliseconds: 35_000,
      matchId: harness.ids.matchId,
      startedAt: '2026-03-28T18:00:00.000Z',
      turnId: 'turn-2'
    });

    const response = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'speed_up'
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.outcome, 'consumed');
    assert.equal(response.body.powerupId, 'speed_up');

    const timerState = harness.context.validation.services.turnTimerService.getTurnTimer({
      matchId: harness.ids.matchId,
      turnId: 'turn-2'
    });
    assert.equal(timerState.remainingMs, 10_000);
    assert.equal(harness.control.getSnapshot().turnTimerRemainingMs, 10_000);
  } finally {
    await harness.close();
  }
});

test('block prevents the active player from submitting a teammate whose evidence matches the blocked team', async () => {
  const harness = await createUc44Harness();

  try {
    harness.context.validation.services.matchRuntimeService.advanceTurnWithoutSubmission({
      matchId: harness.matchId,
      participantId: harness.submitterParticipantId
    });

    harness.context.matchPowerup.services.matchPowerupActivationService.seedMatch({
      currentTurnOwnerParticipantId: 'participant-opponent',
      matchId: harness.matchId,
      matchStateAllowsPowerups: true,
      participants: [harness.submitterParticipantId, 'participant-opponent'],
      powerupsByParticipant: {
        [harness.submitterParticipantId]: [
          createMatchPowerupOptionFixture({
            displayName: 'Block',
            effectSummary: 'Block the selected team or season for this turn.',
            powerupId: 'block',
            requiresTarget: true,
            timingWindowType: 'custom_powerup_window'
          })
        ],
        'participant-opponent': []
      },
      state: {},
      stateVersion: 0,
      turnTimerRemainingMs: 45_000
    });

    const activation = await postMatchPowerupActivation(
      harness.app,
      harness.matchId,
      {
        powerupId: 'block',
        target: {
          criterionType: 'team',
          criterionValue: 'Edmonton Oilers'
        }
      },
      harness.submitterHeaders
    );

    assert.equal(activation.status, 200);
    assert.equal(activation.body.outcome, 'consumed');

    const blockedSubmission = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'submission-powerup-team-block',
        submittedPlayerText: 'Leon Draisaitl',
        turnId: 'turn-2'
      }),
      harness.opponentHeaders
    );

    assert.equal(blockedSubmission.status, 409);
    assert.equal(blockedSubmission.body.errors[0].reasonCategory, 'powerup_blocked');
    assert.match(blockedSubmission.body.errors[0].message, /player blocked/i);
  } finally {
    await harness.close();
  }
});

function harnessParticipantId(kind) {
  if (kind === 'registered') {
    return 'account:account-uc13-registered';
  }

  return 'guest:guest-uc13';
}
