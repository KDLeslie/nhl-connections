/* Purpose: Verify timeout UI integrates API resync snapshots with realtime timeout events and drift recovery messaging. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TimeoutResultBanner } from '../../src/components/timeout/TimeoutResultBanner';
import { TimeoutTimerDisplay } from '../../src/components/timeout/TimeoutTimerDisplay';
import { getMatchTimeoutResync } from '../../src/services/timeout/timeoutApi';
import { createTimeoutRealtimeClient } from '../../src/services/timeout/timeoutRealtime';
import {
  applyTimeoutRealtimeEvent,
  requestTimeoutResync
} from '../../src/services/timeout/timeoutResync';
import { createInitialTimeoutViewState } from '../../src/services/timeout/timeoutViewState';

vi.mock('../../src/services/timeout/timeoutApi', () => ({
  getMatchTimeoutResync: vi.fn()
}));

describe('timeout UI integration', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('hydrates timer state from resync, then renders timeout elimination from realtime event payloads', async () => {
    const mockedGetMatchTimeoutResync = vi.mocked(getMatchTimeoutResync);
    mockedGetMatchTimeoutResync.mockResolvedValue({
      activeParticipantId: 'participant-2',
      expiresAt: '2026-03-24T00:00:10.000Z',
      matchId: 'match-10',
      remainingMs: 1800,
      serverTimestamp: '2026-03-24T00:00:08.200Z',
      timeoutResult: null,
      turnId: 'turn-1',
      version: 3
    });

    const realtimeClient = createTimeoutRealtimeClient();
    let latestEvent: Parameters<
      ReturnType<typeof createTimeoutRealtimeClient>['subscribe']
    >[0] extends (event: infer EventType) => void
      ? EventType | null
      : null = null;

    const unsubscribe = realtimeClient.subscribe((event) => {
      latestEvent = event;
    });

    let state = createInitialTimeoutViewState({
      matchId: 'match-10',
      turnId: 'turn-1'
    });

    state = await requestTimeoutResync({
      currentState: state,
      matchId: 'match-10',
      sessionContext: {
        participantId: 'participant-1',
        playerType: 'registered_user',
        sessionId: 'session-1'
      },
      turnId: 'turn-1'
    });

    const { rerender } = render(
      <>
        <TimeoutTimerDisplay
          expiresAt={state.expiresAt}
          remainingMs={state.remainingMs}
          resyncState={state.resyncState}
          statusMessage={state.statusMessage}
        />
        <TimeoutResultBanner
          currentParticipantId="participant-1"
          timeoutResult={state.timeoutResult}
        />
      </>
    );

    expect(screen.getByTestId('timeout-timer-remaining')).toHaveTextContent('2s remaining');
    expect(screen.queryByTestId('timeout-result-banner')).not.toBeInTheDocument();

    realtimeClient.publish({
      eventType: 'timeout.resolved',
      payload: {
        matchId: 'match-10',
        outcome: 'eliminated',
        participantId: 'participant-1',
        reason: 'timeout',
        resolvedAt: '2026-03-24T00:00:10.050Z',
        winnerParticipantId: null
      }
    });

    state = applyTimeoutRealtimeEvent(state, latestEvent!);

    rerender(
      <>
        <TimeoutTimerDisplay
          expiresAt={state.expiresAt}
          remainingMs={state.remainingMs}
          resyncState={state.resyncState}
          statusMessage={state.statusMessage}
        />
        <TimeoutResultBanner
          currentParticipantId="participant-1"
          timeoutResult={state.timeoutResult}
        />
      </>
    );

    expect(screen.getByTestId('timeout-result-message')).toHaveTextContent(/eliminated/i);
    expect(screen.getByTestId('timeout-result-submission-blocked')).toBeInTheDocument();

    unsubscribe();
  });

  it('shows resyncing then failed timer drift recovery status when authoritative resync request fails', async () => {
    const mockedGetMatchTimeoutResync = vi.mocked(getMatchTimeoutResync);
    mockedGetMatchTimeoutResync
      .mockResolvedValueOnce({
        activeParticipantId: 'participant-2',
        expiresAt: '2026-03-24T00:00:20.000Z',
        matchId: 'match-10',
        remainingMs: 6000,
        serverTimestamp: '2026-03-24T00:00:14.000Z',
        timeoutResult: null,
        turnId: 'turn-2',
        version: 4
      })
      .mockRejectedValueOnce(new Error('resync failed'));

    const realtimeClient = createTimeoutRealtimeClient();
    let latestEvent: Parameters<
      ReturnType<typeof createTimeoutRealtimeClient>['subscribe']
    >[0] extends (event: infer EventType) => void
      ? EventType | null
      : null = null;

    const unsubscribe = realtimeClient.subscribe((event) => {
      latestEvent = event;
    });

    let state = createInitialTimeoutViewState({
      matchId: 'match-10',
      turnId: 'turn-2'
    });

    state = await requestTimeoutResync({
      currentState: state,
      matchId: 'match-10',
      sessionContext: {
        guestSessionId: 'guest-1',
        participantId: 'participant-1',
        playerType: 'guest_user'
      },
      turnId: 'turn-2'
    });

    realtimeClient.publish({
      eventType: 'timer.resync',
      payload: {
        activeParticipantId: 'participant-2',
        expiresAt: '2026-03-24T00:00:20.000Z',
        matchId: 'match-10',
        turnId: 'turn-2',
        version: 5
      }
    });

    state = applyTimeoutRealtimeEvent(state, latestEvent!);

    const { rerender } = render(
      <TimeoutTimerDisplay
        expiresAt={state.expiresAt}
        remainingMs={state.remainingMs}
        resyncState={state.resyncState}
        statusMessage={state.statusMessage}
      />
    );

    expect(screen.getByTestId('timeout-timer-resyncing')).toBeInTheDocument();

    state = await requestTimeoutResync({
      currentState: state,
      matchId: 'match-10',
      sessionContext: {
        guestSessionId: 'guest-1',
        participantId: 'participant-1',
        playerType: 'guest_user'
      },
      turnId: 'turn-2'
    });

    rerender(
      <TimeoutTimerDisplay
        expiresAt={state.expiresAt}
        remainingMs={state.remainingMs}
        resyncState={state.resyncState}
        statusMessage={state.statusMessage}
      />
    );

    expect(screen.getByTestId('timeout-timer-resync-failed')).toHaveTextContent(
      'Unable to resync timeout state right now.'
    );

    unsubscribe();
  });
});
