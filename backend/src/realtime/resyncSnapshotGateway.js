/* Purpose: Publish UC-46 resynchronization snapshots to reconnecting participants. */

/**
 * Create the resync snapshot gateway.
 * @param {{
 *   clock?: { now: () => Date },
 *   matchEventPublisher: ReturnType<import('./matchEventPublisher.js').createMatchEventPublisher>
 * }} options
 */
export function createResyncSnapshotGateway({
  clock = {
    now: () => new Date()
  },
  matchEventPublisher
}) {
  return {
    publishSnapshot({ match, participantId }) {
      const publishedAt = clock.now().toISOString();
      const payload = {
        matchId: match.matchId,
        participantId,
        progressSummary: match.state?.progressSummary ?? 'Progress synchronized.',
        publishedAt,
        stateVersion: Number.isFinite(match.state?.stateVersion)
          ? match.state.stateVersion
          : 0,
        timerRemainingMs: Number.isFinite(match.state?.timerRemainingMs)
          ? match.state.timerRemainingMs
          : 0,
        turnOwnerParticipantId: match.state?.turnOwnerParticipantId ?? null
      };

      matchEventPublisher.publish({
        channel: 'sync',
        eventType: 'resync_snapshot',
        matchId: match.matchId,
        payload
      });

      return payload;
    }
  };
}
