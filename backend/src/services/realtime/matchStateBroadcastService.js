/* Purpose: Publish authoritative-state, conflict-resolution, and connection-state realtime events for UC-40. */
import { createEventVersionGuard } from './eventVersionGuard.js';
import { createMatchRealtimeChannel } from './matchRealtimeChannel.js';

/**
 * Create the UC-40 realtime broadcaster.
 * @param {{
 *   eventVersionGuard?: ReturnType<import('./eventVersionGuard.js').createEventVersionGuard>,
 *   realtimeChannel?: ReturnType<import('./matchRealtimeChannel.js').createMatchRealtimeChannel>
 * }} options
 */
export function createMatchStateBroadcastService({
  eventVersionGuard = createEventVersionGuard(),
  realtimeChannel = createMatchRealtimeChannel()
} = {}) {
  return {
    listPublishedEvents(matchId) {
      return realtimeChannel.listPublishedEvents(matchId);
    },
    publishConnectionState({ matchId, participantId, connectionState, timerLossApplied }) {
      return realtimeChannel.publish(matchId, 'participant_connection_state_changed', {
        connectionState,
        matchId,
        participantId,
        timerLossApplied
      });
    },
    publishConflictResolved({ matchId, rejectedActionIds, resolvedAt, winningActionId }) {
      return realtimeChannel.publish(matchId, 'action_conflict_resolved', {
        matchId,
        rejectedActionIds: [...rejectedActionIds],
        resolutionRule: 'first_valid_server_received',
        resolvedAt,
        winningActionId
      });
    },
    publishStateUpdate({
      appliedFromActionId = null,
      batchWindowMs = 0,
      batched = false,
      matchId,
      publishedAt,
      state,
      stateVersion
    }) {
      const event = eventVersionGuard.createEventEnvelope({
        appliedFromActionId,
        batchWindowMs,
        batched,
        matchId,
        publishedAt,
        state,
        stateVersion
      });

      return realtimeChannel.publish(matchId, event.eventType, event.payload);
    },
    subscribe(matchId, listener) {
      return realtimeChannel.subscribe(matchId, listener);
    }
  };
}
