/* Purpose: Verify JoinMatchPage random/private submission flows, loading states, and retry action behavior. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JoinMatchPage } from './JoinMatchPage';

function createDeferred<T>() {
  let resolve: ((value: T) => void) | undefined;
  let reject: ((reason?: unknown) => void) | undefined;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });

  return {
    promise,
    reject,
    resolve
  };
}

describe('JoinMatchPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('handles random/private submit flows and only retries supported rejected actions', async () => {
    const user = userEvent.setup();
    const firstResponse = createDeferred<Response>();
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockImplementationOnce(async () => firstResponse.promise)
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            message: 'No suitable random match was found in time.',
            options: ['keep_searching'],
            reason: 'timeout',
            status: 'rejected'
          }),
          {
            status: 400
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            matchId: 'PUBLIC-1',
            matchStatus: 'forming',
            playerSlotId: 'participant-1',
            realtimeEndpoint: '/realtime/matches',
            sessionType: 'guest',
            status: 'accepted'
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            matchId: 'PRIVATE-1',
            matchStatus: 'forming',
            playerSlotId: 'participant-private',
            realtimeEndpoint: '/realtime/matches',
            sessionType: 'guest',
            status: 'accepted'
          }),
          {
            status: 200
          }
        )
      );

    render(
      <JoinMatchPage
        sessionContext={{
          guestSessionId: 'guest-session-1',
          playerType: 'guest_user'
        }}
      />
    );

    const joinButton = screen.getByRole('button', { name: /join match/i });
    expect(joinButton).toBeEnabled();
    expect(screen.queryByLabelText(/lobby code/i)).not.toBeInTheDocument();

    await user.click(joinButton);

    expect(joinButton).toBeDisabled();
    expect(joinButton).toHaveTextContent('Joining...');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const firstRequestInit = fetchMock.mock.calls[0][1] as RequestInit;
    const firstPayload = JSON.parse(String(firstRequestInit.body));
    const firstHeaders = firstRequestInit.headers as Record<string, string>;
    expect(firstPayload).toEqual(expect.objectContaining({ matchType: 'random' }));
    expect(firstPayload).not.toHaveProperty('lobbyCode');
    expect(firstHeaders['x-guest-session-id']).toBe('guest-session-1');
    expect(firstHeaders['x-player-role']).toBe('guest_user');

    firstResponse.resolve?.(
      new Response(
        JSON.stringify({
          message: 'Could not establish a realtime connection. Retry to join.',
          options: ['retry', 'create_new_lobby'],
          reason: 'connection_failed',
          status: 'rejected'
        }),
        {
          status: 400
        }
      )
    );

    await waitFor(() => {
      expect(screen.getByTestId('join-status-rejected')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /create new lobby/i }));
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /^retry$/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /keep searching/i })).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /keep searching/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(3);
    });
    await waitFor(() => {
      expect(screen.getByTestId('join-status-accepted')).toBeInTheDocument();
    });

    await user.click(screen.getByLabelText(/private lobby/i));
    const lobbyCodeInput = screen.getByLabelText(/lobby code/i);
    expect(joinButton).toBeDisabled();

    await user.type(lobbyCodeInput, '   ');
    expect(joinButton).toBeDisabled();

    await user.clear(lobbyCodeInput);
    await user.type(lobbyCodeInput, 'ABCD1234');
    expect(joinButton).toBeEnabled();

    await user.click(joinButton);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(4);
    });

    const privateRequestInit = fetchMock.mock.calls[3][1] as RequestInit;
    const privatePayload = JSON.parse(String(privateRequestInit.body));
    expect(privatePayload).toEqual(expect.objectContaining({
      lobbyCode: 'ABCD1234',
      matchType: 'private'
    }));

    await user.click(screen.getByLabelText(/random match/i));
    expect(screen.queryByLabelText(/lobby code/i)).not.toBeInTheDocument();
  });
});
