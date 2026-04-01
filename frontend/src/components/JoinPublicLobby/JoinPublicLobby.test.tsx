/* Purpose: Verify the join-public-lobby UI handles auth gating, no-lobby recovery, and retry branches. */
import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JoinPublicLobby, reconcileRefreshedAssignment } from './JoinPublicLobby';
import { PUBLIC_LOBBY_FRONTEND_CONFIG } from '../../config/publicLobbyConfig';
import type {
  PublicLobbyAssignedResult,
  PublicLobbyStateSnapshot
} from '../../types/publicLobby';

vi.mock('../lobby-chat/LobbyChatPanel/LobbyChatPanel', () => ({
  LobbyChatPanel({
    lobbyId
  }: {
    lobbyId: string | null;
  }) {
    return (
      <section>
        <h2>Lobby Chat</h2>
        <p data-testid="mock-public-lobby-chat">{lobbyId ?? 'none'}</p>
      </section>
    );
  }
}));

vi.mock('../../pages/PrematchPowerupLoadoutPage', () => ({
  PrematchPowerupLoadoutPage({
    matchId
  }: {
    matchId: string;
  }) {
    return (
      <section data-testid="mock-public-prematch-loadout">
        <p>{matchId}</p>
      </section>
    );
  }
}));

function createAssignedResult(participants = 2, maxPlayers = 4): PublicLobbyAssignedResult {
  return {
    assignment: {
      assignmentId: 'assignment-1',
      connectToken: 'connect-1',
      idempotencyWindowSeconds: 30,
      lobbyId: 'PUBLIC-1',
      participantId: 'participant-joiner',
      stateSnapshot: {
        capturedAt: '2026-03-15T18:00:00.000Z',
        lobbyId: 'PUBLIC-1',
        participants: Array.from({ length: participants }, (_value, index) => ({
          displayName: `Skater ${index + 1}`,
          participantId: `participant-${index + 1}`,
          ready: index === 0
        })),
        readyStatus: {
          'participant-1': true
        },
        settings: {
          maxPlayers,
          ruleVariants: ['captains_pick'],
          timerRules: 'standard' as const
        },
        stateVersion: 2
      }
    },
    kind: 'assigned' as const
  };
}

function capturePublicLobbyPollingIntervals() {
  const intervalCallbacks: Array<() => void> = [];

  vi.spyOn(window, 'setInterval').mockImplementation((callback, delay) => {
    if (
      typeof callback === 'function' &&
      delay === PUBLIC_LOBBY_FRONTEND_CONFIG.stateRefreshIntervalMilliseconds
    ) {
      intervalCallbacks.push(() => {
        callback();
      });
    }

    return 1 as unknown as ReturnType<typeof window.setInterval>;
  });
  vi.spyOn(window, 'clearInterval').mockImplementation(() => {});

  return intervalCallbacks;
}

function createDeferredSnapshot() {
  let resolveSnapshot: (value: PublicLobbyStateSnapshot | null) => void = () => {};
  const promise = new Promise<PublicLobbyStateSnapshot | null>((resolve) => {
    resolveSnapshot = resolve;
  });

  return {
    promise,
    resolveSnapshot
  };
}

