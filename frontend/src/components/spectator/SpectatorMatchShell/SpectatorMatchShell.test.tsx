/* Purpose: Verify the spectator match shell reuses the read-only gameplay UI for both guest and registered spectators. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpectatorMatchShell } from './SpectatorMatchShell';

const spectatorState = {
  activeTurnParticipantId: 'participant-host',
  chainPlayerIds: ['8478402', '8477934'],
  currentPlayerId: '8477934',
  matchId: 'match-1',
  participants: [
    {
      participantId: 'participant-host',
      role: 'registered_user' as const
    },
    {
      participantId: 'participant-guest',
      role: 'guest_user' as const
    }
  ],
  status: 'active',
  turnId: 'turn-2',
  turnSequence: 2
};

describe('SpectatorMatchShell', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the shared read-only gameplay shell and chain for guest spectators', async () => {
    const guestSessionContext = {
      guestSessionId: 'guest-1',
      playerType: 'guest_user' as const
    };
    const loadTurnState = vi.fn().mockResolvedValue({
      currentParticipantId: 'participant-host',
      currentParticipantLabel: 'Host',
      currentPlayer: {
        canonicalPlayerId: '8477934',
        displayName: 'Leon Draisaitl'
      },
      isCurrentUsersTurn: false,
      participants: [
        {
          isCurrentTurn: true,
          participantId: 'participant-host',
          playerLabel: 'Host'
        },
        {
          isCurrentTurn: false,
          participantId: 'participant-guest',
          playerLabel: 'Guest spectator'
        }
      ],
      recentPlayers: [
        {
          canonicalPlayerId: '8478402',
          displayName: 'Connor McDavid',
          relativeOrder: 1
        }
      ],
      startingPlayer: {
        canonicalPlayerId: '8478402',
        displayName: 'Connor McDavid'
      },
      turnId: 'turn-2'
    });
    const loadChainSnapshot = vi.fn().mockResolvedValue({
      entries: [
        {
          entryIndex: 0,
          playerName: 'Connor McDavid'
        },
        {
          entryIndex: 1,
          playerName: 'Leon Draisaitl'
        }
      ],
      lastEntryIndex: 1,
      matchId: 'match-1',
      snapshotVersion: 1,
      visibilityStatus: 'available' as const
    });
    const loadPowerupFeed = vi.fn().mockResolvedValue({
      feedbackHistory: [],
      matchId: 'match-1',
      opponentUsageReviewRecords: []
    });

    render(
      <SpectatorMatchShell
        inviterDisplayName="friend_alpha"
        loadChainSnapshot={loadChainSnapshot}
        loadPowerupFeed={loadPowerupFeed}
        loadTurnState={loadTurnState}
        matchId="match-1"
        sessionContext={guestSessionContext}
        spectatorState={spectatorState}
      />
    );

    expect(await screen.findByTestId('active-spectator-view')).toHaveTextContent(
      "Watching friend_alpha's live private match."
    );
    expect(await screen.findByTestId('turn-submission-panel')).toBeInTheDocument();
    expect(await screen.findByTestId('spectator-powerup-feed')).toBeInTheDocument();
    expect(await screen.findByTestId('spectator-chain-view')).toBeInTheDocument();
    expect(screen.getByRole('searchbox')).toBeDisabled();
    expect(screen.getByTestId('turn-submission-status')).toHaveTextContent(
      'Spectator mode mirrors the live turn state, but only active participants can submit teammates.'
    );

    await waitFor(() => {
      expect(loadTurnState).toHaveBeenCalledWith('match-1', guestSessionContext);
      expect(loadChainSnapshot).toHaveBeenCalledWith('match-1', guestSessionContext);
      expect(loadPowerupFeed).toHaveBeenCalledWith('match-1', guestSessionContext);
    });
  });

  it('renders the shared read-only gameplay shell for registered spectators too', async () => {
    const registeredSessionContext = {
      playerType: 'registered_user' as const,
      sessionId: 'session-registered-1'
    };
    const loadTurnState = vi.fn().mockResolvedValue({
      currentParticipantId: 'participant-host',
      currentParticipantLabel: 'Host',
      currentPlayer: {
        canonicalPlayerId: '8477934',
        displayName: 'Leon Draisaitl'
      },
      isCurrentUsersTurn: false,
      participants: [],
      recentPlayers: [],
      startingPlayer: {
        canonicalPlayerId: '8478402',
        displayName: 'Connor McDavid'
      },
      turnId: 'turn-2'
    });
    const loadChainSnapshot = vi.fn().mockResolvedValue({
      entries: [
        {
          entryIndex: 0,
          playerName: 'Connor McDavid'
        }
      ],
      lastEntryIndex: 0,
      matchId: 'match-1',
      snapshotVersion: 0,
      visibilityStatus: 'available' as const
    });
    const loadPowerupFeed = vi.fn().mockResolvedValue({
      feedbackHistory: [],
      matchId: 'match-1',
      opponentUsageReviewRecords: []
    });

    render(
      <SpectatorMatchShell
        inviterDisplayName="friend_bravo"
        loadChainSnapshot={loadChainSnapshot}
        loadPowerupFeed={loadPowerupFeed}
        loadTurnState={loadTurnState}
        matchId="match-1"
        sessionContext={registeredSessionContext}
        spectatorState={spectatorState}
      />
    );

    expect(await screen.findByTestId('active-spectator-view')).toHaveTextContent(
      "Watching friend_bravo's live private match."
    );

    await waitFor(() => {
      expect(loadTurnState).toHaveBeenCalledWith('match-1', registeredSessionContext);
      expect(loadChainSnapshot).toHaveBeenCalledWith('match-1', registeredSessionContext);
      expect(loadPowerupFeed).toHaveBeenCalledWith('match-1', registeredSessionContext);
    });
  });

  it('shows the read-only sync fallback before spectator state arrives', async () => {
    const loadTurnState = vi.fn().mockResolvedValue({
      currentParticipantId: 'participant-host',
      currentParticipantLabel: 'Host',
      currentPlayer: null,
      isCurrentUsersTurn: false,
      participants: [],
      recentPlayers: [],
      startingPlayer: null,
      turnId: 'turn-1'
    });
    const loadChainSnapshot = vi.fn().mockResolvedValue({
      entries: [],
      matchId: 'match-1',
      snapshotVersion: 0,
      visibilityStatus: 'available' as const
    });
    const loadPowerupFeed = vi.fn().mockResolvedValue({
      feedbackHistory: [],
      matchId: 'match-1',
      opponentUsageReviewRecords: []
    });

    render(
      <SpectatorMatchShell
        inviterDisplayName="friend_charlie"
        loadChainSnapshot={loadChainSnapshot}
        loadPowerupFeed={loadPowerupFeed}
        loadTurnState={loadTurnState}
        matchId="match-1"
        sessionContext={{
          guestSessionId: 'guest-2',
          playerType: 'guest_user'
        }}
        spectatorState={null}
      />
    );

    expect(await screen.findByTestId('active-spectator-view')).toHaveTextContent(
      'Read-only match sync is active. Live turn details will appear as soon as they are available.'
    );
    expect(screen.getByTestId('turn-submission-panel')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('spectator-powerup-feed')).toBeInTheDocument();
      expect(screen.getByTestId('spectator-chain-view')).toBeInTheDocument();
    });
  });

  it('omits the shared gameplay panels when no spectator session context is available', () => {
    render(
      <SpectatorMatchShell
        inviterDisplayName="friend_delta"
        matchId="match-1"
        sessionContext={null}
        spectatorState={spectatorState}
      />
    );

    expect(screen.getByTestId('active-spectator-view')).toHaveTextContent('Live Match Details');
    expect(screen.getByTestId('active-spectator-view')).toHaveTextContent('Status');
    expect(screen.getByTestId('active-spectator-view')).toHaveTextContent('active');
    expect(screen.getByTestId('active-spectator-view')).toHaveTextContent(
      'Spectator session unavailable'
    );
    expect(screen.queryByTestId('turn-submission-panel')).not.toBeInTheDocument();
    expect(screen.queryByTestId('spectator-powerup-feed')).not.toBeInTheDocument();
    expect(screen.queryByTestId('spectator-chain-view')).not.toBeInTheDocument();
  });
});
