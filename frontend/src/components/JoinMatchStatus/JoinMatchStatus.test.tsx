/* Purpose: Verify UC-05 JoinMatchStatus feedback rendering for idle, accepted, and rejected action branches. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { MatchJoinResult } from '../../services/matchJoin';
import { JoinMatchStatus } from './JoinMatchStatus';

describe('JoinMatchStatus', () => {
  it('renders idle guidance before any join result is available', () => {
    render(<JoinMatchStatus result={null} />);

    expect(screen.getByTestId('join-status-idle')).toBeInTheDocument();
    expect(screen.getByText(/choose random match or private lobby/i)).toBeInTheDocument();
  });

  it('renders accepted join details including session type', () => {
    render(
      <JoinMatchStatus
        result={{
          matchId: 'PUBLIC-123',
          matchStatus: 'forming',
          playerSlotId: 'participant-abc',
          realtimeEndpoint: '/realtime/matches',
          sessionType: 'guest',
          status: 'accepted'
        }}
      />
    );

    expect(screen.getByTestId('join-status-accepted')).toBeInTheDocument();
    expect(screen.getByText(/public-123/i)).toBeInTheDocument();
    expect(screen.getByText(/session type: guest/i)).toBeInTheDocument();
  });

  it('renders rejected join actions and reports clicked alternatives', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(
      <JoinMatchStatus
        onAction={onAction}
        result={{
          message: 'No suitable match was found before timeout.',
          options: ['keep_searching', 'create_new_lobby'],
          reason: 'timeout',
          status: 'rejected'
        }}
      />
    );

    expect(screen.getByTestId('join-status-rejected')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /keep searching/i }));
    await user.click(screen.getByRole('button', { name: /create new lobby/i }));

    expect(onAction).toHaveBeenCalledTimes(2);
    expect(onAction).toHaveBeenNthCalledWith(1, 'keep_searching');
    expect(onAction).toHaveBeenNthCalledWith(2, 'create_new_lobby');
  });

  it('renders rejected feedback without action buttons when no options are present', () => {
    render(
      <JoinMatchStatus
        result={{
          message: 'No further action is available.',
          reason: 'connection_failed',
          status: 'rejected'
        }}
      />
    );

    expect(screen.getByTestId('join-status-rejected')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('falls back to raw message and formatted action text for unknown reason/action keys', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    const customResult = {
      message: 'Custom backend message.',
      options: ['custom_retry_path'],
      reason: 'custom_reason_not_mapped',
      status: 'rejected'
    } as unknown as MatchJoinResult;

    render(
      <JoinMatchStatus
        onAction={onAction}
        result={customResult}
      />
    );

    expect(screen.getByText('Custom backend message.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /custom retry path/i }));
    expect(onAction).toHaveBeenCalledWith('custom_retry_path');
  });
});
