/* Purpose: Close remaining coverage gaps for demo env parsing, demo practice challenge generation, and demo private-lobby starting player selection. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getDemoPlayerSelectionEnv } from '../../src/config/env.js';
import {
  createChallengeGenerationPolicy
} from '../../src/practice/services/challengeGenerationPolicy.js';
import { createLobbyErrorCatalog } from '../../src/services/lobbyErrorCatalog.js';
import { createLobbyRepository } from '../../src/services/lobbyRepository.js';
import { createPrivateLobbyStartService } from '../../src/services/privateLobbyStartService.js';

function createFixedClock(iso = '2026-04-09T12:00:00.000Z') {
  return {
    now() {
      return new Date(iso);
    }
  };
}

function seedPrivateLobby(lobbyRepository, overrides = {}) {
  lobbyRepository.seedLobby({
    connectedAt: '2026-04-09T11:59:00.000Z',
    createdAt: '2026-04-09T11:58:00.000Z',
    graceWindowExpiresAt: null,
    graceWindowStartedAt: null,
    hostAccountId: 'account-host',
    hostParticipantId: 'participant-host',
    inviteCode: 'INV-DEMO',
    inviteCredentials: [],
    inviteExpiresAt: '2026-04-10T11:58:00.000Z',
    inviteLink: '/lobbies/join/INV-DEMO',
    lobbyId: 'LOBBY-DEMO',
    matchStartedAt: null,
    participants: [
      {
        accountId: 'account-host',
        canInvite: true,
        joinedAt: '2026-04-09T11:58:00.000Z',
        participantId: 'participant-host',
        playerId: 'account:account-host',
        playerLabel: 'Host',
        removedAt: null,
        role: 'host'
      },
      {
        accountId: 'account-2',
        canInvite: false,
        joinedAt: '2026-04-09T11:58:30.000Z',
        participantId: 'participant-2',
        playerId: 'account:account-2',
        playerLabel: 'Guest',
        removedAt: null,
        role: 'invited'
      }
    ],
    settings: {
      maxPlayers: 4,
      powerupSlotsPerPlayer: 2,
      ruleVariants: [],
      turnTimerSeconds: 45
    },
    status: 'active',
    visibility: 'private',
    ...overrides
  });
}

test('demo player selection env parses comma lists, booleans, and optional strings with fallbacks', (t) => {
  const keys = [
    'DEMO_FIXED_PLAYERS_ACCOUNT_IDS',
    'DEMO_FIXED_PLAYERS_USERNAMES',
    'DEMO_FIXED_PLAYERS_ENABLED',
    'DEMO_MULTIPLAYER_START_PLAYER_ID',
    'DEMO_PRACTICE_END_PLAYER_ID',
    'DEMO_PRACTICE_START_PLAYER_ID'
  ];
  const previousEnv = Object.fromEntries(keys.map((key) => [key, process.env[key]]));

  t.after(() => {
    for (const key of keys) {
      if (typeof previousEnv[key] === 'string') {
        process.env[key] = previousEnv[key];
      } else {
        delete process.env[key];
      }
    }
  });

  for (const key of keys) {
    delete process.env[key];
  }

  process.env.DEMO_FIXED_PLAYERS_ACCOUNT_IDS = ' account-1, , account-2 ';
  process.env.DEMO_FIXED_PLAYERS_USERNAMES = ' user-a, user-b ';
  process.env.DEMO_FIXED_PLAYERS_ENABLED = ' TRUE ';
  // parseOptionalString coverage:
  // - undefined -> fallback (multiplayer)
  // - blank/whitespace -> fallback (practice end)
  // - non-empty string -> trimmed value (practice start)
  process.env.DEMO_PRACTICE_END_PLAYER_ID = '   ';
  process.env.DEMO_PRACTICE_START_PLAYER_ID = '  demo-practice-start  ';

  const env = getDemoPlayerSelectionEnv();
  assert.deepEqual(env.eligibleAccountIds, ['account-1', 'account-2']);
  assert.deepEqual(env.eligibleUsernames, ['user-a', 'user-b']);
  assert.equal(env.enabled, true);
  assert.equal(env.multiplayerStartPlayerId, '8478402');
  assert.equal(env.practiceEndPlayerId, '8471214');
  assert.equal(env.practiceStartPlayerId, 'demo-practice-start');
});

test('demo player selection env treats missing comma-delimited values as empty lists', (t) => {
  const keys = ['DEMO_FIXED_PLAYERS_ACCOUNT_IDS', 'DEMO_FIXED_PLAYERS_USERNAMES'];
  const previousEnv = Object.fromEntries(keys.map((key) => [key, process.env[key]]));

  t.after(() => {
    for (const key of keys) {
      if (typeof previousEnv[key] === 'string') {
        process.env[key] = previousEnv[key];
      } else {
        delete process.env[key];
      }
    }
  });

  delete process.env.DEMO_FIXED_PLAYERS_ACCOUNT_IDS;
  delete process.env.DEMO_FIXED_PLAYERS_USERNAMES;

  const env = getDemoPlayerSelectionEnv();
  assert.deepEqual(env.eligibleAccountIds, []);
  assert.deepEqual(env.eligibleUsernames, []);
});

test('challenge generation policy uses demo challenge when configured', () => {
  const clock = createFixedClock('2026-04-09T12:00:00.000Z');
  const policy = createChallengeGenerationPolicy({
    clock,
    demoPlayerSelection: {
      enabled: true,
      eligibleAccountIds: ['account-demo'],
      practiceEndPlayerId: '  player-b  ',
      practiceStartPlayerId: '  player-a  '
    },
    nhlValidationGateway: {
      findShortestPathLength() {
        return 2;
      },
      getPlayerById(playerId) {
        return {
          playerId
        };
      }
    }
  });

  const result = policy.generateChallenge({
    accountId: 'account-demo'
  });

  assert.equal(result.kind, 'success');
  assert.equal(result.challenge.startPlayerId, 'player-a');
  assert.equal(result.challenge.endPlayerId, 'player-b');
  assert.equal(result.challenge.shortestPathLength, 2);
  assert.equal(result.challenge.generatedAt, '2026-04-09T12:00:00.000Z');
});

test('challenge generation policy honors demo eligibility predicate', () => {
  const clock = createFixedClock('2026-04-09T12:00:00.000Z');
  const policy = createChallengeGenerationPolicy({
    clock,
    demoPlayerSelection: {
      enabled: true,
      isEligibleAccountId(accountId) {
        return accountId === 'account-demo';
      },
      practiceEndPlayerId: 'player-b',
      practiceStartPlayerId: 'player-a'
    },
    nhlValidationGateway: {
      findShortestPathLength() {
        return 2;
      },
      getPlayerById(playerId) {
        return {
          playerId
        };
      }
    }
  });

  const result = policy.generateChallenge({
    accountId: '  account-demo  '
  });

  assert.equal(result.kind, 'success');
  assert.equal(result.challenge.startPlayerId, 'player-a');
  assert.equal(result.challenge.endPlayerId, 'player-b');
});

test('challenge generation policy skips demo challenge when demo end player is missing', () => {
  const clock = createFixedClock('2026-04-09T12:00:00.000Z');
  const policy = createChallengeGenerationPolicy({
    clock,
    demoPlayerSelection: {
      enabled: true,
      eligibleAccountIds: new Set(['account-demo']),
      practiceEndPlayerId: 'player-b',
      practiceStartPlayerId: 'player-a'
    },
    nhlValidationGateway: {
      findShortestPathLength() {
        return 1;
      },
      getPlayerById(playerId) {
        return playerId === 'player-b' ? null : { playerId };
      }
    }
  });

  policy.queueOutcome({
    endPlayerId: 'queued-end',
    shortestPathLength: 1,
    startPlayerId: 'queued-start',
    type: 'success'
  });

  const result = policy.generateChallenge({
    accountId: 'account-demo'
  });

  assert.equal(result.kind, 'success');
  assert.equal(result.challenge.startPlayerId, 'queued-start');
});

test('challenge generation policy treats unknown demo eligible-account lists as ineligible', () => {
  const clock = createFixedClock('2026-04-09T12:00:00.000Z');
  const policy = createChallengeGenerationPolicy({
    clock,
    demoPlayerSelection: {
      enabled: true,
      eligibleAccountIds: { not: 'a set or array' },
      practiceEndPlayerId: 'player-b',
      practiceStartPlayerId: 'player-a'
    },
    nhlValidationGateway: {
      findShortestPathLength() {
        return 1;
      },
      getPlayerById(playerId) {
        return {
          playerId
        };
      }
    }
  });

  policy.queueOutcome({
    endPlayerId: 'queued-end',
    shortestPathLength: 1,
    startPlayerId: 'queued-start',
    type: 'success'
  });

  const result = policy.generateChallenge({
    accountId: 'account-demo'
  });

  assert.equal(result.kind, 'success');
  assert.equal(result.challenge.startPlayerId, 'queued-start');
});

test('challenge generation policy skips demo challenge when demo player ids are blank strings', () => {
  const clock = createFixedClock('2026-04-09T12:00:00.000Z');
  const policy = createChallengeGenerationPolicy({
    clock,
    demoPlayerSelection: {
      enabled: true,
      eligibleAccountIds: ['account-demo'],
      practiceEndPlayerId: '   ',
      practiceStartPlayerId: 'player-a'
    },
    nhlValidationGateway: {
      findShortestPathLength() {
        return 1;
      },
      getPlayerById(playerId) {
        return {
          playerId
        };
      }
    }
  });

  policy.queueOutcome({
    endPlayerId: 'queued-end',
    shortestPathLength: 1,
    startPlayerId: 'queued-start',
    type: 'success'
  });

  const result = policy.generateChallenge({
    accountId: 'account-demo'
  });

  assert.equal(result.kind, 'success');
  assert.equal(result.challenge.endPlayerId, 'queued-end');
});

test('challenge generation policy skips demo challenge when demo start and end players match', () => {
  const clock = createFixedClock('2026-04-09T12:00:00.000Z');
  const policy = createChallengeGenerationPolicy({
    clock,
    demoPlayerSelection: {
      enabled: true,
      eligibleAccountIds: ['account-demo'],
      practiceEndPlayerId: 'player-same',
      practiceStartPlayerId: '  player-same  '
    },
    nhlValidationGateway: {
      findShortestPathLength() {
        return 1;
      },
      getPlayerById(playerId) {
        return {
          playerId
        };
      }
    }
  });

  policy.queueOutcome({
    endPlayerId: 'queued-end',
    shortestPathLength: 1,
    startPlayerId: 'queued-start',
    type: 'success'
  });

  const result = policy.generateChallenge({
    accountId: 'account-demo'
  });

  assert.equal(result.kind, 'success');
  assert.equal(result.challenge.startPlayerId, 'queued-start');
});

test('challenge generation policy skips demo challenge when demo shortest path length is invalid', () => {
  const clock = createFixedClock('2026-04-09T12:00:00.000Z');
  const policy = createChallengeGenerationPolicy({
    clock,
    demoPlayerSelection: {
      enabled: true,
      eligibleAccountIds: ['account-demo'],
      practiceEndPlayerId: 'player-b',
      practiceStartPlayerId: 'player-a'
    },
    nhlValidationGateway: {
      findShortestPathLength() {
        return 0;
      },
      getPlayerById(playerId) {
        return {
          playerId
        };
      }
    }
  });

  policy.queueOutcome({
    endPlayerId: 'queued-end',
    shortestPathLength: 1,
    startPlayerId: 'queued-start',
    type: 'success'
  });

  const result = policy.generateChallenge({
    accountId: 'account-demo'
  });

  assert.equal(result.kind, 'success');
  assert.equal(result.challenge.endPlayerId, 'queued-end');
});

test('private lobby start service treats unknown demo eligibility lists as ineligible', () => {
  const lobbyRepository = createLobbyRepository();
  seedPrivateLobby(lobbyRepository, {
    lobbyId: 'LOBBY-DEMO-INELIGIBLE',
    inviteCode: 'INV-INELIGIBLE'
  });

  let createdMatch = null;
  const service = createPrivateLobbyStartService({
    clock: createFixedClock('2026-04-09T12:00:00.000Z'),
    demoPlayerSelection: {
      enabled: true,
      eligibleAccountIds: { not: 'a set or array' },
      multiplayerStartPlayerId: '  forced-player  '
    },
    errorCatalog: createLobbyErrorCatalog(),
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyEventsPublisher: {
      publish() {}
    },
    lobbyRepository,
    matchRuntimeService: {
      createMatch(match) {
        createdMatch = match;
        return {
          ...match,
          status: 'active'
        };
      },
      getMatch() {
        return null;
      }
    },
    playerRelationshipRepository: {
      listRelationships() {
        return [];
      }
    }
  });

  service.startMatch({
    lobbyId: 'LOBBY-DEMO-INELIGIBLE',
    sessionAccountId: 'account-host'
  });

  assert.equal(createdMatch.currentPlayerId, '8478402');
});

test('private lobby start service uses demo eligibility predicate when provided', () => {
  const lobbyRepository = createLobbyRepository();
  seedPrivateLobby(lobbyRepository, {
    lobbyId: 'LOBBY-DEMO-PREDICATE',
    inviteCode: 'INV-PREDICATE'
  });

  let createdMatch = null;
  const service = createPrivateLobbyStartService({
    clock: createFixedClock('2026-04-09T12:00:00.000Z'),
    demoPlayerSelection: {
      enabled: true,
      isEligibleAccountId(accountId) {
        return accountId === 'account-host';
      },
      multiplayerStartPlayerId: '  predicate-start-player  '
    },
    errorCatalog: createLobbyErrorCatalog(),
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyEventsPublisher: {
      publish() {}
    },
    lobbyRepository,
    matchRuntimeService: {
      createMatch(match) {
        createdMatch = match;
        return {
          ...match,
          status: 'active'
        };
      },
      getMatch() {
        return null;
      }
    }
  });

  service.startMatch({
    lobbyId: 'LOBBY-DEMO-PREDICATE',
    sessionAccountId: 'account-host'
  });

  assert.equal(createdMatch.currentPlayerId, 'predicate-start-player');
});

test('private lobby start service honors demo eligibility arrays', () => {
  const lobbyRepository = createLobbyRepository();
  seedPrivateLobby(lobbyRepository, {
    lobbyId: 'LOBBY-DEMO-ARRAY',
    inviteCode: 'INV-ARRAY'
  });

  let createdMatch = null;
  const service = createPrivateLobbyStartService({
    clock: createFixedClock('2026-04-09T12:00:00.000Z'),
    demoPlayerSelection: {
      enabled: true,
      eligibleAccountIds: ['account-host'],
      multiplayerStartPlayerId: 'array-start-player'
    },
    errorCatalog: createLobbyErrorCatalog(),
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyEventsPublisher: {
      publish() {}
    },
    lobbyRepository,
    matchRuntimeService: {
      createMatch(match) {
        createdMatch = match;
        return {
          ...match,
          status: 'active'
        };
      },
      getMatch() {
        return null;
      }
    }
  });

  service.startMatch({
    lobbyId: 'LOBBY-DEMO-ARRAY',
    sessionAccountId: 'account-host'
  });

  assert.equal(createdMatch.currentPlayerId, 'array-start-player');
});

test('private lobby start service honors demo multiplayer forced starting player id when eligible', () => {
  const lobbyRepository = createLobbyRepository();
  seedPrivateLobby(lobbyRepository, {
    lobbyId: 'LOBBY-DEMO-ELIGIBLE',
    inviteCode: 'INV-ELIGIBLE'
  });

  let createdMatch = null;
  const service = createPrivateLobbyStartService({
    clock: createFixedClock('2026-04-09T12:00:00.000Z'),
    demoPlayerSelection: {
      enabled: true,
      eligibleAccountIds: new Set(['account-host']),
      multiplayerStartPlayerId: '  demo-start-player  '
    },
    errorCatalog: createLobbyErrorCatalog(),
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyEventsPublisher: {
      publish() {}
    },
    lobbyRepository,
    matchRuntimeService: {
      createMatch(match) {
        createdMatch = match;
        return {
          ...match,
          status: 'active'
        };
      },
      getMatch() {
        return null;
      }
    },
    playerRelationshipRepository: {
      getRandomCanonicalPlayerId() {
        return 'should-not-be-used';
      }
    }
  });

  service.startMatch({
    lobbyId: 'LOBBY-DEMO-ELIGIBLE',
    sessionAccountId: 'account-host'
  });

  assert.equal(createdMatch.currentPlayerId, 'demo-start-player');
});
