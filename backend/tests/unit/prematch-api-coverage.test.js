/* Purpose: Close UC-12 pre-match API controller and auth-guard branch coverage gaps. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createPrematchPowerupLoadoutController } from '../../src/api/prematch/powerupLoadoutController.js';
import { createRequireMatchParticipant } from '../../src/api/prematch/requireMatchParticipant.js';
import { GUEST_SESSION_STATUS } from '../../src/models/guest/guestSessionModel.js';
import { ROLES } from '../../src/security/roles.js';

function createMockResponse() {
  return {
    body: null,
    statusCode: null,
    json(payload) {
      this.body = payload;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    }
  };
}

test('prematch powerup loadout controller handles get and put success/error branches', async () => {
  const calls = [];
  const controller = createPrematchPowerupLoadoutController({
    prematchPowerupLoadoutService: {
      getSelectionState(payload) {
        calls.push(['getSelectionState', payload]);
        return {
          body: {
            ok: true
          },
          httpStatus: 200
        };
      },
      async saveLoadout(payload) {
        calls.push(['saveLoadout', payload]);
        return {
          body: {
            saveStatus: 'confirmed'
          },
          httpStatus: 200
        };
      }
    }
  });

  const response = createMockResponse();
  await controller.getSelectionState(
    {
      params: {
        matchId: 'match-1'
      },
      prematchParticipant: {
        participantId: 'account:1'
      }
    },
    response,
    () => {}
  );
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, {
    ok: true
  });

  const putResponse = createMockResponse();
  await controller.putLoadout(
    {
      body: {
        selectedPowerupIds: ['powerup-double-down']
      },
      params: {
        matchId: 'match-1'
      },
      prematchParticipant: {
        participantId: 'account:1'
      }
    },
    putResponse,
    () => {}
  );
  assert.equal(putResponse.statusCode, 200);
  assert.equal(putResponse.body.saveStatus, 'confirmed');
  assert.deepEqual(calls[0], [
    'getSelectionState',
    {
      matchId: 'match-1',
      participantId: 'account:1'
    }
  ]);
  assert.deepEqual(calls[1], [
    'saveLoadout',
    {
      matchId: 'match-1',
      participantId: 'account:1',
      selectedPowerupIds: ['powerup-double-down']
    }
  ]);

  const invalidRequestController = createPrematchPowerupLoadoutController({
    prematchPowerupLoadoutService: {
      getSelectionState() {
        throw new Error('selection-failed');
      },
      async saveLoadout() {
        throw new Error('save-failed');
      }
    }
  });

  let forwardedError = null;
  await invalidRequestController.getSelectionState(
    {
      params: {
        matchId: 'match-2'
      },
      prematchParticipant: {
        participantId: 'account:2'
      }
    },
    createMockResponse(),
    (error) => {
      forwardedError = error;
    }
  );
  assert.match(forwardedError.message, /selection-failed/i);

  let invalidBodyError = null;
  await invalidRequestController.putLoadout(
    {
      body: {
        selectedPowerupIds: 'powerup-double-down'
      },
      params: {
        matchId: 'match-2'
      },
      prematchParticipant: {
        participantId: 'account:2'
      }
    },
    createMockResponse(),
    (error) => {
      invalidBodyError = error;
    }
  );
  assert.equal(invalidBodyError.errorCode, 'PREMATCH_INVALID_REQUEST');
  assert.equal(invalidBodyError.status, 400);

  let saveError = null;
  await invalidRequestController.putLoadout(
    {
      body: {
        selectedPowerupIds: []
      },
      params: {
        matchId: 'match-2'
      },
      prematchParticipant: {
        participantId: 'account:2'
      }
    },
    createMockResponse(),
    (error) => {
      saveError = error;
    }
  );
  assert.match(saveError.message, /save-failed/i);
});

test('requireMatchParticipant guard rejects non-participant roles and invalid guest credentials while allowing valid participant access', () => {
  const guard = createRequireMatchParticipant({
    authenticatedSessionModel: {
      findById(sessionId) {
        if (sessionId === 'role-mismatch') {
          return {
            accountId: 'account-1',
            role: ROLES.GUEST_USER,
            status: 'active'
          };
        }
        if (sessionId === 'registered-ok') {
          return {
            accountId: 'account-1',
            role: ROLES.REGISTERED_USER,
            status: 'active'
          };
        }
        return null;
      }
    },
    guestSessionModel: {
      findById(guestSessionId) {
        if (guestSessionId === 'guest-ok') {
          return {
            guestSessionId,
            status: GUEST_SESSION_STATUS.ACTIVE
          };
        }
        return {
          guestSessionId,
          status: GUEST_SESSION_STATUS.TERMINATED
        };
      }
    },
    prematchPowerupLoadoutService: {
      hasSetupSession({ participantId }) {
        return participantId !== 'account:blocked';
      }
    }
  });

  let roleMismatchError = null;
  guard(
    {
      headers: {
        'x-session-id': 'role-mismatch'
      },
      params: {
        matchId: 'match-1'
      }
    },
    {},
    (error) => {
      roleMismatchError = error;
    }
  );
  assert.equal(roleMismatchError.errorCode, 'PREMATCH_PARTICIPANT_FORBIDDEN');
  assert.equal(roleMismatchError.status, 403);

  let invalidGuestError = null;
  guard(
    {
      headers: {
        'x-guest-session-id': 'guest-bad',
        'x-player-role': ROLES.GUEST_USER
      },
      params: {
        matchId: 'match-1'
      }
    },
    {},
    (error) => {
      invalidGuestError = error;
    }
  );
  assert.equal(invalidGuestError.errorCode, 'PREMATCH_AUTHENTICATION_REQUIRED');
  assert.equal(invalidGuestError.status, 401);

  let missingGuestSessionIdError = null;
  guard(
    {
      headers: {
        'x-player-role': ROLES.GUEST_USER
      },
      params: {
        matchId: 'match-1'
      }
    },
    {},
    (error) => {
      missingGuestSessionIdError = error;
    }
  );
  assert.equal(missingGuestSessionIdError.errorCode, 'PREMATCH_AUTHENTICATION_REQUIRED');
  assert.equal(missingGuestSessionIdError.status, 401);

  const request = {
    headers: {
      'x-session-id': 'registered-ok'
    },
    params: {
      matchId: 'match-1'
    }
  };
  let successError = 'not-called';
  guard(
    request,
    {},
    (error) => {
      successError = error ?? null;
    }
  );
  assert.equal(successError, null);
  assert.deepEqual(request.prematchParticipant, {
    participantId: 'account:account-1',
    participantRole: ROLES.REGISTERED_USER
  });
});
