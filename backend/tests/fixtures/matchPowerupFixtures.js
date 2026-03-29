/* Purpose: Provide deterministic UC-13 match powerup fixture builders for contract, integration, and acceptance tests. */

/**
 * Create one in-match powerup fixture definition.
 * @param {Partial<{
 *   conflictGroup: string | null,
 *   customTimingWindowOpen: boolean,
 *   displayName: string,
 *   effectSummary: string,
 *   powerupId: string,
 *   remainingUses: number,
 *   requiresGraphValidation: boolean,
 *   requiresTarget: boolean,
 *   timingWindowType: 'custom_powerup_window' | 'default_active_turn',
 *   validTargetParticipantIds: string[] | null
 * }>} overrides
 */
export function createMatchPowerupOptionFixture(overrides = {}) {
  return {
    conflictGroup: null,
    customTimingWindowOpen: false,
    displayName: 'Momentum Boost',
    effectSummary: 'Momentum increased for the requesting participant.',
    powerupId: 'powerup-momentum',
    remainingUses: 1,
    requiresGraphValidation: false,
    requiresTarget: false,
    timingWindowType: 'default_active_turn',
    validTargetParticipantIds: null,
    ...overrides
  };
}

/**
 * Create one baseline UC-13 seeded match fixture with registered and guest participants.
 * @param {{
 *   guestParticipantId: string,
 *   matchId: string,
 *   registeredParticipantId: string
 * }} options
 */
export function createUc13MatchFixture({
  guestParticipantId,
  matchId,
  registeredParticipantId
}) {
  return {
    currentTurnOwnerParticipantId: registeredParticipantId,
    matchId,
    matchStateAllowsPowerups: true,
    participants: [registeredParticipantId, guestParticipantId],
    powerupsByParticipant: {
      [registeredParticipantId]: [
        createMatchPowerupOptionFixture({
          displayName: 'Momentum Boost',
          effectSummary: 'Momentum increased for the requesting participant.',
          powerupId: 'powerup-momentum',
          remainingUses: 1,
          requiresTarget: false
        }),
        createMatchPowerupOptionFixture({
          displayName: 'Target Lock',
          effectSummary: 'The selected target is locked for the next turn.',
          powerupId: 'powerup-target-lock',
          remainingUses: 1,
          requiresTarget: true,
          validTargetParticipantIds: [guestParticipantId]
        }),
        createMatchPowerupOptionFixture({
          displayName: 'Graph Lens',
          effectSummary: 'Graph-sensitive validation is applied to the selected target.',
          powerupId: 'powerup-graph-lens',
          remainingUses: 1,
          requiresGraphValidation: true,
          requiresTarget: true,
          validTargetParticipantIds: [guestParticipantId]
        }),
        createMatchPowerupOptionFixture({
          displayName: 'Empty Charge',
          effectSummary: 'This powerup has no uses and should always reject.',
          powerupId: 'powerup-empty',
          remainingUses: 0,
          requiresTarget: false
        }),
        createMatchPowerupOptionFixture({
          conflictGroup: 'shared-conflict-window',
          displayName: 'Priority Burst',
          effectSummary: 'Only the first valid request in the conflict window is accepted.',
          powerupId: 'powerup-priority-burst',
          remainingUses: 3,
          requiresTarget: false
        })
      ],
      [guestParticipantId]: [
        createMatchPowerupOptionFixture({
          displayName: 'Guest Shield',
          effectSummary: 'The guest participant receives temporary shielding.',
          powerupId: 'powerup-guest-shield',
          remainingUses: 1,
          requiresTarget: false
        })
      ]
    },
    state: {
      boardState: 'in_progress',
      lastPowerupActivation: null
    },
    stateVersion: 0,
    turnTimerRemainingMs: 45000
  };
}
