/* Purpose: Verify private-lobby start-match enforces host ownership and lobby readiness before activation. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postPrivateLobbyConnect,
  postPrivateLobbyCreate,
  postPrivateLobbyJoin,
  postPrivateLobbyStartMatch
} from '../helpers/http.js';
import { createCanonicalPlayerRecord } from '../../src/models/canonical-player-record.js';
import { createTeammateRelationshipRecord } from '../../src/models/teammate-relationship-record.js';
import { seedRegisteredAccount, seedSession } from '../helpers/auth-fixtures.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('private-lobby start-match rejects non-host callers and unready lobbies', async () => {
  const harness = await createPrivateLobbyHarness();

  try {
    const createResponse = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          maxPlayers: 4
        }
      },
      harness.hostHeaders
    );
    const lobbyId = createResponse.body.lobbyId;

    const nonHostAccount = await seedRegisteredAccount(harness.context, {
      suffix: 'private-start-non-host'
    });
    const nonHostSession = seedSession(harness.context, {
      accountId: nonHostAccount.accountId,
      sessionId: 'session-private-start-non-host'
    });
    const nonHostHeaders = {
      'x-session-id': nonHostSession.sessionId
    };

    const beforeReady = await postPrivateLobbyStartMatch(
      harness.server.baseUrl,
      lobbyId,
      harness.hostHeaders
    );
    assert.equal(beforeReady.status, 409);
    assert.equal(beforeReady.body.errorCode, 'LOBBY_NOT_READY');

    const guestSessionId = 'guest-start-integration';
    harness.context.models.guestSessionModel.create({
      createdAt: harness.clock.now().toISOString(),
      guestSessionId,
      modeAccess: ['private_lobby'],
      preferredMode: 'private_lobby',
      role: 'guest_user'
    });
    await postPrivateLobbyJoin(
      harness.server.baseUrl,
      {
        inviteCode: createResponse.body.inviteCode
      },
      {
        'x-guest-session-id': guestSessionId,
        'x-player-role': 'guest_user'
      }
    );
    await postPrivateLobbyConnect(harness.server.baseUrl, lobbyId, harness.hostHeaders);

    const forbidden = await postPrivateLobbyStartMatch(
      harness.server.baseUrl,
      lobbyId,
      nonHostHeaders
    );
    assert.equal(forbidden.status, 403);
    assert.equal(forbidden.body.errorCode, 'LOBBY_START_FORBIDDEN');

    const success = await postPrivateLobbyStartMatch(
      harness.server.baseUrl,
      lobbyId,
      harness.hostHeaders
    );
    assert.equal(success.status, 200);
    assert.equal(typeof success.body.matchStartedAt, 'string');
    const runtimeMatch = harness.context.validation.services.matchRuntimeService.getMatch(lobbyId);
    assert.equal(runtimeMatch?.matchId, lobbyId);
    assert.equal(runtimeMatch?.status, 'active');
    assert.equal(runtimeMatch?.turnTimerSeconds, 45);
    const activeTurnTimer =
      harness.context.validation.services.turnTimerService.ensureTurnTimer({
        matchId: lobbyId,
        turnId: runtimeMatch?.turnId ?? 'turn-1'
      });
    assert.equal(activeTurnTimer.remainingMs, 45_000);
    assert.deepEqual(runtimeMatch?.settingsSnapshot, {
      maxPlayers: 4,
      powerupSlotsPerPlayer: 2,
      turnTimerSeconds: 45
    });
  } finally {
    await harness.close();
  }
});

test('private-lobby start-match prefers a relationship-backed starting player when default seed is unavailable', async () => {
  const harness = await createPrivateLobbyHarness();

  try {
    const occurredAt = harness.clock.now().toISOString();
    harness.context.graph.repository.upsertCanonicalPlayer(
      createCanonicalPlayerRecord({
        canonicalPlayerId: 'player-seed-a',
        displayName: 'Seed Player A',
        lastGraphWriteAt: occurredAt,
        lastSourceUpdateAt: occurredAt,
        normalizedName: 'seed player a'
      })
    );
    harness.context.graph.repository.upsertCanonicalPlayer(
      createCanonicalPlayerRecord({
        canonicalPlayerId: 'player-seed-b',
        displayName: 'Seed Player B',
        lastGraphWriteAt: occurredAt,
        lastSourceUpdateAt: occurredAt,
        normalizedName: 'seed player b'
      })
    );
    harness.context.graph.repository.upsertTeammateRelationship(
      createTeammateRelationshipRecord({
        batchId: 'batch-start-seed',
        lastValidatedFromSourceAt: occurredAt,
        playerAId: 'player-seed-a',
        playerBId: 'player-seed-b',
        sourceSnapshotId: 'snapshot-start-seed',
        supportingGameId: '2025021001',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      })
    );

    const createResponse = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          maxPlayers: 4
        }
      },
      harness.hostHeaders
    );
    const lobbyId = createResponse.body.lobbyId;

    const guestSessionId = 'guest-start-seeded-player';
    harness.context.models.guestSessionModel.create({
      createdAt: harness.clock.now().toISOString(),
      guestSessionId,
      modeAccess: ['private_lobby'],
      preferredMode: 'private_lobby',
      role: 'guest_user'
    });
    await postPrivateLobbyJoin(
      harness.server.baseUrl,
      {
        inviteCode: createResponse.body.inviteCode
      },
      {
        'x-guest-session-id': guestSessionId,
        'x-player-role': 'guest_user'
      }
    );
    await postPrivateLobbyConnect(harness.server.baseUrl, lobbyId, harness.hostHeaders);

    const startResponse = await postPrivateLobbyStartMatch(
      harness.server.baseUrl,
      lobbyId,
      harness.hostHeaders
    );
    assert.equal(startResponse.status, 200);

    const runtimeMatch = harness.context.validation.services.matchRuntimeService.getMatch(lobbyId);
    assert.equal(
      ['player-seed-a', 'player-seed-b'].includes(runtimeMatch?.currentPlayerId),
      true
    );
  } finally {
    await harness.close();
  }
});
