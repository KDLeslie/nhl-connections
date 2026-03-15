/* Purpose: Verify the frontend lobby event client broadcasts and unsubscribes private-lobby events correctly. */
import { describe, expect, it } from 'vitest';
import { createLobbyEventsClient } from './lobbyEvents';

describe('createLobbyEventsClient', () => {
  it('publishes cloned events to subscribers and supports unsubscribe', () => {
    const client = createLobbyEventsClient();
    const received: string[] = [];
    const unsubscribe = client.subscribe((event) => {
      received.push(`${event.type}:${event.lobbyId}`);
    });

    client.publish({
      lobbyId: 'LOBBY123',
      payload: {
        lobbyId: 'LOBBY123'
      },
      type: 'lobby.created'
    });
    unsubscribe();
    client.publish({
      lobbyId: 'LOBBY123',
      payload: {
        inviteCode: 'INVITE456',
        lobbyId: 'LOBBY123'
      },
      type: 'lobby.invite_regenerated'
    });

    expect(received).toEqual(['lobby.created:LOBBY123']);
    expect(client.listEvents()).toHaveLength(2);
  });
});
