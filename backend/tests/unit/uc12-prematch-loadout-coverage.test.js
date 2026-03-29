/* Purpose: Close UC-12 model and service branch coverage gaps for validation, retry recovery, and lock-assignment helpers. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createLoadoutSaveAttempt,
  LOADOUT_SAVE_STATE
} from '../../src/models/matchSetup/loadoutSaveAttempt.js';
import {
  createLoadoutValidationResult,
  LOADOUT_VALIDATION_STATE
} from '../../src/models/matchSetup/loadoutValidationResult.js';
import {
  createMatchPowerupLoadout
} from '../../src/models/matchSetup/matchPowerupLoadout.js';
import {
  createMatchStartLoadoutRecord,
  MATCH_START_LOADOUT_STATUS
} from '../../src/models/matchSetup/matchStartLoadoutRecord.js';
import {
  createPowerupCatalogOption,
  POWERUP_AVAILABILITY_STATE
} from '../../src/models/matchSetup/powerupCatalogOption.js';
import {
  createUpcomingMatchSetupSession,
  SELECTION_DATA_STATE,
  SETUP_WINDOW_STATE
} from '../../src/models/matchSetup/upcomingMatchSetupSession.js';
import { createMatchStartLoadoutAssignmentService } from '../../src/services/matchSetup/matchStartLoadoutAssignmentService.js';
import {
  createPrematchPowerupLoadoutService
} from '../../src/services/matchSetup/prematchPowerupLoadoutService.js';
import {
  createPrematchPowerupLoadoutValidationService
} from '../../src/services/matchSetup/prematchPowerupLoadoutValidationService.js';
import {
  createPrematchPowerupSaveRecoveryService
} from '../../src/services/matchSetup/prematchPowerupSaveRecoveryService.js';

function createSteppingClock() {
  let current = Date.parse('2026-03-27T18:00:00.000Z');
  return {
    now() {
      current += 10;
      return new Date(current);
    }
  };
}

test('UC-12 models enforce expected invariants and state guards', () => {
  assert.throws(
    () => createUpcomingMatchSetupSession({}),
    /matchId is required/i
  );

  const session = createUpcomingMatchSetupSession({
    matchId: 'match-1',
    matchMode: 'ranked',
    participantId: 'account:1',
    participantRole: 'registered_user',
    selectionLimit: 2,
    updatedAt: '2026-03-27T18:00:00.000Z'
  });
  assert.equal(session.defaultAtMatchStartIfUnconfirmed, 'no_powerups');

  assert.throws(
    () =>
      createPowerupCatalogOption({
        description: 'Two sentences. Really two.',
        displayName: 'bad',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'p1'
      }),
    /description must be one sentence/i
  );
  const ineligibleOption = createPowerupCatalogOption({
    availabilityState: POWERUP_AVAILABILITY_STATE.MODE_INELIGIBLE,
    description: 'Unavailable option for this mode.',
    displayName: 'Time Warp',
    lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
    powerupId: 'powerup-time-warp',
    selectable: false,
    unavailabilityReason: 'Unavailable for this mode.'
  });
  assert.equal(ineligibleOption.selectable, false);

  assert.throws(
    () =>
      createMatchPowerupLoadout({
        isIntentionalEmpty: true,
        loadoutId: 'l1',
        matchId: 'match-1',
        participantId: 'account:1',
        selectedPowerupIds: ['p1']
      }),
    /isIntentionalEmpty may only be true/i
  );

  assert.throws(
    () =>
      createLoadoutValidationResult({
        candidatePowerupIds: [],
        evaluatedAt: '2026-03-27T18:00:00.000Z',
        invalidPowerupIds: ['p1'],
        matchId: 'match-1',
        messageText: 'invalid',
        participantId: 'account:1',
        validationId: 'v1',
        validationState: LOADOUT_VALIDATION_STATE.OVER_LIMIT
      }),
    /only allowed for contains_mode_ineligible/i
  );

  assert.throws(
    () =>
      createLoadoutSaveAttempt({
        automaticRetryCount: 2,
        candidateLoadoutId: 'l1',
        firstAttemptAt: '2026-03-27T18:00:00.000Z',
        matchId: 'match-1',
        participantId: 'account:1',
        playerMessage: 'invalid',
        saveAttemptId: 's1'
      }),
    /must be 0 or 1/i
  );

  assert.throws(
    () =>
      createMatchStartLoadoutRecord({
        appliedLoadoutId: 'l1',
        matchId: 'match-1',
        messageText: 'no loadout',
        participantId: 'account:1',
        recordedAt: '2026-03-27T18:00:00.000Z',
        recordId: 'r1',
        startingLoadoutStatus: MATCH_START_LOADOUT_STATUS.NO_LOADOUT
      }),
    /must not include appliedLoadoutId/i
  );
});

test('UC-12 model constructors reject missing payload roots and key required identifiers', () => {
  assert.throws(() => createLoadoutSaveAttempt(null), /save-attempt payload is required/i);
  assert.throws(
    () =>
      createLoadoutSaveAttempt({
        candidateLoadoutId: 'l1',
        firstAttemptAt: '2026-03-27T18:00:00.000Z',
        matchId: 'match-1',
        participantId: 'account:1',
        playerMessage: 'message'
      }),
    /saveAttemptId is required/i
  );
  assert.throws(
    () =>
      createLoadoutSaveAttempt({
        candidateLoadoutId: 'l1',
        firstAttemptAt: '2026-03-27T18:00:00.000Z',
        matchId: '',
        participantId: 'account:1',
        playerMessage: 'message',
        saveAttemptId: 's1'
      }),
    /matchId is required/i
  );
  const resolvedSaveAttempt = createLoadoutSaveAttempt({
    candidateLoadoutId: 'l1',
    firstAttemptAt: '2026-03-27T18:00:00.000Z',
    matchId: 'match-1',
    participantId: 'account:1',
    playerMessage: 'message',
    resolvedAt: '2026-03-27T18:00:05.000Z',
    saveAttemptId: 's-with-resolved-at'
  });
  assert.equal(resolvedSaveAttempt.resolvedAt, '2026-03-27T18:00:05.000Z');
  const unresolvedSaveAttempt = createLoadoutSaveAttempt({
    candidateLoadoutId: 'l1',
    firstAttemptAt: '2026-03-27T18:00:00.000Z',
    matchId: 'match-1',
    participantId: 'account:1',
    playerMessage: 'message',
    saveAttemptId: 's-with-default-resolved-at'
  });
  assert.equal(unresolvedSaveAttempt.resolvedAt, null);

  assert.throws(
    () =>
      createLoadoutValidationResult({
        candidatePowerupIds: [],
        evaluatedAt: '2026-03-27T18:00:00.000Z',
        matchId: 'match-1',
        messageText: 'ok',
        participantId: 'account:1',
        validationState: LOADOUT_VALIDATION_STATE.VALID
      }),
    /validationId is required/i
  );
  assert.throws(() => createLoadoutValidationResult(null), /validation payload is required/i);
  assert.throws(
    () =>
      createLoadoutValidationResult({
        candidatePowerupIds: [],
        evaluatedAt: '2026-03-27T18:00:00.000Z',
        matchId: 'match-1',
        messageText: 'ok',
        participantId: 'account:1',
        validationId: 'v-invalid-state',
        validationState: 'invalid'
      }),
    /validationState is invalid/i
  );
  assert.throws(
    () =>
      createLoadoutValidationResult({
        candidatePowerupIds: [],
        evaluatedAt: '2026-03-27T18:00:00.000Z',
        matchId: '',
        messageText: 'ok',
        participantId: 'account:1',
        validationId: 'v-match-required',
        validationState: LOADOUT_VALIDATION_STATE.VALID
      }),
    /matchId is required/i
  );

  assert.throws(() => createMatchPowerupLoadout(undefined), /match loadout payload is required/i);

  assert.throws(
    () => createMatchStartLoadoutRecord(undefined),
    /match-start loadout payload is required/i
  );
  assert.throws(
    () =>
      createMatchStartLoadoutRecord({
        appliedLoadoutId: 'l1',
        matchId: 'match-1',
        messageText: 'msg',
        participantId: 'account:1',
        recordedAt: '2026-03-27T18:00:00.000Z',
        startingLoadoutStatus: MATCH_START_LOADOUT_STATUS.LATEST_CONFIRMED
      }),
    /recordId is required/i
  );

  assert.throws(() => createPowerupCatalogOption(undefined), /powerup option payload is required/i);
  const oneSentenceWithoutPunctuation = createPowerupCatalogOption({
    description: 'Strategic boost for momentum',
    displayName: 'Momentum',
    lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
    powerupId: 'powerup-momentum'
  });
  assert.equal(oneSentenceWithoutPunctuation.description, 'Strategic boost for momentum');
  assert.throws(
    () =>
      createPowerupCatalogOption({
        description: 'One sentence.',
        displayName: 'Double Down',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: ''
      }),
    /powerupId is required/i
  );
  assert.throws(
    () =>
      createPowerupCatalogOption({
        description: '   ',
        displayName: 'Double Down',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-double-down'
      }),
    /description must be one sentence/i
  );

  assert.throws(
    () => createUpcomingMatchSetupSession(null),
    /setup-session payload is required/i
  );
  assert.throws(
    () =>
      createUpcomingMatchSetupSession({
        matchId: 'match-1',
        matchMode: 'ranked',
        participantId: '',
        participantRole: 'registered_user',
        selectionLimit: 2,
        updatedAt: '2026-03-27T18:00:00.000Z'
      }),
    /participantId is required/i
  );
  assert.throws(
    () =>
      createUpcomingMatchSetupSession({
        matchId: 'match-1',
        matchMode: 'ranked',
        participantId: 'account:1',
        participantRole: 'admin_user',
        selectionLimit: 2,
        updatedAt: '2026-03-27T18:00:00.000Z'
      }),
    /participantRole must be guest_user or registered_user/i
  );
});

test('UC-12 models cover remaining validation guards for required fields and enum/state mismatches', () => {
  assert.throws(
    () =>
      createLoadoutSaveAttempt({
        candidateLoadoutId: 'l1',
        firstAttemptAt: '2026-03-27T18:00:00.000Z',
        matchId: 'match-1',
        participantId: '',
        playerMessage: 'message',
        saveAttemptId: 's1'
      }),
    /participantId is required/i
  );
  assert.throws(
    () =>
      createLoadoutSaveAttempt({
        candidateLoadoutId: '',
        firstAttemptAt: '2026-03-27T18:00:00.000Z',
        matchId: 'match-1',
        participantId: 'account:1',
        playerMessage: 'message',
        saveAttemptId: 's1'
      }),
    /candidateLoadoutId is required/i
  );
  assert.throws(
    () =>
      createLoadoutSaveAttempt({
        candidateLoadoutId: 'l1',
        firstAttemptAt: '2026-03-27T18:00:00.000Z',
        matchId: 'match-1',
        participantId: 'account:1',
        playerMessage: 'message',
        saveAttemptId: 's1',
        saveState: 'bad_state'
      }),
    /saveState is invalid/i
  );

  assert.throws(
    () =>
      createLoadoutSaveAttempt({
        candidateLoadoutId: 'l1',
        firstAttemptAt: '2026-03-27T18:00:00.000Z',
        matchId: 'match-1',
        participantId: 'account:1',
        playerMessage: '',
        saveAttemptId: 's1'
      }),
    /playerMessage is required/i
  );
  assert.throws(
    () =>
      createLoadoutSaveAttempt({
        candidateLoadoutId: 'l1',
        firstAttemptAt: '',
        matchId: 'match-1',
        participantId: 'account:1',
        playerMessage: 'retry',
        saveAttemptId: 's1'
      }),
    /firstAttemptAt is required/i
  );
  assert.throws(
    () =>
      createLoadoutSaveAttempt({
        candidateLoadoutId: 'l1',
        firstAttemptAt: '2026-03-27T18:00:00.000Z',
        matchId: 'match-1',
        participantId: 'account:1',
        playerMessage: 'confirmed',
        saveAttemptId: 's1',
        saveState: LOADOUT_SAVE_STATE.CONFIRMED
      }),
    /require resultingConfirmedLoadoutId/i
  );

  assert.throws(
    () =>
      createLoadoutValidationResult({
        candidatePowerupIds: [],
        evaluatedAt: '2026-03-27T18:00:00.000Z',
        matchId: 'match-1',
        messageText: 'bad',
        participantId: '',
        validationId: 'v-participant-required',
        validationState: LOADOUT_VALIDATION_STATE.VALID
      }),
    /participantId is required/i
  );
  assert.throws(
    () =>
      createLoadoutValidationResult({
        candidatePowerupIds: 'powerup-double-down',
        evaluatedAt: '2026-03-27T18:00:00.000Z',
        matchId: 'match-1',
        messageText: 'bad',
        participantId: 'account:1',
        validationId: 'v-candidate-array',
        validationState: LOADOUT_VALIDATION_STATE.VALID
      }),
    /candidatePowerupIds must be an array/i
  );
  assert.throws(
    () =>
      createLoadoutValidationResult({
        candidatePowerupIds: [],
        evaluatedAt: '2026-03-27T18:00:00.000Z',
        invalidPowerupIds: 'powerup-double-down',
        matchId: 'match-1',
        messageText: 'bad',
        participantId: 'account:1',
        validationId: 'v-invalid-array',
        validationState: LOADOUT_VALIDATION_STATE.VALID
      }),
    /invalidPowerupIds must be an array/i
  );

  assert.throws(
    () =>
      createLoadoutValidationResult({
        candidatePowerupIds: ['powerup-double-down'],
        evaluatedAt: '2026-03-27T18:00:00.000Z',
        matchId: 'match-1',
        messageText: 'bad',
        participantId: 'account:1',
        validationId: 'v2',
        validationState: LOADOUT_VALIDATION_STATE.CONTAINS_MODE_INELIGIBLE
      }),
    /requires invalidPowerupIds/i
  );
  assert.throws(
    () =>
      createLoadoutValidationResult({
        candidatePowerupIds: ['powerup-double-down'],
        evaluatedAt: '2026-03-27T18:00:00.000Z',
        matchId: 'match-1',
        messageText: '',
        participantId: 'account:1',
        validationId: 'v3',
        validationState: LOADOUT_VALIDATION_STATE.VALID
      }),
    /messageText is required/i
  );
  assert.throws(
    () =>
      createLoadoutValidationResult({
        candidatePowerupIds: ['powerup-double-down'],
        evaluatedAt: '',
        matchId: 'match-1',
        messageText: 'ok',
        participantId: 'account:1',
        validationId: 'v4',
        validationState: LOADOUT_VALIDATION_STATE.VALID
      }),
    /evaluatedAt is required/i
  );

  assert.throws(
    () =>
      createMatchPowerupLoadout({
        loadoutId: '',
        matchId: 'match-1',
        participantId: 'account:1',
        selectedPowerupIds: []
      }),
    /loadoutId is required/i
  );
  assert.throws(
    () =>
      createMatchPowerupLoadout({
        loadoutId: 'l1',
        matchId: '',
        participantId: 'account:1',
        selectedPowerupIds: []
      }),
    /matchId is required/i
  );
  assert.throws(
    () =>
      createMatchPowerupLoadout({
        loadoutId: 'l1',
        matchId: 'match-1',
        participantId: '',
        selectedPowerupIds: []
      }),
    /participantId is required/i
  );

  assert.throws(
    () =>
      createMatchPowerupLoadout({
        loadoutId: 'l1',
        matchId: 'match-1',
        participantId: 'account:1',
        selectedPowerupIds: 'powerup-double-down'
      }),
    /selectedPowerupIds must be an array/i
  );
  assert.throws(
    () =>
      createMatchPowerupLoadout({
        loadoutId: 'l1',
        loadoutState: 'bad_state',
        matchId: 'match-1',
        participantId: 'account:1',
        selectedPowerupIds: []
      }),
    /loadoutState is invalid/i
  );
  assert.throws(
    () =>
      createMatchPowerupLoadout({
        loadoutId: 'l1',
        matchId: 'match-1',
        participantId: 'account:1',
        selectedPowerupIds: ['  ']
      }),
    /values must be non-empty strings/i
  );

  assert.throws(
    () =>
      createMatchStartLoadoutRecord({
        appliedLoadoutId: 'l1',
        matchId: '',
        messageText: 'msg',
        participantId: 'account:1',
        recordedAt: '2026-03-27T18:00:00.000Z',
        recordId: 'r2',
        startingLoadoutStatus: MATCH_START_LOADOUT_STATUS.LATEST_CONFIRMED
      }),
    /matchId is required/i
  );
  assert.throws(
    () =>
      createMatchStartLoadoutRecord({
        appliedLoadoutId: 'l1',
        matchId: 'match-1',
        messageText: 'msg',
        participantId: '',
        recordedAt: '2026-03-27T18:00:00.000Z',
        recordId: 'r2',
        startingLoadoutStatus: MATCH_START_LOADOUT_STATUS.LATEST_CONFIRMED
      }),
    /participantId is required/i
  );
  assert.throws(
    () =>
      createMatchStartLoadoutRecord({
        appliedLoadoutId: 'l1',
        matchId: 'match-1',
        messageText: 'msg',
        participantId: 'account:1',
        recordedAt: '2026-03-27T18:00:00.000Z',
        recordId: 'r2',
        startingLoadoutStatus: 'bad_status'
      }),
    /startingLoadoutStatus is invalid/i
  );

  assert.throws(
    () =>
      createMatchStartLoadoutRecord({
        appliedLoadoutId: 'l1',
        matchId: 'match-1',
        messageText: '',
        participantId: 'account:1',
        recordedAt: '2026-03-27T18:00:00.000Z',
        recordId: 'r2',
        startingLoadoutStatus: MATCH_START_LOADOUT_STATUS.LATEST_CONFIRMED
      }),
    /messageText is required/i
  );
  assert.throws(
    () =>
      createMatchStartLoadoutRecord({
        appliedLoadoutId: 'l1',
        matchId: 'match-1',
        messageText: 'msg',
        participantId: 'account:1',
        recordedAt: '',
        recordId: 'r2',
        startingLoadoutStatus: MATCH_START_LOADOUT_STATUS.LATEST_CONFIRMED
      }),
    /recordedAt is required/i
  );
  assert.throws(
    () =>
      createMatchStartLoadoutRecord({
        matchId: 'match-1',
        messageText: 'msg',
        participantId: 'account:1',
        recordedAt: '2026-03-27T18:00:00.000Z',
        recordId: 'r2',
        startingLoadoutStatus: MATCH_START_LOADOUT_STATUS.PRIOR_CONFIRMED_RETAINED
      }),
    /require appliedLoadoutId/i
  );

  assert.throws(
    () =>
      createPowerupCatalogOption({
        description: 'One sentence.',
        displayName: '',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-double-down'
      }),
    /displayName is required/i
  );
  assert.throws(
    () =>
      createPowerupCatalogOption({
        availabilityState: 'bad_state',
        description: 'One sentence.',
        displayName: 'Double Down',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-double-down'
      }),
    /availabilityState must be available or mode_ineligible/i
  );
  assert.throws(
    () =>
      createPowerupCatalogOption({
        availabilityState: POWERUP_AVAILABILITY_STATE.MODE_INELIGIBLE,
        description: 'Unavailable option.',
        displayName: 'Time Warp',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-time-warp',
        selectable: false
      }),
    /require an unavailabilityReason/i
  );

  assert.throws(
    () =>
      createPowerupCatalogOption({
        description: 'One sentence.',
        displayName: 'Double Down',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-double-down',
        selectable: false
      }),
    /available options must be selectable/i
  );
  assert.throws(
    () =>
      createPowerupCatalogOption({
        availabilityState: POWERUP_AVAILABILITY_STATE.MODE_INELIGIBLE,
        description: 'Unavailable in this mode.',
        displayName: 'Time Warp',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-time-warp',
        selectable: true,
        unavailabilityReason: 'Not allowed.'
      }),
    /must not be selectable/i
  );
  assert.throws(
    () =>
      createPowerupCatalogOption({
        description: 'One sentence.',
        displayName: 'Shield',
        lastEvaluatedAt: '',
        powerupId: 'powerup-shield'
      }),
    /lastEvaluatedAt is required/i
  );

  assert.throws(
    () =>
      createUpcomingMatchSetupSession({
        matchId: 'match-1',
        matchMode: '',
        participantId: 'account:1',
        participantRole: 'registered_user',
        selectionLimit: 2,
        updatedAt: '2026-03-27T18:00:00.000Z'
      }),
    /matchMode is required/i
  );
  assert.throws(
    () =>
      createUpcomingMatchSetupSession({
        matchId: 'match-1',
        matchMode: 'ranked',
        participantId: 'account:1',
        participantRole: 'registered_user',
        selectionLimit: -1,
        updatedAt: '2026-03-27T18:00:00.000Z'
      }),
    /selectionLimit must be a non-negative integer/i
  );
  assert.throws(
    () =>
      createUpcomingMatchSetupSession({
        matchId: 'match-1',
        matchMode: 'ranked',
        participantId: 'account:1',
        participantRole: 'registered_user',
        selectionLimit: 2,
        setupWindowState: 'invalid_state',
        updatedAt: '2026-03-27T18:00:00.000Z'
      }),
    /setupWindowState must be open, locked, or started/i
  );

  assert.throws(
    () =>
      createUpcomingMatchSetupSession({
        matchId: 'match-1',
        matchMode: 'ranked',
        participantId: 'account:1',
        participantRole: 'registered_user',
        selectionDataState: 'bad_state',
        selectionLimit: 2,
        updatedAt: '2026-03-27T18:00:00.000Z'
      }),
    /selectionDataState must be available or temporarily_unavailable/i
  );
  assert.throws(
    () =>
      createUpcomingMatchSetupSession({
        defaultAtMatchStartIfUnconfirmed: 'custom',
        matchId: 'match-1',
        matchMode: 'ranked',
        participantId: 'account:1',
        participantRole: 'registered_user',
        selectionLimit: 2,
        updatedAt: '2026-03-27T18:00:00.000Z'
      }),
    /must remain no_powerups/i
  );
  assert.throws(
    () =>
      createUpcomingMatchSetupSession({
        matchId: 'match-1',
        matchMode: 'ranked',
        participantId: 'account:1',
        participantRole: 'registered_user',
        selectionLimit: 2,
        updatedAt: ''
      }),
    /updatedAt is required/i
  );
});

test('UC-12 validation service covers locked, unavailable, over-limit, invalid-option, and valid branches', () => {
  const clock = createSteppingClock();
  const validationService = createPrematchPowerupLoadoutValidationService({ clock });
  const session = createUpcomingMatchSetupSession({
    matchId: 'match-1',
    matchMode: 'ranked',
    participantId: 'account:1',
    participantRole: 'registered_user',
    selectionLimit: 1,
    updatedAt: '2026-03-27T18:00:00.000Z'
  });
  const options = new Map([
    [
      'powerup-double-down',
      createPowerupCatalogOption({
        description: 'Valid one-sentence strategic description.',
        displayName: 'Double Down',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-double-down'
      })
    ]
  ]);

  const locked = validationService.validate({
    candidatePowerupIds: [],
    optionsByPowerupId: options,
    session: {
      ...session,
      setupWindowState: SETUP_WINDOW_STATE.LOCKED
    }
  });
  const unavailable = validationService.validate({
    candidatePowerupIds: [],
    optionsByPowerupId: options,
    session: {
      ...session,
      selectionDataState: SELECTION_DATA_STATE.TEMPORARILY_UNAVAILABLE
    }
  });
  const overLimit = validationService.validate({
    candidatePowerupIds: ['powerup-double-down', 'powerup-missing'],
    optionsByPowerupId: options,
    session
  });
  const invalidOption = validationService.validate({
    candidatePowerupIds: ['powerup-missing'],
    optionsByPowerupId: options,
    session
  });
  const valid = validationService.validate({
    candidatePowerupIds: ['powerup-double-down'],
    optionsByPowerupId: options,
    session
  });

  assert.equal(locked.validationState, LOADOUT_VALIDATION_STATE.SETUP_WINDOW_LOCKED);
  assert.equal(unavailable.validationState, LOADOUT_VALIDATION_STATE.SELECTION_DATA_UNAVAILABLE);
  assert.equal(overLimit.validationState, LOADOUT_VALIDATION_STATE.OVER_LIMIT);
  assert.equal(invalidOption.validationState, LOADOUT_VALIDATION_STATE.CONTAINS_MODE_INELIGIBLE);
  assert.equal(valid.validationState, LOADOUT_VALIDATION_STATE.VALID);
});

test('UC-12 save recovery covers immediate success, temporary retry success, manual retry required, lock failure, and non-temporary throw branches', async () => {
  const clock = createSteppingClock();
  const recoveryService = createPrematchPowerupSaveRecoveryService({ clock });

  const success = await recoveryService.recoverSave({
    isSetupWindowOpen: () => true,
    saveOnce: async () => ({
      confirmedLoadoutId: 'loadout-1'
    })
  });
  assert.equal(success.saveState, LOADOUT_SAVE_STATE.CONFIRMED);

  let attempts = 0;
  const recoveredOnRetry = await recoveryService.recoverSave({
    isSetupWindowOpen: () => true,
    saveOnce: async () => {
      attempts += 1;
      if (attempts === 1) {
        throw recoveryService.createTemporarySaveFailure();
      }

      return {
        confirmedLoadoutId: 'loadout-2'
      };
    }
  });
  assert.equal(recoveredOnRetry.saveState, LOADOUT_SAVE_STATE.CONFIRMED);
  assert.equal(recoveredOnRetry.automaticRetryCount, 1);

  const manualRetryRequired = await recoveryService.recoverSave({
    isSetupWindowOpen: () => true,
    saveOnce: async () => {
      throw recoveryService.createTemporarySaveFailure();
    }
  });
  assert.equal(manualRetryRequired.saveState, LOADOUT_SAVE_STATE.MANUAL_RETRY_REQUIRED);

  const lockedFailure = await recoveryService.recoverSave({
    isSetupWindowOpen: () => false,
    saveOnce: async () => {
      throw recoveryService.createTemporarySaveFailure();
    }
  });
  assert.equal(lockedFailure.saveState, LOADOUT_SAVE_STATE.FAILED_WINDOW_LOCKED);

  await assert.rejects(
    async () =>
      recoveryService.recoverSave({
        isSetupWindowOpen: () => true,
        saveOnce: async () => {
          throw new Error('non-temporary');
        }
      }),
    /non-temporary/i
  );

  let retryAttemptCount = 0;
  await assert.rejects(
    async () =>
      recoveryService.recoverSave({
        isSetupWindowOpen: () => true,
        saveOnce: async () => {
          retryAttemptCount += 1;
          if (retryAttemptCount === 1) {
            throw recoveryService.createTemporarySaveFailure();
          }

          throw new Error('retry-non-temporary');
        }
      }),
    /retry-non-temporary/i
  );

  let setupWindowChecks = 0;
  const lockAfterSecondTemporaryFailure = await recoveryService.recoverSave({
    isSetupWindowOpen: () => {
      setupWindowChecks += 1;
      return setupWindowChecks === 1;
    },
    saveOnce: async () => {
      throw recoveryService.createTemporarySaveFailure();
    }
  });
  assert.equal(lockAfterSecondTemporaryFailure.saveState, LOADOUT_SAVE_STATE.FAILED_WINDOW_LOCKED);
  assert.equal(lockAfterSecondTemporaryFailure.automaticRetryCount, 1);
});

test('UC-12 orchestration service handles missing sessions, deduplicated selections, locked outcomes, and no-loadout match start records', async () => {
  const clock = createSteppingClock();
  const validationService = createPrematchPowerupLoadoutValidationService({ clock });
  const recoveryService = createPrematchPowerupSaveRecoveryService({ clock });
  const assignmentService = createMatchStartLoadoutAssignmentService({ clock });
  const prematchService = createPrematchPowerupLoadoutService({
    clock,
    matchStartLoadoutAssignmentService: assignmentService,
    saveRecoveryService: recoveryService,
    validationService
  });

  const missingSelection = prematchService.getSelectionState({
    matchId: 'missing',
    participantId: 'account:missing'
  });
  assert.equal(missingSelection.httpStatus, 404);
  assert.equal(
    prematchService.setSetupWindowState({
      matchId: 'missing',
      participantId: 'account:missing',
      setupWindowState: 'open'
    }),
    null
  );
  assert.equal(
    assignmentService.getAssignment({ matchId: 'missing', participantId: 'account:missing' }),
    null
  );
  assert.equal(
    prematchService.recordMatchStartLoadoutAssignment({
      matchId: 'missing',
      participantId: 'account:missing'
    }),
    null
  );

  const session = createUpcomingMatchSetupSession({
    matchId: 'match-1',
    matchMode: 'ranked',
    participantId: 'account:1',
    participantRole: 'registered_user',
    selectionLimit: 2,
    updatedAt: '2026-03-27T18:00:00.000Z'
  });
  prematchService.seedSetupSession({
    powerupOptions: [
      createPowerupCatalogOption({
        description: 'Valid one-sentence strategic description.',
        displayName: 'Double Down',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-double-down'
      })
    ],
    session
  });

  const saved = await prematchService.saveLoadout({
    matchId: 'match-1',
    participantId: 'account:1',
    selectedPowerupIds: ['powerup-double-down', 'powerup-double-down', '']
  });
  assert.equal(saved.httpStatus, 200);
  assert.deepEqual(saved.body.selectedPowerupIds, ['powerup-double-down']);
  const selectionAfterSave = prematchService.getSelectionState({
    matchId: 'match-1',
    participantId: 'account:1'
  });
  assert.equal(
    selectionAfterSave.body.currentSavedLoadoutMessage,
    'The latest confirmed loadout is currently active.'
  );

  prematchService.setSetupWindowState({
    matchId: 'match-1',
    participantId: 'account:1',
    setupWindowState: 'locked'
  });
  const lockedSave = await prematchService.saveLoadout({
    matchId: 'match-1',
    participantId: 'account:1',
    selectedPowerupIds: []
  });
  assert.equal(lockedSave.httpStatus, 409);
  assert.equal(lockedSave.body.saveStatus, 'setup_window_locked');

  const freshSession = createUpcomingMatchSetupSession({
    matchId: 'match-2',
    matchMode: 'ranked',
    participantId: 'account:2',
    participantRole: 'registered_user',
    selectionLimit: 2,
    updatedAt: '2026-03-27T18:00:00.000Z'
  });
  prematchService.seedSetupSession({
    powerupOptions: [],
    session: freshSession
  });
  const noLoadoutRecord = prematchService.recordMatchStartLoadoutAssignment({
    matchId: 'match-2',
    participantId: 'account:2'
  });
  assert.equal(noLoadoutRecord.startingLoadoutStatus, MATCH_START_LOADOUT_STATUS.NO_LOADOUT);
});

test('UC-12 orchestration service records failed_window_locked attempts when recovery reports setup-window closure', async () => {
  const clock = createSteppingClock();
  const validationService = createPrematchPowerupLoadoutValidationService({ clock });
  const assignmentService = createMatchStartLoadoutAssignmentService({ clock });
  const prematchService = createPrematchPowerupLoadoutService({
    clock,
    matchStartLoadoutAssignmentService: assignmentService,
    saveRecoveryService: {
      createTemporarySaveFailure: () => {
        const error = new Error('not used');
        error.name = 'PREMATCH_SAVE_TEMPORARY_FAILURE';
        return error;
      },
      isSetupWindowOpen: () => true,
      recoverSave: async () => ({
        automaticRetryCount: 1,
        recoveredAt: '2026-03-27T18:00:00.100Z',
        resultingConfirmedLoadoutId: null,
        saveState: LOADOUT_SAVE_STATE.FAILED_WINDOW_LOCKED
      })
    },
    validationService
  });

  const session = createUpcomingMatchSetupSession({
    matchId: 'match-locked-during-save',
    matchMode: 'ranked',
    participantId: 'account:1',
    participantRole: 'registered_user',
    selectionLimit: 2,
    updatedAt: '2026-03-27T18:00:00.000Z'
  });
  prematchService.seedSetupSession({
    powerupOptions: [
      createPowerupCatalogOption({
        description: 'Valid one-sentence strategic description.',
        displayName: 'Double Down',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-double-down'
      })
    ],
    session
  });

  const response = await prematchService.saveLoadout({
    matchId: 'match-locked-during-save',
    participantId: 'account:1',
    selectedPowerupIds: ['powerup-double-down']
  });
  assert.equal(response.httpStatus, 409);
  assert.equal(response.body.saveStatus, 'setup_window_locked');

  const snapshot = prematchService.getDebugSnapshot({
    matchId: 'match-locked-during-save',
    participantId: 'account:1'
  });
  assert.equal(snapshot.saveAttempts.length, 1);
  assert.equal(snapshot.saveAttempts[0].saveState, LOADOUT_SAVE_STATE.FAILED_WINDOW_LOCKED);
  assert.match(snapshot.saveAttempts[0].playerMessage, /setup window locked/i);
});

test('UC-12 orchestration service returns missing-session and validation-locked save outcomes', async () => {
  const clock = createSteppingClock();
  const recoveryService = createPrematchPowerupSaveRecoveryService({ clock });
  const assignmentService = createMatchStartLoadoutAssignmentService({ clock });
  const prematchService = createPrematchPowerupLoadoutService({
    clock,
    matchStartLoadoutAssignmentService: assignmentService,
    saveRecoveryService: recoveryService,
    validationService: {
      validate() {
        return createLoadoutValidationResult({
          candidatePowerupIds: [],
          evaluatedAt: '2026-03-27T18:00:00.000Z',
          matchId: 'match-locked-by-validation',
          messageText: 'Window locked by authoritative validator.',
          participantId: 'account:1',
          validationId: 'validation-locked',
          validationState: LOADOUT_VALIDATION_STATE.SETUP_WINDOW_LOCKED
        });
      }
    }
  });

  const missing = await prematchService.saveLoadout({
    matchId: 'missing',
    participantId: 'account:missing',
    selectedPowerupIds: []
  });
  assert.equal(missing.httpStatus, 404);
  assert.equal(missing.body.errorCode, 'PREMATCH_LOADOUT_NOT_FOUND');

  const session = createUpcomingMatchSetupSession({
    matchId: 'match-locked-by-validation',
    matchMode: 'ranked',
    participantId: 'account:1',
    participantRole: 'registered_user',
    selectionLimit: 2,
    updatedAt: '2026-03-27T18:00:00.000Z'
  });
  prematchService.seedSetupSession({
    powerupOptions: [],
    session
  });

  const locked = await prematchService.saveLoadout({
    matchId: 'match-locked-by-validation',
    participantId: 'account:1',
    selectedPowerupIds: []
  });
  assert.equal(locked.httpStatus, 409);
  assert.equal(locked.body.saveStatus, 'setup_window_locked');
});

test('UC-12 orchestration service rejects non-array selectedPowerupIds payloads during save normalization', async () => {
  const clock = createSteppingClock();
  const recoveryService = createPrematchPowerupSaveRecoveryService({ clock });
  const assignmentService = createMatchStartLoadoutAssignmentService({ clock });
  const validationService = createPrematchPowerupLoadoutValidationService({ clock });
  const prematchService = createPrematchPowerupLoadoutService({
    clock,
    matchStartLoadoutAssignmentService: assignmentService,
    saveRecoveryService: recoveryService,
    validationService
  });

  prematchService.seedSetupSession({
    powerupOptions: [],
    session: createUpcomingMatchSetupSession({
      matchId: 'match-non-array-selection',
      matchMode: 'ranked',
      participantId: 'account:1',
      participantRole: 'registered_user',
      selectionLimit: 2,
      updatedAt: '2026-03-27T18:00:00.000Z'
    })
  });

  await assert.rejects(
    () =>
      prematchService.saveLoadout({
        matchId: 'match-non-array-selection',
        participantId: 'account:1',
        selectedPowerupIds: null
      }),
    /selectedPowerupIds must be an array/i
  );
});

test('UC-12 orchestration service falls back to empty option catalogs after interrupted session seeding', async () => {
  const clock = createSteppingClock();
  const validationService = createPrematchPowerupLoadoutValidationService({ clock });
  const recoveryService = createPrematchPowerupSaveRecoveryService({ clock });
  const assignmentService = createMatchStartLoadoutAssignmentService({ clock });
  const prematchService = createPrematchPowerupLoadoutService({
    clock,
    matchStartLoadoutAssignmentService: assignmentService,
    saveRecoveryService: recoveryService,
    validationService
  });

  const session = createUpcomingMatchSetupSession({
    matchId: 'match-interrupted-seed',
    matchMode: 'ranked',
    participantId: 'account:1',
    participantRole: 'registered_user',
    selectionLimit: 2,
    updatedAt: '2026-03-27T18:00:00.000Z'
  });

  assert.throws(
    () =>
      prematchService.seedSetupSession({
        powerupOptions: null,
        session
      }),
    TypeError
  );
  assert.equal(
    prematchService.hasSetupSession({
      matchId: 'match-interrupted-seed',
      participantId: 'account:1'
    }),
    true
  );

  const selectionState = prematchService.getSelectionState({
    matchId: 'match-interrupted-seed',
    participantId: 'account:1'
  });
  assert.equal(selectionState.httpStatus, 200);
  assert.equal(selectionState.body.currentConfirmedLoadout, null);
  assert.deepEqual(selectionState.body.powerupOptions, []);

  const saveResult = await prematchService.saveLoadout({
    matchId: 'match-interrupted-seed',
    participantId: 'account:1',
    selectedPowerupIds: []
  });
  assert.equal(saveResult.httpStatus, 200);
  assert.equal(saveResult.body.isIntentionalEmpty, true);
});

test('UC-12 orchestration service propagates pending-retry source ids to match-start assignment and exposes missing snapshots safely', async () => {
  const clock = createSteppingClock();
  const assignmentService = createMatchStartLoadoutAssignmentService({ clock });
  const validationService = createPrematchPowerupLoadoutValidationService({ clock });
  const prematchService = createPrematchPowerupLoadoutService({
    clock,
    matchStartLoadoutAssignmentService: assignmentService,
    saveRecoveryService: {
      createTemporarySaveFailure: () => {
        const error = new Error('not used');
        error.name = 'PREMATCH_SAVE_TEMPORARY_FAILURE';
        return error;
      },
      isSetupWindowOpen: () => true,
      recoverSave: async () => ({
        automaticRetryCount: 1,
        recoveredAt: '2026-03-27T18:00:00.100Z',
        resultingConfirmedLoadoutId: null,
        saveState: LOADOUT_SAVE_STATE.MANUAL_RETRY_REQUIRED
      })
    },
    validationService
  });

  const missingSnapshot = prematchService.getDebugSnapshot({
    matchId: 'missing',
    participantId: 'account:missing'
  });
  assert.deepEqual(missingSnapshot.saveAttempts, []);
  assert.equal(missingSnapshot.session, null);

  const currentConfirmedLoadout = createMatchPowerupLoadout({
    confirmedAt: '2026-03-27T18:00:00.000Z',
    loadoutId: 'confirmed-loadout-1',
    loadoutState: 'confirmed',
    matchId: 'match-manual-retry',
    participantId: 'account:1',
    selectedPowerupIds: ['powerup-double-down']
  });
  prematchService.seedSetupSession({
    currentConfirmedLoadout,
    powerupOptions: [
      createPowerupCatalogOption({
        description: 'Valid one-sentence strategic description.',
        displayName: 'Double Down',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-double-down'
      })
    ],
    session: createUpcomingMatchSetupSession({
      currentConfirmedLoadoutId: 'confirmed-loadout-1',
      matchId: 'match-manual-retry',
      matchMode: 'ranked',
      participantId: 'account:1',
      participantRole: 'registered_user',
      selectionLimit: 2,
      updatedAt: '2026-03-27T18:00:00.000Z'
    })
  });

  const retryResponse = await prematchService.saveLoadout({
    matchId: 'match-manual-retry',
    participantId: 'account:1',
    selectedPowerupIds: ['powerup-double-down']
  });
  assert.equal(retryResponse.httpStatus, 503);
  assert.equal(retryResponse.body.saveStatus, 'manual_retry_required');

  const assignmentRecord = prematchService.recordMatchStartLoadoutAssignment({
    matchId: 'match-manual-retry',
    participantId: 'account:1'
  });
  assert.equal(
    assignmentRecord.startingLoadoutStatus,
    MATCH_START_LOADOUT_STATUS.PRIOR_CONFIRMED_RETAINED
  );
  assert.match(assignmentRecord.sourceSaveAttemptId, /^save-attempt-/u);
});

test('UC-12 orchestration service treats undefined setup-window state as locked during recovery checks', async () => {
  const clock = createSteppingClock();
  const validationService = createPrematchPowerupLoadoutValidationService({ clock });
  const assignmentService = createMatchStartLoadoutAssignmentService({ clock });
  let sessionReference = null;
  const prematchService = createPrematchPowerupLoadoutService({
    clock,
    matchStartLoadoutAssignmentService: assignmentService,
    saveRecoveryService: {
      createTemporarySaveFailure: () => {
        const error = new Error('not used');
        error.name = 'PREMATCH_SAVE_TEMPORARY_FAILURE';
        return error;
      },
      isSetupWindowOpen: (setupWindowState) => setupWindowState === SETUP_WINDOW_STATE.OPEN,
      recoverSave: async ({ isSetupWindowOpen }) => {
        sessionReference.setupWindowState = undefined;
        assert.equal(isSetupWindowOpen(), false);
        return {
          automaticRetryCount: 0,
          recoveredAt: '2026-03-27T18:00:00.100Z',
          resultingConfirmedLoadoutId: null,
          saveState: LOADOUT_SAVE_STATE.FAILED_WINDOW_LOCKED
        };
      }
    },
    validationService
  });

  prematchService.seedSetupSession({
    powerupOptions: [
      createPowerupCatalogOption({
        description: 'Valid one-sentence strategic description.',
        displayName: 'Double Down',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-double-down'
      })
    ],
    session: createUpcomingMatchSetupSession({
      matchId: 'match-window-state-fallback',
      matchMode: 'ranked',
      participantId: 'account:1',
      participantRole: 'registered_user',
      selectionLimit: 2,
      setupWindowState: SETUP_WINDOW_STATE.OPEN,
      updatedAt: '2026-03-27T18:00:00.000Z'
    })
  });
  sessionReference = prematchService.getDebugSnapshot({
    matchId: 'match-window-state-fallback',
    participantId: 'account:1'
  }).session;
  assert.ok(sessionReference);

  const saveResponse = await prematchService.saveLoadout({
    matchId: 'match-window-state-fallback',
    participantId: 'account:1',
    selectedPowerupIds: ['powerup-double-down']
  });
  assert.equal(saveResponse.httpStatus, 409);
  assert.equal(saveResponse.body.saveStatus, 'setup_window_locked');
});

test('UC-12 orchestration service reuses retry source ids across manual retries and locked outcomes', async () => {
  const clock = createSteppingClock();
  const validationService = createPrematchPowerupLoadoutValidationService({ clock });
  const assignmentService = createMatchStartLoadoutAssignmentService({ clock });
  let recoveryCallCount = 0;
  const prematchService = createPrematchPowerupLoadoutService({
    clock,
    matchStartLoadoutAssignmentService: assignmentService,
    saveRecoveryService: {
      createTemporarySaveFailure: () => {
        const error = new Error('not used');
        error.name = 'PREMATCH_SAVE_TEMPORARY_FAILURE';
        return error;
      },
      isSetupWindowOpen: () => true,
      recoverSave: async () => {
        recoveryCallCount += 1;
        if (recoveryCallCount <= 2) {
          return {
            automaticRetryCount: 1,
            recoveredAt: '2026-03-27T18:00:00.100Z',
            resultingConfirmedLoadoutId: null,
            saveState: LOADOUT_SAVE_STATE.MANUAL_RETRY_REQUIRED
          };
        }

        return {
          automaticRetryCount: 1,
          recoveredAt: '2026-03-27T18:00:00.200Z',
          resultingConfirmedLoadoutId: null,
          saveState: LOADOUT_SAVE_STATE.FAILED_WINDOW_LOCKED
        };
      }
    },
    validationService
  });

  const currentConfirmedLoadout = createMatchPowerupLoadout({
    confirmedAt: '2026-03-27T18:00:00.000Z',
    loadoutId: 'confirmed-loadout-2',
    loadoutState: 'confirmed',
    matchId: 'match-retry-source',
    participantId: 'account:1',
    selectedPowerupIds: ['powerup-double-down']
  });
  prematchService.seedSetupSession({
    currentConfirmedLoadout,
    powerupOptions: [
      createPowerupCatalogOption({
        description: 'Valid one-sentence strategic description.',
        displayName: 'Double Down',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-double-down'
      })
    ],
    session: createUpcomingMatchSetupSession({
      currentConfirmedLoadoutId: 'confirmed-loadout-2',
      matchId: 'match-retry-source',
      matchMode: 'ranked',
      participantId: 'account:1',
      participantRole: 'registered_user',
      selectionLimit: 2,
      updatedAt: '2026-03-27T18:00:00.000Z'
    })
  });

  const firstManual = await prematchService.saveLoadout({
    matchId: 'match-retry-source',
    participantId: 'account:1',
    selectedPowerupIds: ['powerup-double-down']
  });
  assert.equal(firstManual.httpStatus, 503);
  const snapshotAfterFirstManual = prematchService.getDebugSnapshot({
    matchId: 'match-retry-source',
    participantId: 'account:1'
  });
  const firstAttemptId = snapshotAfterFirstManual.saveAttempts[0].saveAttemptId;

  const secondManual = await prematchService.saveLoadout({
    matchId: 'match-retry-source',
    participantId: 'account:1',
    selectedPowerupIds: ['powerup-double-down']
  });
  assert.equal(secondManual.httpStatus, 503);
  const snapshotAfterSecondManual = prematchService.getDebugSnapshot({
    matchId: 'match-retry-source',
    participantId: 'account:1'
  });
  assert.equal(snapshotAfterSecondManual.saveAttempts[1].retrySourceAttemptId, firstAttemptId);
  const secondAttemptId = snapshotAfterSecondManual.saveAttempts[1].saveAttemptId;

  const locked = await prematchService.saveLoadout({
    matchId: 'match-retry-source',
    participantId: 'account:1',
    selectedPowerupIds: ['powerup-double-down']
  });
  assert.equal(locked.httpStatus, 409);
  assert.equal(locked.body.saveStatus, 'setup_window_locked');
  const snapshotAfterLocked = prematchService.getDebugSnapshot({
    matchId: 'match-retry-source',
    participantId: 'account:1'
  });
  assert.equal(snapshotAfterLocked.saveAttempts[2].priorConfirmedLoadoutId, 'confirmed-loadout-2');
  assert.equal(snapshotAfterLocked.saveAttempts[2].retrySourceAttemptId, secondAttemptId);
});

test('UC-12 orchestration confirmed responses use selection-count fallback when persistence layer returns no confirmed loadout view', async () => {
  const clock = createSteppingClock();
  const validationService = createPrematchPowerupLoadoutValidationService({ clock });
  const assignmentService = createMatchStartLoadoutAssignmentService({ clock });
  const prematchService = createPrematchPowerupLoadoutService({
    clock,
    matchStartLoadoutAssignmentService: assignmentService,
    saveRecoveryService: {
      createTemporarySaveFailure: () => {
        const error = new Error('not used');
        error.name = 'PREMATCH_SAVE_TEMPORARY_FAILURE';
        return error;
      },
      isSetupWindowOpen: () => true,
      recoverSave: async () => ({
        automaticRetryCount: 0,
        recoveredAt: '2026-03-27T18:00:00.100Z',
        resultingConfirmedLoadoutId: 'external-confirmed-loadout',
        saveState: LOADOUT_SAVE_STATE.CONFIRMED
      })
    },
    validationService
  });

  prematchService.seedSetupSession({
    powerupOptions: [
      createPowerupCatalogOption({
        description: 'Valid one-sentence strategic description.',
        displayName: 'Double Down',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-double-down'
      }),
      createPowerupCatalogOption({
        description: 'Valid one-sentence fallback utility.',
        displayName: 'Shield',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-shield'
      })
    ],
    session: createUpcomingMatchSetupSession({
      matchId: 'match-confirmed-fallback',
      matchMode: 'ranked',
      participantId: 'account:1',
      participantRole: 'registered_user',
      selectionLimit: 2,
      updatedAt: '2026-03-27T18:00:00.000Z'
    })
  });

  const response = await prematchService.saveLoadout({
    matchId: 'match-confirmed-fallback',
    participantId: 'account:1',
    selectedPowerupIds: ['powerup-double-down', 'powerup-shield']
  });
  assert.equal(response.httpStatus, 200);
  assert.equal(response.body.selectionCount, 2);
});

test('UC-12 orchestration service supersedes prior confirmed loadouts even when prior confirmedAt is null', async () => {
  const clock = createSteppingClock();
  const validationService = createPrematchPowerupLoadoutValidationService({ clock });
  const recoveryService = createPrematchPowerupSaveRecoveryService({ clock });
  const assignmentService = createMatchStartLoadoutAssignmentService({ clock });
  const prematchService = createPrematchPowerupLoadoutService({
    clock,
    matchStartLoadoutAssignmentService: assignmentService,
    saveRecoveryService: recoveryService,
    validationService
  });

  const priorConfirmedLoadoutWithoutTimestamp = createMatchPowerupLoadout({
    loadoutId: 'prior-confirmed-no-timestamp',
    loadoutState: 'confirmed',
    matchId: 'match-supersede-null-confirmedAt',
    participantId: 'account:1',
    selectedPowerupIds: ['powerup-double-down']
  });
  prematchService.seedSetupSession({
    currentConfirmedLoadout: priorConfirmedLoadoutWithoutTimestamp,
    powerupOptions: [
      createPowerupCatalogOption({
        description: 'Valid one-sentence strategic description.',
        displayName: 'Double Down',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-double-down'
      }),
      createPowerupCatalogOption({
        description: 'Valid one-sentence fallback utility.',
        displayName: 'Shield',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-shield'
      })
    ],
    session: createUpcomingMatchSetupSession({
      currentConfirmedLoadoutId: 'prior-confirmed-no-timestamp',
      matchId: 'match-supersede-null-confirmedAt',
      matchMode: 'ranked',
      participantId: 'account:1',
      participantRole: 'registered_user',
      selectionLimit: 2,
      updatedAt: '2026-03-27T18:00:00.000Z'
    })
  });

  const response = await prematchService.saveLoadout({
    matchId: 'match-supersede-null-confirmedAt',
    participantId: 'account:1',
    selectedPowerupIds: ['powerup-shield']
  });
  assert.equal(response.httpStatus, 200);
  assert.equal(response.body.replacedPreviousLoadout, true);

  const snapshot = prematchService.getDebugSnapshot({
    matchId: 'match-supersede-null-confirmedAt',
    participantId: 'account:1'
  });
  assert.equal(snapshot.saveAttempts[0].priorConfirmedLoadoutId, 'prior-confirmed-no-timestamp');
  assert.ok(snapshot.currentConfirmedLoadout?.confirmedAt);
});

test('UC-12 orchestration service updates option availability for missing sessions and mode-ineligible reason variants', () => {
  const clock = createSteppingClock();
  const validationService = createPrematchPowerupLoadoutValidationService({ clock });
  const recoveryService = createPrematchPowerupSaveRecoveryService({ clock });
  const assignmentService = createMatchStartLoadoutAssignmentService({ clock });
  const prematchService = createPrematchPowerupLoadoutService({
    clock,
    matchStartLoadoutAssignmentService: assignmentService,
    saveRecoveryService: recoveryService,
    validationService
  });

  prematchService.setOptionAvailability({
    availabilityState: POWERUP_AVAILABILITY_STATE.MODE_INELIGIBLE,
    matchId: 'missing-option-session',
    participantId: 'account:missing',
    powerupId: 'powerup-double-down'
  });
  assert.equal(
    prematchService.hasSetupSession({
      matchId: 'missing-option-session',
      participantId: 'account:missing'
    }),
    false
  );

  prematchService.seedSetupSession({
    powerupOptions: [
      createPowerupCatalogOption({
        description: 'Valid one-sentence strategic description.',
        displayName: 'Double Down',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-double-down'
      })
    ],
    session: createUpcomingMatchSetupSession({
      matchId: 'match-option-availability',
      matchMode: 'ranked',
      participantId: 'account:1',
      participantRole: 'registered_user',
      selectionLimit: 2,
      updatedAt: '2026-03-27T18:00:00.000Z'
    })
  });

  prematchService.setOptionAvailability({
    availabilityState: POWERUP_AVAILABILITY_STATE.MODE_INELIGIBLE,
    matchId: 'match-option-availability',
    participantId: 'account:1',
    powerupId: 'powerup-double-down'
  });
  let selectionState = prematchService.getSelectionState({
    matchId: 'match-option-availability',
    participantId: 'account:1'
  });
  assert.equal(selectionState.body.powerupOptions[0].selectable, false);
  assert.equal(
    selectionState.body.powerupOptions[0].unavailabilityReason,
    'Unavailable for this match mode.'
  );

  prematchService.setOptionAvailability({
    availabilityState: POWERUP_AVAILABILITY_STATE.MODE_INELIGIBLE,
    matchId: 'match-option-availability',
    participantId: 'account:1',
    powerupId: 'powerup-double-down',
    unavailabilityReason: 'Powerup disabled for this playlist.'
  });
  selectionState = prematchService.getSelectionState({
    matchId: 'match-option-availability',
    participantId: 'account:1'
  });
  assert.equal(
    selectionState.body.powerupOptions[0].unavailabilityReason,
    'Powerup disabled for this playlist.'
  );

  prematchService.setOptionAvailability({
    availabilityState: POWERUP_AVAILABILITY_STATE.AVAILABLE,
    matchId: 'match-option-availability',
    participantId: 'account:1',
    powerupId: 'powerup-double-down',
    unavailabilityReason: 'ignored when available'
  });
  selectionState = prematchService.getSelectionState({
    matchId: 'match-option-availability',
    participantId: 'account:1'
  });
  assert.equal(selectionState.body.powerupOptions[0].selectable, true);
  assert.equal(selectionState.body.powerupOptions[0].unavailabilityReason, null);
});

test('UC-12 orchestration service treats dangling currentConfirmedLoadoutId values as no confirmed loadout', () => {
  const clock = createSteppingClock();
  const validationService = createPrematchPowerupLoadoutValidationService({ clock });
  const recoveryService = createPrematchPowerupSaveRecoveryService({ clock });
  const assignmentService = createMatchStartLoadoutAssignmentService({ clock });
  const prematchService = createPrematchPowerupLoadoutService({
    clock,
    matchStartLoadoutAssignmentService: assignmentService,
    saveRecoveryService: recoveryService,
    validationService
  });

  prematchService.seedSetupSession({
    powerupOptions: [
      createPowerupCatalogOption({
        description: 'Valid one-sentence strategic description.',
        displayName: 'Double Down',
        lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
        powerupId: 'powerup-double-down'
      })
    ],
    session: createUpcomingMatchSetupSession({
      currentConfirmedLoadoutId: 'missing-loadout-id',
      matchId: 'match-dangling-loadout-id',
      matchMode: 'ranked',
      participantId: 'account:1',
      participantRole: 'registered_user',
      selectionLimit: 2,
      updatedAt: '2026-03-27T18:00:00.000Z'
    })
  });

  const selectionState = prematchService.getSelectionState({
    matchId: 'match-dangling-loadout-id',
    participantId: 'account:1'
  });
  assert.equal(selectionState.httpStatus, 200);
  assert.equal(selectionState.body.currentConfirmedLoadout, null);
  assert.equal(selectionState.body.currentSavedLoadoutMessage, 'No loadout is currently saved.');
});

test('UC-12 ensureSetupSession supports zero selection limits by seeding an intentionally empty starter default', () => {
  const clock = createSteppingClock();
  const validationService = createPrematchPowerupLoadoutValidationService({ clock });
  const recoveryService = createPrematchPowerupSaveRecoveryService({ clock });
  const assignmentService = createMatchStartLoadoutAssignmentService({ clock });
  const prematchService = createPrematchPowerupLoadoutService({
    clock,
    matchStartLoadoutAssignmentService: assignmentService,
    saveRecoveryService: recoveryService,
    validationService
  });

  prematchService.ensureSetupSession({
    matchId: 'match-zero-selection',
    participantId: 'account:zero',
    participantRole: 'registered_user',
    selectionLimit: 0
  });

  const snapshot = prematchService.getDebugSnapshot({
    matchId: 'match-zero-selection',
    participantId: 'account:zero'
  });
  assert.equal(snapshot.session?.selectionLimit, 0);
  assert.deepEqual(snapshot.currentConfirmedLoadout?.selectedPowerupIds, []);
  assert.equal(snapshot.currentConfirmedLoadout?.selectionCount, 0);
});

test('UC-12 ensureSetupSession falls back to default option blueprints and selection limit for invalid inputs', () => {
  const clock = createSteppingClock();
  const validationService = createPrematchPowerupLoadoutValidationService({ clock });
  const recoveryService = createPrematchPowerupSaveRecoveryService({ clock });
  const assignmentService = createMatchStartLoadoutAssignmentService({ clock });
  const prematchService = createPrematchPowerupLoadoutService({
    clock,
    matchStartLoadoutAssignmentService: assignmentService,
    saveRecoveryService: recoveryService,
    validationService
  });

  const createdSession = prematchService.ensureSetupSession({
    matchId: 'match-default-fallbacks',
    participantId: 'account:fallback',
    participantRole: 'registered_user',
    powerupOptionBlueprints: [
      {
        description: 'Valid description.',
        displayName: '',
        powerupId: 'custom-empty-name'
      },
      {
        description: '',
        displayName: 'Missing Description',
        powerupId: 'custom-empty-description'
      },
      {
        description: 'Valid description.',
        displayName: 'Missing Id',
        powerupId: '  '
      }
    ],
    selectionLimit: 'not-an-integer'
  });

  assert.equal(createdSession.selectionLimit, 2);
  const selectionState = prematchService.getSelectionState({
    matchId: 'match-default-fallbacks',
    participantId: 'account:fallback'
  });
  assert.equal(selectionState.httpStatus, 200);
  assert.equal(selectionState.body.powerupOptions.length, 3);
  assert.deepEqual(
    selectionState.body.powerupOptions.map((option) => option.powerupId),
    ['powerup-double-down', 'powerup-shield', 'powerup-time-warp']
  );

  const snapshot = prematchService.getDebugSnapshot({
    matchId: 'match-default-fallbacks',
    participantId: 'account:fallback'
  });
  assert.deepEqual(snapshot.currentConfirmedLoadout?.selectedPowerupIds, ['powerup-double-down']);
  assert.equal(snapshot.currentConfirmedLoadout?.selectionCount, 1);
});

test('UC-12 ensureSetupSession returns null when invoked with a custom receiver that does not seed state', () => {
  const clock = createSteppingClock();
  const validationService = createPrematchPowerupLoadoutValidationService({ clock });
  const recoveryService = createPrematchPowerupSaveRecoveryService({ clock });
  const assignmentService = createMatchStartLoadoutAssignmentService({ clock });
  const prematchService = createPrematchPowerupLoadoutService({
    clock,
    matchStartLoadoutAssignmentService: assignmentService,
    saveRecoveryService: recoveryService,
    validationService
  });

  const detachedEnsureSetupSession = prematchService.ensureSetupSession;
  const result = detachedEnsureSetupSession.call(
    {
      seedSetupSession() {}
    },
    {
      matchId: 'match-missing-seed-state',
      participantId: 'account:missing-seed',
      participantRole: 'registered_user'
    }
  );

  assert.equal(result, null);
});
