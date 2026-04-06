import assert from 'node:assert/strict';
import test from 'node:test';
import { createMockRequest, createMockResponse } from '../helpers/mock-http.js';
import { createCurrentMatchController } from '../../src/api/currentMatchController.js';
import { createDisconnectDiagnosticsController } from '../../src/api/disconnectDiagnosticsController.js';
import { createReconnectController } from '../../src/api/reconnectController.js';
import { createMatchRuntimeService } from '../../src/services/validation/matchRuntimeService.js';

function createClock() {
  return {
    now: () => new Date('2026-04-02T00:00:00.000Z')
  };
}

test('current match controller returns 204, payload defaults, and forwards errors', () => {
  const emptyResponse = createMockResponse();
  createCurrentMatchController({
    matchRuntimeService: {
      findLatestMatchForActor() {
        return null;
      }
    }
  }).get(
    createMockRequest({ url: '/api/matches/current' }),
    emptyResponse,
    () => {}
  );
  assert.equal(emptyResponse.statusCode, 204);

  const response = createMockResponse();
  createCurrentMatchController({
    matchRuntimeService: {
      findLatestMatchForActor() {
        return {
          match: {
            matchId: 'match-1'
          },
          participant: {
            participantId: 'participant-1'
          }
        };
      }
    }
  }).get(
    createMockRequest({ url: '/api/matches/current' }),
    response,
    () => {}
  );
  assert.deepEqual(response._getJSONData(), {
    currentPlayerId: null,
    matchId: 'match-1',
    matchMode: 'ranked',
    matchStatus: 'active',
    participantId: 'participant-1',
    turnId: null
  });

  let forwardedError = null;
  createCurrentMatchController({
    matchRuntimeService: {
      findLatestMatchForActor() {
        throw new Error('boom');
      }
    }
  }).get(
    createMockRequest({ url: '/api/matches/current' }),
    createMockResponse(),
    (error) => {
      forwardedError = error;
    }
  );
  assert.equal(forwardedError?.message, 'boom');
});

test('disconnect diagnostics controller returns summaries and forwards errors', () => {
  const response = createMockResponse();
  createDisconnectDiagnosticsController({
    disconnectDiagnosticsRecorder: {
      summarize(matchId) {
        return { matchId, reconnectAttemptCount: 1 };
      }
    }
  }).get(
    { params: { matchId: 'match-1' } },
    response,
    () => {}
  );
  assert.deepEqual(response._getJSONData(), { matchId: 'match-1', reconnectAttemptCount: 1 });

  let forwardedError = null;
  createDisconnectDiagnosticsController({
    disconnectDiagnosticsRecorder: {
      summarize() {
        throw new Error('summary failed');
      }
    }
  }).get(
    { params: { matchId: 'match-2' } },
    createMockResponse(),
    (error) => {
      forwardedError = error;
    }
  );
  assert.equal(forwardedError?.message, 'summary failed');
});

test('reconnect controller uses body and participant fallbacks and forwards errors', () => {
  const response = createMockResponse();
  createReconnectController({
    reconnectService: {
      reconnect(payload) {
        assert.equal(payload.participantId, 'participant-body');
        return {
          status: 200,
          body: { reconnectStatus: 'restored' }
        };
      }
    }
  }).post(
    {
      body: { participantId: 'participant-body' },
      matchActor: { accountId: 'account-1' },
      matchParticipant: { participantId: 'participant-header' },
      params: { matchId: 'match-1' }
    },
    response,
    () => {}
  );
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response._getJSONData(), { reconnectStatus: 'restored' });

  const fallbackResponse = createMockResponse();
  createReconnectController({
    reconnectService: {
      reconnect(payload) {
        assert.equal(payload.participantId, 'participant-header');
        return {
          status: 202,
          body: { reconnectStatus: 'queued' }
        };
      }
    }
  }).post(
    {
      body: {},
      matchActor: { accountId: 'account-1' },
      matchParticipant: { participantId: 'participant-header' },
      params: { matchId: 'match-1' }
    },
    fallbackResponse,
    () => {}
  );
  assert.equal(fallbackResponse.statusCode, 202);

  let forwardedError = null;
  createReconnectController({
    reconnectService: {
      reconnect() {
        throw new Error('reconnect failed');
      }
    }
  }).post(
    {
      body: {},
      matchActor: { accountId: 'account-1' },
      matchParticipant: { participantId: 'participant-header' },
      params: { matchId: 'match-1' }
    },
    createMockResponse(),
    (error) => {
      forwardedError = error;
    }
  );
  assert.equal(forwardedError?.message, 'reconnect failed');
});

