/* Purpose: Verify UC-20 spectate invite routes map responses and forward service failures through error middleware. */
import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { errorHandler } from '../../src/api/error-handler.js';
import { createSpectateInviteRouter } from '../../src/api/spectate/spectateInviteRoutes.js';
import {
  getSpectateInviteFriends,
  postSpectateInviteAccept,
  postSpectateInvites,
  startTestServer
} from '../helpers/http.js';

function createSpectateInviteRouterApp(overrides = {}) {
  const app = express();
  const requireRoleCalls = [];

  app.use(express.json());
  app.use((request, _response, next) => {
    request.authenticatedSession = {
      accountId: 'account-host'
    };
    next();
  });
  app.use('/api', createSpectateInviteRouter({
    requireRole: {
      requireRole(role, options) {
        requireRoleCalls.push({
          options,
          role
        });
        return (_request, _response, next) => {
          next();
        };
      }
    },
    spectateInviteAcceptanceService: overrides.spectateInviteAcceptanceService ?? {
      acceptInvite() {
        return {
          connected: true,
          inviteId: 'invite-accept',
          matchId: 'match-route',
          spectatorUserId: 'account-friend',
          status: 'accepted'
        };
      }
    },
    spectateInviteService: overrides.spectateInviteService ?? {
      createInvites() {
        return {
          invites: [
            {
              deliveryChannel: 'mixed',
              deliveryStatus: 'delivered',
              expiresAt: '2026-03-25T18:00:00.000Z',
              friendUserId: 'account-friend',
              inviteId: 'invite-create',
              matchId: 'match-route',
              senderUserId: 'account-host',
              status: 'delivered'
            }
          ],
          matchId: 'match-route'
        };
      },
      listInviteableFriends() {
        return [
          {
            activeInviteStatus: 'queued',
            displayName: 'Online Friend',
            inviteState: 'retry_available',
            isOnline: true,
            lastSeenAt: '2026-03-24T17:59:00.000Z',
            userId: 'account-friend'
          }
        ];
      }
    }
  }));
  app.use(errorHandler);

  return {
    app,
    requireRoleCalls
  };
}

test('spectate invite router maps friend-list, create, and accept responses and enforces registered-user gating', async () => {
  const { app, requireRoleCalls } = createSpectateInviteRouterApp();
  const server = await startTestServer(app);

  try {
    const friendsResponse = await getSpectateInviteFriends(server.baseUrl, 'match-route');
    assert.equal(friendsResponse.status, 200);
    assert.deepEqual(friendsResponse.body, {
      friends: [
        {
          activeInviteStatus: 'queued',
          displayName: 'Online Friend',
          inviteState: 'retry_available',
          isOnline: true,
          lastSeenAt: '2026-03-24T17:59:00.000Z',
          userId: 'account-friend'
        }
      ],
      matchId: 'match-route'
    });

    const createResponse = await postSpectateInvites(
      server.baseUrl,
      'match-route',
      {
        friendUserIds: ['account-friend']
      }
    );
    assert.equal(createResponse.status, 200);
    assert.deepEqual(createResponse.body, {
      invites: [
        {
          deliveryChannel: 'mixed',
          deliveryStatus: 'delivered',
          expiresAt: '2026-03-25T18:00:00.000Z',
          friendUserId: 'account-friend',
          inviteId: 'invite-create',
          matchId: 'match-route',
          senderUserId: 'account-host',
          status: 'delivered'
        }
      ],
      matchId: 'match-route'
    });

    const acceptResponse = await postSpectateInviteAccept(
      server.baseUrl,
      'match-route',
      'invite-accept'
    );
    assert.equal(acceptResponse.status, 200);
    assert.deepEqual(acceptResponse.body, {
      connected: true,
      inviteId: 'invite-accept',
      matchId: 'match-route',
      spectatorUserId: 'account-friend',
      status: 'accepted'
    });

    assert.equal(requireRoleCalls.length, 1);
    assert.equal(requireRoleCalls[0].role, 'registered_user');
    assert.match(requireRoleCalls[0].options.forbiddenMessage, /registered players/i);
    assert.match(requireRoleCalls[0].options.unauthorizedMessage, /log in/i);
  } finally {
    await server.close();
  }
});

test('spectate invite router forwards friend-list, create, and accept failures to error middleware', async () => {
  const { app } = createSpectateInviteRouterApp({
    spectateInviteAcceptanceService: {
      acceptInvite() {
        throw new Error('accept failed');
      }
    },
    spectateInviteService: {
      createInvites() {
        throw new Error('create failed');
      },
      listInviteableFriends() {
        throw new Error('list failed');
      }
    }
  });
  const server = await startTestServer(app);

  try {
    const listResponse = await getSpectateInviteFriends(server.baseUrl, 'match-route');
    assert.equal(listResponse.status, 500);
    assert.deepEqual(listResponse.body, {
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'The server could not complete the request.'
    });

    const createResponse = await postSpectateInvites(
      server.baseUrl,
      'match-route',
      {
        friendUserIds: ['account-friend']
      }
    );
    assert.equal(createResponse.status, 500);
    assert.deepEqual(createResponse.body, {
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'The server could not complete the request.'
    });

    const acceptResponse = await postSpectateInviteAccept(
      server.baseUrl,
      'match-route',
      'invite-accept'
    );
    assert.equal(acceptResponse.status, 500);
    assert.deepEqual(acceptResponse.body, {
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'The server could not complete the request.'
    });
  } finally {
    await server.close();
  }
});
