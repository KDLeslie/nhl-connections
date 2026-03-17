/* Purpose: Persist one deterministic evidence reference for every accepted UC-35 submission. */
import { randomUUID } from 'node:crypto';

const TEAM_DISPLAY_NAMES = Object.freeze({
  '10': 'Toronto Maple Leafs',
  '22': 'Edmonton Oilers',
  '52': 'Winnipeg Jets'
});

function cloneReference(reference) {
  return reference ? { ...reference } : null;
}

function sortEvidenceCandidates(left, right) {
  return [
    (left.supportingTeamId ?? '').localeCompare(right.supportingTeamId ?? ''),
    (left.supportingSeasonLabel ?? '').localeCompare(right.supportingSeasonLabel ?? ''),
    (left.supportingGameType ?? '').localeCompare(right.supportingGameType ?? ''),
    (left.supportingGameId ?? '').localeCompare(right.supportingGameId ?? '')
  ].find((comparison) => comparison !== 0) ?? 0;
}

export { sortEvidenceCandidates };

/**
 * Create the evidence-reference persistence service.
 * @param {{ clock: { now: () => Date } }} options
 */
export function createValidationEvidenceService({ clock }) {
  const evidenceReferences = new Map();

  return {
    findBySubmissionId(submissionId) {
      return cloneReference(evidenceReferences.get(submissionId) ?? null);
    },
    getTeamDisplayName(teamId) {
      return TEAM_DISPLAY_NAMES[teamId] ?? null;
    },
    listEvidenceReferences() {
      return [...evidenceReferences.values()].map(cloneReference);
    },
    recordAcceptedEvidence({
      acceptedPlayerId,
      currentPlayerId,
      qualifyingCandidates,
      submissionId
    }) {
      const selectedCandidate = [...qualifyingCandidates].sort(sortEvidenceCandidates)[0];
      const reference = {
        acceptedPlayerId,
        currentPlayerId,
        evidenceReferenceId: randomUUID(),
        evidenceSource: 'derived_from_nhl_game_records',
        gameType: selectedCandidate.supportingGameType,
        recordedAt: clock.now().toISOString(),
        seasonLabel: selectedCandidate.supportingSeasonLabel,
        submissionId,
        teamDisplayName: this.getTeamDisplayName(selectedCandidate.supportingTeamId),
        teamId: selectedCandidate.supportingTeamId
      };

      evidenceReferences.set(submissionId, reference);
      return cloneReference(reference);
    }
  };
}
