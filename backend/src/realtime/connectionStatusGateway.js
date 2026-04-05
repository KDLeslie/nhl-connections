/* Purpose: Publish UC-46 opponent disconnect/reconnect status events. */

function buildStatusText(eventType, subjectParticipantId) {
  return eventType === 'opponent_disconnected'
    ? `Opponent ${subjectParticipantId} disconnected.`
    : `Opponent ${subjectParticipantId} reconnected.`;
}

/**
 * Create the connection-status realtime gateway.
 * @param {{
 *   clock?: { now: () => Date },
 *   matchEventPublisher: ReturnType<import('./matchEventPublisher.js').createMatchEventPublisher>
 * }} options
 */
export function createConnectionStatusGateway({
  clock = {
    now: () => new Date()
  },
  matchEventPublisher
}) {
  return {
    listPublishedEvents(matchId) {
      return matchEventPublisher.listPublishedEvents({
        channel: 'connection-status',
        matchId
      });
    },
    publishOpponentDisconnected({ matchId, subjectParticipantId }) {
      const occurredAt = clock.now().toISOString();
      return matchEventPublisher.publish({
        channel: 'connection-status',
        eventType: 'opponent_disconnected',
        matchId,
        payload: {
          eventType: 'opponent_disconnected',
          matchId,
          occurredAt,
          statusText: buildStatusText('opponent_disconnected', subjectParticipantId),
          subjectParticipantId
        }
      });
    },
    publishOpponentReconnected({ matchId, subjectParticipantId }) {
      const occurredAt = clock.now().toISOString();
      return matchEventPublisher.publish({
        channel: 'connection-status',
        eventType: 'opponent_reconnected',
        matchId,
        payload: {
          eventType: 'opponent_reconnected',
          matchId,
          occurredAt,
          statusText: buildStatusText('opponent_reconnected', subjectParticipantId),
          subjectParticipantId
        }
      });
    },
    subscribe(matchId, listener) {
      return matchEventPublisher.subscribe({
        channel: 'connection-status',
        matchId,
        listener
      });
    }
  };
}
