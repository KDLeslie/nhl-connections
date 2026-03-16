/* Purpose: Seed deterministic registered, guest, and public-lobby state for UC-18 tests. */
import {
  createPublicLobbyParticipant,
  createPublicLobbyRecord
} from '../../src/models/publicLobby.js';
import {
  seedGuestSession,
  seedRegisteredAccount,
  seedSession
} from './auth-fixtures.js';
import { startTestServer } from './http.js';
import { createFakeClock, createTestApp } from './test-app.js';

/**
 * Create an isolated test harness for public-lobby contract and integration coverage.
 * @param {{
 *   now?: string,
 *   testControls?: Record<string, unknown>
 * }} options
 */
export async function createPublicLobbyHarness(options = {}) {
  const clock = createFakeClock(options.now ?? '2026-03-15T18:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: options.testControls
  });
  const server = await startTestServer(app);
  const registeredAccount = await seedRegisteredAccount(context, {
    suffix: 'public-lobby-player'
  });
  const registeredSession = seedSession(context, {
    accountId: registeredAccount.accountId,
    sessionId: 'session-public-lobby-player'
  });
  const guestSession = seedGuestSession(context, {
    guestSessionId: 'guest-public-lobby-player'
  });

  return {
    app,
    clock,
    context,
    guestHeaders: {
      'x-guest-session-id': guestSession.guestSessionId,
      'x-player-role': 'guest_user'
    },
    guestSession,
    registeredAccount,
    registeredHeaders: {
      'x-session-id': registeredSession.sessionId
    },
    registeredSession,
    seedParticipant(options = {}) {
      return createPublicLobbyParticipant({
        displayName: options.displayName ?? 'Seeded Player',
        joinedAt: options.joinedAt ?? clock.now().toISOString(),
        participantId:
          options.participantId ?? `participant-${Math.random().toString(16).slice(2, 10)}`,
        playerId: options.playerId ?? null,
        ready: options.ready ?? false
      });
    },
    seedPublicLobby(options = {}) {
      const createdAt = options.createdAt ?? clock.now().toISOString();
      const lobby = createPublicLobbyRecord({
        createdAt,
        currentPlayers: options.currentPlayers,
        lobbyId: options.lobbyId ?? `PUBLIC-${context.lobby.services.lobbyRepository.countLobbies() + 1}`,
        participants: options.participants ?? [],
        readyStatus: options.readyStatus,
        region: options.region ?? 'ca-central',
        settings: options.settings ?? {
          maxPlayers: 4,
          ruleVariants: [],
          timerRules: 'standard'
        },
        stateVersion: options.stateVersion ?? 1,
        status: options.status ?? 'open',
        updatedAt: options.updatedAt ?? createdAt
      });

      context.lobby.services.lobbyRepository.seedLobby(lobby);
      return context.lobby.services.lobbyRepository.getLobby(lobby.lobbyId);
    },
    async close() {
      await server.close();
    },
    server
  };
}
