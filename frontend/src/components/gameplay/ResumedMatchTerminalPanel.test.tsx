/* Purpose: Verify resumed terminal panel timeout loading, rematch actions, and fallback messaging. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ResumedMatchTerminalPanel } from './ResumedMatchTerminalPanel';

const getMatchTimeoutResultMock = vi.hoisted(() => vi.fn());
const timeoutResultBannerMock = vi.hoisted(() => vi.fn());
const matchResultsPageMock = vi.hoisted(() => vi.fn());

vi.mock('../../services/timeout/timeoutApi', () => ({
  getMatchTimeoutResult: (...args: unknown[]) => getMatchTimeoutResultMock(...args)
}));

vi.mock('../timeout/TimeoutResultBanner', () => ({
  TimeoutResultBanner: (props: unknown) => {
    timeoutResultBannerMock(props);
    return <div data-testid="timeout-result-banner" />;
  }
}));

vi.mock('../../pages/MatchResultsPage', () => ({
  MatchResultsPage: (props: unknown) => {
    matchResultsPageMock(props);
    return <div data-testid="match-results-page" />;
  }
}));

describe('ResumedMatchTerminalPanel', () => {
  it('loads timeout details, renders rematch button for private lobbies, and invokes actions', async () => {
    const user = userEvent.setup();
    const onLeave = vi.fn().mockResolvedValue(undefined);
    const onRequestRematch = vi.fn().mockResolvedValue(undefined);

    getMatchTimeoutResultMock.mockResolvedValue({
      matchId: 'match-1',
      outcome: 'eliminated',
      participantId: 'participant-1',
      reason: 'timeout',
      resolvedAt: '2026-04-01T12:00:00.000Z',
      winnerParticipantId: null
    });

    render(
      <ResumedMatchTerminalPanel
        matchId="match-1"
        matchMode="private_lobby"
        onLeave={onLeave}
        onRequestRematch={onRequestRematch}
        participantId="participant-1"
        profileSessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        sessionContext={{
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    expect(screen.getByTestId('resumed-terminal-match-shell')).toBeInTheDocument();
    expect(screen.getByText('Completed Private Match')).toBeInTheDocument();
    expect(screen.getByText('Status: completed')).toBeInTheDocument();
    expect(screen.getByText('Participant slot: participant-1')).toBeInTheDocument();
    expect(screen.getByTestId('timeout-result-banner')).toBeInTheDocument();
    expect(screen.getByTestId('match-results-page')).toBeInTheDocument();

    await waitFor(() => {
      expect(getMatchTimeoutResultMock).toHaveBeenCalledWith('match-1', {
        participantId: 'participant-1',
        playerType: 'registered_user',
        sessionId: 'session-1'
      });
    });

    await waitFor(() => {
      expect(timeoutResultBannerMock).toHaveBeenCalledWith({
        currentParticipantId: 'participant-1',
        timeoutResult: {
          matchId: 'match-1',
          outcome: 'eliminated',
          participantId: 'participant-1',
          reason: 'timeout',
          resolvedAt: '2026-04-01T12:00:00.000Z',
          winnerParticipantId: null
        }
      });
    });

    expect(matchResultsPageMock).toHaveBeenCalledWith({
      matchId: 'match-1',
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    });

    await user.click(screen.getByRole('button', { name: /request rematch/i }));
    await user.click(screen.getByRole('button', { name: /leave to home/i }));

    expect(onRequestRematch).toHaveBeenCalledTimes(1);
    expect(onLeave).toHaveBeenCalledTimes(1);
  });

  it('shows fallback timeout message on load failure and hides rematch for non-private modes', async () => {
    const user = userEvent.setup();
    const onLeave = vi.fn().mockResolvedValue(undefined);

    getMatchTimeoutResultMock.mockRejectedValue(new Error('timeout unavailable'));

    render(
      <ResumedMatchTerminalPanel
        matchId="match-2"
        matchMode="ranked"
        onLeave={onLeave}
        participantId="participant-2"
        sessionContext={{
          participantId: 'participant-2',
          playerType: 'registered_user',
          sessionId: 'session-2'
        }}
      />
    );

    expect(screen.getByText('Completed Match')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /request rematch/i })).not.toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        'This match has already ended. Final outcome details are loading or unavailable.'
      );
    });

    expect(matchResultsPageMock).toHaveBeenCalledWith({
      matchId: 'match-2',
      sessionContext: null
    });

    await user.click(screen.getByRole('button', { name: /leave to home/i }));
    expect(onLeave).toHaveBeenCalledTimes(1);
  });
});
