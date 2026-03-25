/* Purpose: Normalize UC-06 turn realtime events for lightweight frontend subscription handlers. */

export interface TurnValidationRealtimeEvent {
  eventType: 'submission_validation_result';
  payload: {
    submissionId: string;
    validationStatus:
      | 'accepted'
      | 'ambiguous'
      | 'rate_limited'
      | 'rejected'
      | 'validation_unavailable';
  };
}

export interface MatchTurnStateRealtimeEvent {
  eventType: 'match.turn.state';
  payload: {
    currentParticipantId: string;
    mostRecentPlayer: string;
    timerRemainingSeconds: number;
  };
}

export interface MatchTurnAdvanceRealtimeEvent {
  eventType: 'match.turn.advance';
  payload: {
    nextParticipantId: string | null;
    paused: boolean;
    skippedParticipantIds?: string[];
  };
}

export type TurnRealtimeEvent =
  | MatchTurnAdvanceRealtimeEvent
  | MatchTurnStateRealtimeEvent
  | TurnValidationRealtimeEvent;

/**
 * Build a typed realtime event subscriber for turn submissions.
 */
export function createTurnRealtimeSyncClient({
  subscribe
}: {
  subscribe: (listener: (event: TurnRealtimeEvent) => void) => () => void;
}) {
  return {
    subscribe(listener: (event: TurnRealtimeEvent) => void) {
      return subscribe(listener);
    }
  };
}
