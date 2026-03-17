/* Purpose: Seed reusable UC-36 validation and metadata scenarios for root-level contract and integration tests. */
import {
  createSubmissionPayload as createUc35SubmissionPayload,
  createUc35Harness
} from './uc35-test-harness.js';

const CURRENT_PLAYER_ID = '8478402';
const SUBMITTED_CANONICAL_PLAYER_ID = '8477934';

/**
 * Create one qualifying metadata candidate with optional overrides.
 * @param {Partial<{
 *   qualifies: boolean,
 *   supportingGameId: string,
 *   supportingGameType: 'playoff' | 'regular_season' | undefined,
 *   supportingSeasonLabel: string | undefined,
 *   supportingTeamId: string | undefined
 * }>} overrides
 */
export function createMetadataCandidate(overrides = {}) {
  return {
    qualifies: 'qualifies' in overrides ? overrides.qualifies : true,
    supportingGameId: 'supportingGameId' in overrides ? overrides.supportingGameId : '2025021042',
    supportingGameType:
      'supportingGameType' in overrides ? overrides.supportingGameType : 'regular_season',
    supportingSeasonLabel:
      'supportingSeasonLabel' in overrides ? overrides.supportingSeasonLabel : '2025-2026',
    supportingTeamId: 'supportingTeamId' in overrides ? overrides.supportingTeamId : '22'
  };
}

export function createAlternateMetadataCandidates() {
  return [
    createMetadataCandidate(),
    createMetadataCandidate({
      supportingGameId: '2024022042',
      supportingGameType: 'playoff',
      supportingSeasonLabel: '2024-2025'
    }),
    createMetadataCandidate({
      supportingGameId: '2023023042',
      supportingSeasonLabel: '2023-2024',
      supportingTeamId: '10'
    })
  ];
}

/**
 * Create a qualifying incomplete-metadata scenario.
 * @param {'game_type' | 'season' | 'team' | 'multiple'} mode
 */
export function createIncompleteMetadataCandidates(mode = 'season') {
  if (mode === 'team') {
    return [
      createMetadataCandidate({
        supportingGameId: '2025021998',
        supportingTeamId: undefined
      })
    ];
  }

  if (mode === 'game_type') {
    return [
      createMetadataCandidate({
        supportingGameId: '2025021997',
        supportingGameType: undefined
      })
    ];
  }

  if (mode === 'multiple') {
    return [
      createMetadataCandidate({
        supportingGameId: '2025021996',
        supportingGameType: undefined,
        supportingSeasonLabel: undefined
      })
    ];
  }

  return [
    createMetadataCandidate({
      supportingGameId: '2025021999',
      supportingSeasonLabel: undefined
    })
  ];
}

export function createSubmissionPayload(overrides = {}) {
  return createUc35SubmissionPayload(overrides);
}

export async function createUc36Harness({ evidenceCandidates = null, useGuestSubmitter = false } = {}) {
  const harness = await createUc35Harness({ useGuestSubmitter });
  const setEvidenceCandidates = (
    candidates,
    { currentPlayerId, submittedCanonicalPlayerId = SUBMITTED_CANONICAL_PLAYER_ID } = {}
  ) => {
    const activeCurrentPlayerId =
      currentPlayerId ??
      harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId)?.currentPlayerId ??
      CURRENT_PLAYER_ID;

    harness.context.validation.services.nhlEvidenceLookupService.setEvidenceOverride({
      candidates,
      currentPlayerId: activeCurrentPlayerId,
      submittedCanonicalPlayerId
    });
  };

  if (evidenceCandidates !== null) {
    setEvidenceCandidates(evidenceCandidates);
  }

  return {
    ...harness,
    setEvidenceCandidates
  };
}
