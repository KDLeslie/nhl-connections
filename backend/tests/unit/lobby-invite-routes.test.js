/* Purpose: Cover UC-19 invite-route response mapping branches with an isolated Express app. */
import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { errorHandler } from '../../src/api/error-handler.js';
import { createLobbyInviteRouter } from '../../src/api/lobbyInviteRoutes.js';
import { getReceivedLobbyInvites, postLobbyInvites, startTestServer } from '../helpers/http.js';

function createLobbyInviteRouterApp() {
  const app = express();
  app.use(express.json());
  app.use((request, _response, next) => {
    request.authenticatedSession = {
      accountId: 'account-host'
    };
    next();
  });
  app.use('/api', createLobbyInviteRouter({
    lobbyInviteService: {
      acceptInvite() {
        return {
          inviteCode: 'INVITE123',
          inviteId: 'invite-1',
          inviteLink: 'https://example.test/lobbies/join/INVITE123',
          joinStatus: 'joined',
          lobbyId: 'LOBBY-ROUTE',
          reservationExpiresAt: '2026-03-15T18:02:00.000Z'
        };
      },
      createInvites() {
        return {
          invites: [
            {
              deliveries: [],
              expiresAt: '2026-03-16T18:00:00.000Z',
              friendPlayerId: 'account-friend',
              inviteId: 'invite-1',
              status: 'pending'
            }
          ],
          lobbyId: 'LOBBY-ROUTE'
        };
      },
      listReceivedInvites() {
        return [
          {
            expiresAt: '2026-03-16T18:00:00.000Z',
            inviteCode: 'INVITE123',
            inviteId: 'invite-2',
            inviteLink: 'https://example.test/lobbies/join/INVITE123',
            inviterDisplayName: 'friend_alpha',
            lobbyId: 'LOBBY-ROUTE',
            message: 'Join us',
            opensAsSpectator: true,
            reservationExpiresAt: null,
            sentAt: '2026-03-15T18:00:00.000Z',
            status: 'delivered'
          }
        ];
      },
      listFriends() {
        return [];
      }
    },
    lobbyRateLimitMiddleware: {
      limitBySession() {
        return (_request, _response, next) => {
          next();
        };
      }
    },
    requireRole: {
      requireRole() {
        return (_request, _response, next) => {
          next();
        };
      }
    }
  }));
  app.use(errorHandler);

  return app;
}

test('lobby invite router omits deliveryChannel when no delivery attempts have been recorded', async () => {
  const server = await startTestServer(createLobbyInviteRouterApp());

  try {
    const response = await postLobbyInvites(
      server.baseUrl,
      'LOBBY-ROUTE',
      {
        friendIds: ['account-friend']
      }
    );

    assert.equal(response.status, 201);
    assert.deepEqual(response.body, {
      invites: [
        {
          expiresAt: '2026-03-16T18:00:00.000Z',
          friendId: 'account-friend',
          inviteId: 'invite-1',
          status: 'pending'
        }
      ],
      lobbyId: 'LOBBY-ROUTE'
    });
    assert.equal('deliveryChannel' in response.body.invites[0], false);
  } finally {
    await server.close();
  }
});

test('lobby invite router exposes the received-invite inbox for the active account', async () => {
  const server = await startTestServer(createLobbyInviteRouterApp());

  try {
    const response = await getReceivedLobbyInvites(server.baseUrl);

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      invites: [
        {
          expiresAt: '2026-03-16T18:00:00.000Z',
          inviteCode: 'INVITE123',
          inviteId: 'invite-2',
          inviteLink: 'https://example.test/lobbies/join/INVITE123',
          inviterDisplayName: 'friend_alpha',
          lobbyId: 'LOBBY-ROUTE',
          message: 'Join us',
          opensAsSpectator: true,
          reservationExpiresAt: null,
          sentAt: '2026-03-15T18:00:00.000Z',
          status: 'delivered'
        }
      ]
    });
  } finally {
    await server.close();
  }
});

test('lobby invite router forwards received-invite inbox failures through error middleware', async () => {
  const app = express();

  app.use(express.json());
  app.use((request, _response, next) => {
    request.authenticatedSession = {
      accountId: 'account-host'
    };
    next();
  });
  app.use('/api', createLobbyInviteRouter({
    lobbyInviteService: {
      acceptInvite() {
        return {
          inviteCode: 'INVITE123',
          inviteId: 'invite-1',
          inviteLink: 'https://example.test/lobbies/join/INVITE123',
          joinStatus: 'joined',
          lobbyId: 'LOBBY-ROUTE',
          reservationExpiresAt: '2026-03-15T18:02:00.000Z'
        };
      },
      createInvites() {
        return {
          invites: [],
          lobbyId: 'LOBBY-ROUTE'
        };
      },
      listFriends() {
        return [];
      },
      listReceivedInvites() {
        throw new Error('received invite lookup failed');
      }
    },
    lobbyRateLimitMiddleware: {
      limitBySession() {
        return (_request, _response, next) => {
          next();
        };
      }
    },
    requireRole: {
      requireRole() {
        return (_request, _response, next) => {
          next();
        };
      }
    }
  }));
  app.use(errorHandler);
  const server = await startTestServer(app);

  try {
    const response = await getReceivedLobbyInvites(server.baseUrl);

    assert.equal(response.status, 500);
    assert.deepEqual(response.body, {
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'The server could not complete the request.'
    });
  } finally {
    await server.close();
  }
});