test('match runtime service finds the latest active match for registered and guest actors', () => {
  const runtime = createMatchRuntimeService({ clock: createClock() });
  runtime.createMatch({
    currentPlayerId: '8478402',
    createdAt: '2026-04-01T00:00:00.000Z',
    matchId: 'match-inactive',
    participants: [{ accountId: 'account-1', participantId: 'participant-1', role: 'registered_user' }],
    status: 'completed',
    turnId: 'turn-1'
  });
  runtime.createMatch({
    currentPlayerId: '8478402',
    createdAt: '2026-04-02T00:00:00.000Z',
    matchId: 'match-active',
    participants: [{ accountId: 'account-1', participantId: 'participant-2', role: 'registered_user' }],
    status: 'active',
    turnId: 'turn-2'
  });
  runtime.createMatch({
    currentPlayerId: '8478402',
    createdAt: '2026-04-03T00:00:00.000Z',
    matchId: 'match-guest',
    participants: [{ guestSessionId: 'guest-1', participantId: 'participant-guest', role: 'guest_user' }],
    turnId: 'turn-3'
  });

  const registered = runtime.findLatestMatchForActor({
    accountId: 'account-1',
    role: 'registered_user'
  });
  assert.equal(registered.match.matchId, 'match-active');
  assert.equal(registered.participant.participantId, 'participant-2');

  const guest = runtime.findLatestMatchForActor({
    guestSessionId: 'guest-1',
    role: 'guest_user'
  });
  assert.equal(guest.match.matchId, 'match-guest');
  assert.equal(guest.participant.participantId, 'participant-guest');

  assert.equal(
    runtime.findLatestMatchForActor({
      role: 'spectator'
    }),
    null
  );
});

test('match runtime service falls back to newest non-active match and returns clones', () => {
  const runtime = createMatchRuntimeService({ clock: createClock() });
  runtime.createMatch({
    currentPlayerId: '8478402',
    createdAt: '2026-04-01T00:00:00.000Z',
    matchId: 'match-completed-older',
    participants: [{ accountId: 'account-9', participantId: 'participant-9', role: 'registered_user' }],
    status: 'completed',
    turnId: 'turn-1'
  });
  runtime.createMatch({
    currentPlayerId: '8478402',
    createdAt: '2026-04-02T00:00:00.000Z',
    matchId: 'match-completed-newer',
    participants: [{ accountId: 'account-9', participantId: 'participant-10', role: 'registered_user' }],
    status: 'cancelled',
    turnId: 'turn-2'
  });

  const latest = runtime.findLatestMatchForActor({
    accountId: 'account-9',
    role: 'registered_user'
  });
  assert.equal(latest.match.matchId, 'match-completed-newer');
  assert.equal(latest.participant.participantId, 'participant-10');

  latest.match.matchId = 'mutated';
  latest.participant.participantId = 'mutated';

  const readAgain = runtime.findLatestMatchForActor({
    accountId: 'account-9',
    role: 'registered_user'
  });
  assert.equal(readAgain.match.matchId, 'match-completed-newer');
  assert.equal(readAgain.participant.participantId, 'participant-10');
});

test('match runtime service sorts active matches ahead of non-active matches regardless of insertion order', () => {
  const runtime = createMatchRuntimeService({ clock: createClock() });
  runtime.createMatch({
    currentPlayerId: '8478402',
    createdAt: '2026-04-03T00:00:00.000Z',
    matchId: 'match-active-first',
    participants: [{ accountId: 'account-11', participantId: 'participant-11', role: 'registered_user' }],
    status: 'active',
    turnId: 'turn-1'
  });
  runtime.createMatch({
    currentPlayerId: '8478402',
    createdAt: '2026-04-04T00:00:00.000Z',
    matchId: 'match-completed-second',
    participants: [{ accountId: 'account-11', participantId: 'participant-12', role: 'registered_user' }],
    status: 'completed',
    turnId: 'turn-2'
  });

  const latest = runtime.findLatestMatchForActor({
    accountId: 'account-11',
    role: 'registered_user'
  });
  assert.equal(latest.match.matchId, 'match-active-first');
});