describe('JoinPublicLobby', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('reconciles refreshed snapshots only for the expected assignment and changed state', () => {
    const baseAssignment = createAssignedResult(2, 4).assignment;

    expect(reconcileRefreshedAssignment({
      currentAssignment: null,
      expectedLobbyId: 'PUBLIC-1',
      expectedParticipantId: 'participant-joiner',
      latestStateSnapshot: baseAssignment.stateSnapshot
    })).toBeNull();

    expect(reconcileRefreshedAssignment({
      currentAssignment: baseAssignment,
      expectedLobbyId: 'PUBLIC-2',
      expectedParticipantId: 'participant-joiner',
      latestStateSnapshot: {
        ...baseAssignment.stateSnapshot,
        stateVersion: 3
      }
    })).toBe(baseAssignment);

    expect(reconcileRefreshedAssignment({
      currentAssignment: baseAssignment,
      expectedLobbyId: 'PUBLIC-1',
      expectedParticipantId: 'participant-joiner',
      latestStateSnapshot: {
        ...baseAssignment.stateSnapshot
      }
    })).toBe(baseAssignment);

    const updatedAssignment = reconcileRefreshedAssignment({
      currentAssignment: baseAssignment,
      expectedLobbyId: 'PUBLIC-1',
      expectedParticipantId: 'participant-joiner',
      latestStateSnapshot: {
        ...baseAssignment.stateSnapshot,
        autoStartCountdownSecondsRemaining: 17,
        lobbyStatus: 'filling' as const,
        stateVersion: 3
      }
    });

    expect(updatedAssignment).not.toBe(baseAssignment);
    expect(updatedAssignment).toEqual({
      ...baseAssignment,
      stateSnapshot: {
        ...baseAssignment.stateSnapshot,
        autoStartCountdownSecondsRemaining: 17,
        lobbyStatus: 'filling',
        stateVersion: 3
      }
    });
  });

  it('prompts for a session before enabling the public matchmaking button', () => {
    render(<JoinPublicLobby sessionContext={null} />);

    expect(
      screen.getByText(/start a guest session or log in before joining public matchmaking/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /join public lobby/i })).toBeDisabled();
  });

  it('renders an ELO handoff control and invokes the ranked queue callback', async () => {
    const user = userEvent.setup();
    const onOpenRankedQueue = vi.fn();

    render(
      <JoinPublicLobby
        onOpenRankedQueue={onOpenRankedQueue}
        sessionContext={null}
      />
    );

    const handoffButton = screen.getByRole('button', {
      name: /play ranked \(elo matchmaking\)/i
    });
    expect(handoffButton).toBeEnabled();

    await user.click(handoffButton);

    expect(onOpenRankedQueue).toHaveBeenCalledTimes(1);
  });

  it('shows an assigned lobby with the waiting-for-more-players message', async () => {
    const user = userEvent.setup();
    const joinLobby = vi.fn().mockResolvedValue(createAssignedResult(2, 4));

    render(
      <JoinPublicLobby
        joinLobby={joinLobby}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));

    await waitFor(() => {
      expect(screen.getByTestId('public-lobby-assignment')).toBeInTheDocument();
    });
    expect(screen.getByText(/waiting for 2 more players/i)).toBeInTheDocument();
    expect(screen.getByText(/skater 1/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /lobby chat/i })).toBeInTheDocument();
    expect(screen.getByTestId('mock-public-lobby-chat')).toHaveTextContent('PUBLIC-1');
    expect(screen.getByRole('button', { name: /join public lobby/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /leave public lobby/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /join active match/i })).not.toBeInTheDocument();
  });

  it('auto-joins gameplay when the assigned lobby reports in-progress status', async () => {
    const user = userEvent.setup();
    const joinLobby = vi.fn().mockResolvedValue({
      ...createAssignedResult(4, 4),
      assignment: {
        ...createAssignedResult(4, 4).assignment,
        stateSnapshot: {
          ...createAssignedResult(4, 4).assignment.stateSnapshot,
          lobbyStatus: 'in_progress' as const
        }
      }
    });
    const onJoinMatch = vi.fn();

    render(
      <JoinPublicLobby
        joinLobby={joinLobby}
        onJoinMatch={onJoinMatch}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));

    await waitFor(() => {
      expect(onJoinMatch).toHaveBeenCalledWith(expect.objectContaining({
        lobbyId: 'PUBLIC-1',
        participantId: 'participant-joiner'
      }));
    });
  });

  it('does not auto-join when the lobby is assigned but not yet in progress', async () => {
    const user = userEvent.setup();
    const joinLobby = vi.fn().mockResolvedValue(createAssignedResult(3, 4));
    const onJoinMatch = vi.fn();

    render(
      <JoinPublicLobby
        joinLobby={joinLobby}
        onJoinMatch={onJoinMatch}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));

    await waitFor(() => {
      expect(screen.getByTestId('public-lobby-assignment')).toBeInTheDocument();
    });
    expect(onJoinMatch).not.toHaveBeenCalled();
  });

  it('auto-joins at most once for the same assignment id even as in-progress snapshots refresh', async () => {
    const user = userEvent.setup();
    const joinLobby = vi.fn().mockResolvedValue({
      ...createAssignedResult(4, 4),
      assignment: {
        ...createAssignedResult(4, 4).assignment,
        stateSnapshot: {
          ...createAssignedResult(4, 4).assignment.stateSnapshot,
          lobbyStatus: 'in_progress' as const,
          stateVersion: 3
        }
      }
    });
    const getLobbyState = vi.fn().mockResolvedValueOnce({
      ...createAssignedResult(4, 4).assignment.stateSnapshot,
      autoStartCountdownSecondsRemaining: 10,
      lobbyStatus: 'in_progress' as const,
      stateVersion: 4
    });
    const onJoinMatch = vi.fn();
    const intervalCallbacks = capturePublicLobbyPollingIntervals();

    render(
      <JoinPublicLobby
        getLobbyState={getLobbyState}
        joinLobby={joinLobby}
        onJoinMatch={onJoinMatch}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));
    await waitFor(() => {
      expect(screen.getByTestId('public-lobby-assignment')).toBeInTheDocument();
    }, {
      timeout: 3000
    });
    await waitFor(() => {
      expect(onJoinMatch).toHaveBeenCalledWith(expect.objectContaining({
        lobbyId: 'PUBLIC-1',
        participantId: 'participant-joiner'
      }));
    }, {
      timeout: 3000
    });
    expect(onJoinMatch).toHaveBeenCalledTimes(1);

    await act(async () => {
      intervalCallbacks[0]?.();
    });

    await waitFor(() => {
      expect(getLobbyState).toHaveBeenCalledTimes(1);
    });
    expect(onJoinMatch).toHaveBeenCalledTimes(1);
  });

  it('submits the selected preferred lobby size and defaults to a 10-player lobby when unchanged', async () => {
    const user = userEvent.setup();
    const joinLobby = vi.fn().mockResolvedValue(createAssignedResult(2, 2));
    const leaveLobby = vi.fn().mockResolvedValue({
      kind: 'success' as const
    });

    render(
      <JoinPublicLobby
        joinLobby={joinLobby}
        leaveLobby={leaveLobby}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));
    await waitFor(() => {
      expect(joinLobby).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('button', { name: /leave public lobby/i })).toBeInTheDocument();
    });
    expect(joinLobby).toHaveBeenNthCalledWith(1, expect.objectContaining({
      preferences: {
        region: 'ca-central',
        settings: {
          maxPlayers: 10,
          ruleVariants: ['captains_pick'],
          timerRules: 'standard'
        }
      }
    }));

    await user.click(screen.getByRole('button', { name: /leave public lobby/i }));
    await waitFor(() => {
      expect(screen.queryByTestId('public-lobby-assignment')).not.toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText(/preferred lobby size/i), '4');
    await user.click(screen.getByRole('button', { name: /join public lobby/i }));
    await waitFor(() => {
      expect(joinLobby).toHaveBeenCalledTimes(2);
      expect(screen.getByRole('button', { name: /leave public lobby/i })).toBeInTheDocument();
    });
    expect(joinLobby).toHaveBeenNthCalledWith(2, expect.objectContaining({
      preferences: {
        region: 'ca-central',
        settings: {
          maxPlayers: 4,
          ruleVariants: ['captains_pick'],
          timerRules: 'standard'
        }
      }
    }));

    await user.click(screen.getByRole('button', { name: /leave public lobby/i }));
    await waitFor(() => {
      expect(screen.queryByTestId('public-lobby-assignment')).not.toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText(/preferred lobby size/i), 'default');
    await user.click(screen.getByRole('button', { name: /join public lobby/i }));
    await waitFor(() => {
      expect(joinLobby).toHaveBeenCalledTimes(3);
      expect(screen.getByRole('button', { name: /leave public lobby/i })).toBeInTheDocument();
    });
    expect(joinLobby).toHaveBeenNthCalledWith(3, expect.objectContaining({
      preferences: {
        region: 'ca-central',
        settings: {
          maxPlayers: 10,
          ruleVariants: ['captains_pick'],
          timerRules: 'standard'
        }
      }
    }));
  });

  it('submits the selected preferred lobby size and defaults to a 10-player lobby when unchanged', async () => {
    const user = userEvent.setup();
    const joinLobby = vi.fn().mockResolvedValue(createAssignedResult(2, 2));
    const leaveLobby = vi.fn().mockResolvedValue({
      kind: 'success' as const
    });

    render(
      <JoinPublicLobby
        joinLobby={joinLobby}
        leaveLobby={leaveLobby}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));
    await waitFor(() => {
      expect(joinLobby).toHaveBeenCalledTimes(1);
    });
    expect(joinLobby).toHaveBeenNthCalledWith(1, expect.objectContaining({
      preferences: {
        region: 'ca-central',
        settings: {
          maxPlayers: 10,
          ruleVariants: ['captains_pick'],
          timerRules: 'standard'
        }
      }
    }));

    await user.click(screen.getByRole('button', { name: /leave public lobby/i }));
    await waitFor(() => {
      expect(screen.queryByTestId('public-lobby-assignment')).not.toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText(/preferred lobby size/i), '4');
    await user.click(screen.getByRole('button', { name: /join public lobby/i }));
    await waitFor(() => {
      expect(joinLobby).toHaveBeenCalledTimes(2);
    });
    expect(joinLobby).toHaveBeenNthCalledWith(2, expect.objectContaining({
      preferences: {
        region: 'ca-central',
        settings: {
          maxPlayers: 4,
          ruleVariants: ['captains_pick'],
          timerRules: 'standard'
        }
      }
    }));

    await user.click(screen.getByRole('button', { name: /leave public lobby/i }));
    await waitFor(() => {
      expect(screen.queryByTestId('public-lobby-assignment')).not.toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText(/preferred lobby size/i), 'default');
    await user.click(screen.getByRole('button', { name: /join public lobby/i }));
    await waitFor(() => {
      expect(joinLobby).toHaveBeenCalledTimes(3);
    });
    expect(joinLobby).toHaveBeenNthCalledWith(3, expect.objectContaining({
      preferences: {
        region: 'ca-central',
        settings: {
          maxPlayers: 10,
          ruleVariants: ['captains_pick'],
          timerRules: 'standard'
        }
      }
    }));
  });

  it('refreshes the lobby snapshot while assigned so existing players see new arrivals', async () => {
    const user = userEvent.setup();
    const joinLobby = vi.fn().mockResolvedValue(createAssignedResult(1, 4));
    const getLobbyState = vi
      .fn()
      .mockRejectedValueOnce(new Error('temporary polling failure'))
      .mockResolvedValueOnce({
        ...createAssignedResult(2, 4).assignment.stateSnapshot,
        stateVersion: 3
      });
    const intervalCallbacks = capturePublicLobbyPollingIntervals();

    render(
      <JoinPublicLobby
        getLobbyState={getLobbyState}
        joinLobby={joinLobby}
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));

    await waitFor(() => {
      expect(screen.getByText(/participants: 1\/4/i)).toBeInTheDocument();
    });
    expect(intervalCallbacks).toHaveLength(1);

    await act(async () => {
      intervalCallbacks[0]?.();
    });
    await waitFor(() => {
      expect(getLobbyState).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByText(/participants: 1\/4/i)).toBeInTheDocument();

    await act(async () => {
      intervalCallbacks[0]?.();
    });

    await waitFor(() => {
      expect(screen.getByText(/participants: 2\/4/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/skater 2/i)).toBeInTheDocument();
    expect(screen.getByText(/waiting for 2 more players/i)).toBeInTheDocument();
  });

  it('refreshes the lobby snapshot while assigned so existing players see departures', async () => {
    const user = userEvent.setup();
    const joinLobby = vi.fn().mockResolvedValue(createAssignedResult(2, 4));
    const getLobbyState = vi.fn().mockResolvedValueOnce({
      ...createAssignedResult(1, 4).assignment.stateSnapshot,
      stateVersion: 3
    });
    const intervalCallbacks = capturePublicLobbyPollingIntervals();

    render(
      <JoinPublicLobby
        getLobbyState={getLobbyState}
        joinLobby={joinLobby}
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));

    await waitFor(() => {
      expect(screen.getByText(/participants: 2\/4/i)).toBeInTheDocument();
    });

    await act(async () => {
      intervalCallbacks[0]?.();
    });

    await waitFor(() => {
      expect(screen.getByText(/participants: 1\/4/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/waiting for 3 more players/i)).toBeInTheDocument();
  });

  it('updates the visible auto-start countdown while state version is unchanged', async () => {
    const user = userEvent.setup();
    const joinLobby = vi.fn().mockResolvedValue({
      ...createAssignedResult(2, 10),
      assignment: {
        ...createAssignedResult(2, 10).assignment,
        stateSnapshot: {
          ...createAssignedResult(2, 10).assignment.stateSnapshot,
          autoStartCountdownSecondsRemaining: 20,
          lobbyStatus: 'filling' as const,
          stateVersion: 5
        }
      }
    });
    const getLobbyState = vi.fn().mockResolvedValueOnce({
      ...createAssignedResult(2, 10).assignment.stateSnapshot,
      autoStartCountdownSecondsRemaining: 19,
      lobbyStatus: 'filling' as const,
      stateVersion: 5
    });
    const intervalCallbacks = capturePublicLobbyPollingIntervals();

    render(
      <JoinPublicLobby
        getLobbyState={getLobbyState}
        joinLobby={joinLobby}
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));

    await waitFor(() => {
      expect(screen.getByText(/auto-start in: 20s/i)).toBeInTheDocument();
    });

    await act(async () => {
      intervalCallbacks[0]?.();
    });

    await waitFor(() => {
      expect(screen.getByText(/auto-start in: 19s/i)).toBeInTheDocument();
    });
  });

  it('ignores polling responses that do not include a fresher lobby snapshot', async () => {
    const user = userEvent.setup();
    const joinLobby = vi.fn().mockResolvedValue(createAssignedResult(1, 4));
    const getLobbyState = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(createAssignedResult(1, 4).assignment.stateSnapshot);
    const intervalCallbacks = capturePublicLobbyPollingIntervals();

    render(
      <JoinPublicLobby
        getLobbyState={getLobbyState}
        joinLobby={joinLobby}
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));

    await waitFor(() => {
      expect(screen.getByText(/participants: 1\/4/i)).toBeInTheDocument();
    });

    await act(async () => {
      intervalCallbacks[0]?.();
    });
    await waitFor(() => {
      expect(getLobbyState).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByText(/participants: 1\/4/i)).toBeInTheDocument();

    await act(async () => {
      intervalCallbacks[0]?.();
    });
    await waitFor(() => {
      expect(getLobbyState).toHaveBeenCalledTimes(2);
    });
    expect(screen.getByText(/participants: 1\/4/i)).toBeInTheDocument();
    expect(screen.getByText(/waiting for 3 more players/i)).toBeInTheDocument();
  });

  it('stops applying refreshed snapshots after the lobby assignment is cleared', async () => {
    const user = userEvent.setup();
    const deferredSnapshot = createDeferredSnapshot();
    const joinLobby = vi.fn().mockResolvedValue(createAssignedResult(1, 4));
    const getLobbyState = vi.fn().mockReturnValue(deferredSnapshot.promise);
    const intervalCallbacks = capturePublicLobbyPollingIntervals();

    const { rerender } = render(
      <JoinPublicLobby
        getLobbyState={getLobbyState}
        joinLobby={joinLobby}
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));

    await waitFor(() => {
      expect(screen.getByText(/participants: 1\/4/i)).toBeInTheDocument();
    });

    await act(async () => {
      intervalCallbacks[0]?.();
    });
    await waitFor(() => {
      expect(getLobbyState).toHaveBeenCalledTimes(1);
    });

    rerender(
      <JoinPublicLobby
        getLobbyState={getLobbyState}
        joinLobby={joinLobby}
        sessionContext={null}
      />
    );

    deferredSnapshot.resolveSnapshot({
      ...createAssignedResult(2, 4).assignment.stateSnapshot,
      stateVersion: 3
    });

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.queryByTestId('public-lobby-assignment')).not.toBeInTheDocument();
    expect(screen.queryByTestId('mock-public-lobby-chat')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /join public lobby/i })).toBeDisabled();
  });

  it('handles no-lobby options, explicit create confirmation, and return-to-menu callbacks', async () => {
    const user = userEvent.setup();
    const noLobbyResult = {
      kind: 'no_lobby' as const,
      message: 'No compatible public lobby is available right now.',
      options: ['continue_search', 'create_new_lobby', 'return_main_menu'] as const
    };
    const createLobby = vi.fn().mockResolvedValue(createAssignedResult(1, 4));
    const joinLobby = vi
      .fn()
      .mockResolvedValueOnce(noLobbyResult)
      .mockResolvedValueOnce(createAssignedResult(3, 4))
      .mockResolvedValueOnce(noLobbyResult)
      .mockResolvedValueOnce(noLobbyResult);
    const leaveLobby = vi.fn().mockResolvedValue({
      kind: 'success' as const
    });
    const onCreatePublicLobby = vi.fn();
    const onReturnToMainMenu = vi.fn();

    render(
      <JoinPublicLobby
        createLobby={createLobby}
        joinLobby={joinLobby}
        leaveLobby={leaveLobby}
        onCreatePublicLobby={onCreatePublicLobby}
        onReturnToMainMenu={onReturnToMainMenu}
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /continue search/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /continue search/i }));
    await waitFor(() => {
      expect(screen.getByTestId('public-lobby-assignment')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /join public lobby/i })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /leave public lobby/i }));
    await waitFor(() => {
      expect(screen.queryByTestId('public-lobby-assignment')).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /create new lobby/i })).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /create new lobby/i }));
    expect(
      screen.getByText(/creating a new public lobby requires explicit confirmation/i)
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /confirm create public lobby/i }));
    await waitFor(() => {
      expect(screen.getByTestId('public-lobby-assignment')).toBeInTheDocument();
    });
    expect(createLobby).toHaveBeenCalledTimes(1);
    expect(onCreatePublicLobby).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: /leave public lobby/i }));
    await waitFor(() => {
      expect(screen.queryByTestId('public-lobby-assignment')).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /return to main menu/i })).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /return to main menu/i }));
    expect(onReturnToMainMenu).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/returned to the main menu/i)).toBeInTheDocument();
    expect(leaveLobby).toHaveBeenCalledTimes(2);
  });

  it('renders create-lobby failures without firing the success callback', async () => {
    const user = userEvent.setup();
    const joinLobby = vi.fn().mockResolvedValue({
      kind: 'no_lobby' as const,
      message: 'No compatible public lobby is available right now.',
      options: ['create_new_lobby'] as const
    });
    const createLobby = vi.fn().mockResolvedValue({
      errorCode: 'SERVICE_UNAVAILABLE',
      kind: 'error' as const,
      message: 'Unable to create a public lobby right now.',
      retryable: true
    });
    const onCreatePublicLobby = vi.fn();

    render(
      <JoinPublicLobby
        createLobby={createLobby}
        joinLobby={joinLobby}
        onCreatePublicLobby={onCreatePublicLobby}
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /create new lobby/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /create new lobby/i }));
    await user.click(screen.getByRole('button', { name: /confirm create public lobby/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /unable to create a public lobby right now/i
      );
    });
    expect(onCreatePublicLobby).not.toHaveBeenCalled();
  });

  it('renders leave-lobby failures without clearing the current assignment', async () => {
    const user = userEvent.setup();
    const joinLobby = vi.fn().mockResolvedValue(createAssignedResult(2, 4));
    const leaveLobby = vi.fn().mockResolvedValue({
      errorCode: 'SERVICE_UNAVAILABLE',
      kind: 'error' as const,
      message: 'Unable to leave the public lobby right now.',
      retryable: true
    });

    render(
      <JoinPublicLobby
        joinLobby={joinLobby}
        leaveLobby={leaveLobby}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));
    await waitFor(() => {
      expect(screen.getByTestId('public-lobby-assignment')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /leave public lobby/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /unable to leave the public lobby right now/i
      );
    });
    expect(screen.getByTestId('public-lobby-assignment')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /join public lobby/i })).toBeDisabled();
  });

  it('requests a keepalive leave when the browser page hides during an assigned lobby', async () => {
    const user = userEvent.setup();
    const joinLobby = vi.fn().mockResolvedValue(createAssignedResult(2, 4));
    const leaveLobby = vi.fn().mockResolvedValue({
      kind: 'success' as const
    });

    render(
      <JoinPublicLobby
        joinLobby={joinLobby}
        leaveLobby={leaveLobby}
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));
    await waitFor(() => {
      expect(screen.getByTestId('public-lobby-assignment')).toBeInTheDocument();
    });

    window.dispatchEvent(new Event('pagehide'));

    await waitFor(() => {
      expect(leaveLobby).toHaveBeenCalledWith({
        keepalive: true,
        lobbyId: 'PUBLIC-1',
        participantId: 'participant-joiner',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      });
    });
  });

  it('shows retry UI for late-join denials and full-lobby assignments', async () => {
    const user = userEvent.setup();
    const joinLobby = vi
      .fn()
      .mockResolvedValueOnce({
        kind: 'late_join_denied',
        message: 'The selected public lobby already started and late join is disabled.'
      })
      .mockResolvedValueOnce(createAssignedResult(4, 4));

    render(
      <JoinPublicLobby
        joinLobby={joinLobby}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /retry matchmaking/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /retry matchmaking/i }));
    await waitFor(() => {
      expect(screen.getByText(/the lobby is full and ready to start/i)).toBeInTheDocument();
    });
  });

  it('shows retry feedback for race-to-full retries before a successful assignment', async () => {
    const user = userEvent.setup();
    const joinLobby = vi
      .fn()
      .mockResolvedValueOnce({
        kind: 'retrying',
        message: 'The selected public lobby filled before your slot was confirmed.',
        retryAfterSeconds: 5
      })
      .mockResolvedValueOnce(createAssignedResult(4, 4));

    render(
      <JoinPublicLobby
        joinLobby={joinLobby}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/the selected public lobby filled before your slot was confirmed/i)
      ).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /retry matchmaking/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /retry matchmaking/i }));
    await waitFor(() => {
      expect(screen.getByText(/the lobby is full and ready to start/i)).toBeInTheDocument();
    });
  });

  it('shows guest continuation and retry actions for error results', async () => {
    const user = userEvent.setup();
    const joinLobby = vi
      .fn()
      .mockResolvedValueOnce({
        continuationHint: 'continue_as_guest' as const,
        errorCode: 'UNAUTHORIZED',
        kind: 'error' as const,
        message: 'Please log in again.'
      })
      .mockResolvedValueOnce({
        errorCode: 'SERVICE_UNAVAILABLE',
        kind: 'error' as const,
        message: 'Retry shortly.',
        retryAfterSeconds: 5,
        retryable: true
      })
      .mockResolvedValueOnce(createAssignedResult(4, 4));
    const onContinueAsGuest = vi.fn();

    const { rerender } = render(
      <JoinPublicLobby
        joinLobby={joinLobby}
        onContinueAsGuest={onContinueAsGuest}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /continue as guest/i })).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /continue as guest/i }));
    expect(onContinueAsGuest).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /join public lobby/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /retry matchmaking/i })).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /retry matchmaking/i }));
    await waitFor(() => {
      expect(screen.getByText(/the lobby is full and ready to start/i)).toBeInTheDocument();
    });

    rerender(<JoinPublicLobby joinLobby={joinLobby} sessionContext={null} />);
    expect(screen.queryByTestId('public-lobby-assignment')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /join public lobby/i })).toBeDisabled();
  });
});
