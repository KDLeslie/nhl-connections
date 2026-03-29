/* Purpose: Record UC-12 authoritative match-start loadout outcomes for latest, retained, or empty assignments. */
import {
  createMatchStartLoadoutRecord,
  MATCH_START_LOADOUT_STATUS
} from '../../models/matchSetup/matchStartLoadoutRecord.js';

function toKey(matchId, participantId) {
  return `${matchId}::${participantId}`;
}

/**
 * Create the match-start loadout assignment recorder.
 * @param {{
 *   clock: { now: () => Date },
 *   idGenerator?: () => string
 * }} options
 */
export function createMatchStartLoadoutAssignmentService({
  clock,
  idGenerator = () => `match-start-${clock.now().getTime()}`
}) {
  const recordsByMatchParticipant = new Map();

  /**
   * Record or replace one authoritative match-start loadout outcome.
   * @param {{
   *   latestConfirmedLoadoutId: string | null,
   *   matchId: string,
   *   participantId: string,
   *   retainedPriorConfirmed?: boolean,
   *   sourceSaveAttemptId?: string | null
   * }} payload
   */
  function recordAssignment({
    latestConfirmedLoadoutId,
    matchId,
    participantId,
    retainedPriorConfirmed = false,
    sourceSaveAttemptId = null
  }) {
    const recordedAt = clock.now().toISOString();
    const status = latestConfirmedLoadoutId
      ? retainedPriorConfirmed
        ? MATCH_START_LOADOUT_STATUS.PRIOR_CONFIRMED_RETAINED
        : MATCH_START_LOADOUT_STATUS.LATEST_CONFIRMED
      : MATCH_START_LOADOUT_STATUS.NO_LOADOUT;
    const messageText =
      status === MATCH_START_LOADOUT_STATUS.LATEST_CONFIRMED
        ? 'The latest confirmed loadout will be applied at match start.'
        : status === MATCH_START_LOADOUT_STATUS.PRIOR_CONFIRMED_RETAINED
          ? 'A previously confirmed loadout remains active for match start.'
          : 'No confirmed loadout was saved before lock; the match will start with no powerups.';

    const record = createMatchStartLoadoutRecord({
      appliedLoadoutId: latestConfirmedLoadoutId,
      matchId,
      messageText,
      participantId,
      recordedAt,
      recordId: idGenerator(),
      sourceSaveAttemptId,
      startingLoadoutStatus: status
    });
    recordsByMatchParticipant.set(toKey(matchId, participantId), record);
    return record;
  }

  /**
   * Get one recorded match-start assignment.
   * @param {{ matchId: string, participantId: string }} payload
   */
  function getAssignment({ matchId, participantId }) {
    return recordsByMatchParticipant.get(toKey(matchId, participantId)) ?? null;
  }

  return {
    getAssignment,
    recordAssignment
  };
}
