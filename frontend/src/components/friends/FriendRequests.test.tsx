/* Purpose: Verify the UC-21 friend request inbox handles empty, incoming, outgoing, and disabled action states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FriendRequests } from './FriendRequests';

describe('FriendRequests', () => {
  it('renders the empty state without requests', () => {
    render(
      <FriendRequests
        errorMessage="Requests are temporarily unavailable."
        incomingRequests={[]}
        outgoingRequests={[]}
      />
    );

    expect(screen.getByTestId('friend-requests-empty')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/temporarily unavailable/i);
  });

  it('renders incoming and outgoing requests and invokes response handlers', async () => {
    const user = userEvent.setup();
    const onAccept = vi.fn();
    const onDecline = vi.fn();

    render(
      <FriendRequests
        acceptingRequestId="request-accepting"
        errorMessage="Request acceptance failed."
        incomingRequests={[
          {
            expiresAt: '2026-03-22T20:00:00.000Z',
            requestId: 'request-accepting',
            requesterUserId: 'requester-1',
            status: 'pending',
            username: 'incoming_one'
          },
          {
            expiresAt: '2026-03-22T20:00:00.000Z',
            requestId: 'request-open',
            requesterUserId: 'requester-2',
            status: 'pending',
            username: 'incoming_two'
          }
        ]}
        onAccept={onAccept}
        onDecline={onDecline}
        outgoingRequests={[
          {
            expiresAt: '2026-03-22T20:00:00.000Z',
            recipientUserId: 'recipient-1',
            requestId: 'request-outgoing',
            status: 'pending',
            username: 'outgoing_one'
          }
        ]}
      />
    );

    expect(screen.getByTestId('friend-requests')).toBeInTheDocument();
    expect(screen.getByText(/awaiting response/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /accepting/i })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent(/acceptance failed/i);

    await user.click(screen.getAllByRole('button', { name: /^accept$/i })[0]);
    await user.click(screen.getAllByRole('button', { name: /^decline$/i })[1]);

    expect(onAccept).toHaveBeenCalledWith('request-open');
    expect(onDecline).toHaveBeenCalledWith('request-open');
  });
});
