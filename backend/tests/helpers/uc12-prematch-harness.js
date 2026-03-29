/* Purpose: Seed deterministic UC-12 pre-match setup sessions, actors, and controls for contract/integration/acceptance tests. */
import {
  createPowerupOptionFixture,
  createPrematchSessionFixture
} from '../fixtures/prematchPowerupLoadoutFixtures.js';
import { startTestServer } from './http.js';
import { createFakeClock, createTestApp } from './test-app.js';
import { seedGuestSession, seedRegisteredAccount, seedSession } from './auth-fixtures.js';

function toRegisteredHeaders(sessionId) {
  return {
    'x-session-id': sessionId
  };
}

function toGuestHeaders(guestSessionId) {
  return {
    'x-guest-session-id': guestSessionId,
    'x-player-role': 'guest_user'
  };
}

/**
 * Create one reusable UC-12 test harness with registered/guest/admin/non-participant actors.
 * @param {{
 *   now?: string,
 *   testControls?: Record<string, unknown>
 * }} options
 */
export async function createUc12Harness({
  now = '2026-03-27T18:00:00.000Z',
  testControls = {}
} = {}) {
  const clock = createFakeClock(now);
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls
  });
  const server = await startTestServer(app);

  const registeredParticipant = await seedRegisteredAccount(context, {
    accountId: 'account-uc12-registered',
    suffix: 'uc12-registered',
    username: 'uc12_registered'
  });
  const nonParticipant = await seedRegisteredAccount(context, {
    accountId: 'account-uc12-non-participant',
    suffix: 'uc12-non-participant',
    username: 'uc12_non_participant'
  });
  const adminAccount = await seedRegisteredAccount(context, {
    accountId: 'account-uc12-admin',
    createProfile: false,
    role: 'admin',
    suffix: 'uc12-admin',
    username: 'uc12_admin'
  });

  const registeredSession = seedSession(context, {
    accountId: registeredParticipant.accountId,
    sessionId: 'session-uc12-registered'
  });
  const nonParticipantSession = seedSession(context, {
    accountId: nonParticipant.accountId,
    sessionId: 'session-uc12-non-participant'
  });
  const adminSession = seedSession(context, {
    accountId: adminAccount.accountId,
    role: 'admin',
    sessionId: 'session-uc12-admin'
  });
  const inactiveSession = seedSession(context, {
    accountId: registeredParticipant.accountId,
    sessionId: 'session-uc12-inactive',
    status: 'terminated',
    terminatedAt: '2026-03-27T18:05:00.000Z',
    terminationReason: 'test_closed'
  });
  const guestSession = seedGuestSession(context, {
    guestSessionId: 'guest-uc12'
  });

  const matchId = 'match-uc12';
  const registeredParticipantId = `account:${registeredParticipant.accountId}`;
  const guestParticipantId = `guest:${guestSession.guestSessionId}`;
  const baseOptions = [
    createPowerupOptionFixture({
      powerupId: 'powerup-double-down'
    }),
    createPowerupOptionFixture({
      description: 'Protect your next chain from one duplicate-submission rejection.',
      displayName: 'Shield',
      powerupId: 'powerup-shield'
    }),
    createPowerupOptionFixture({
      availabilityState: 'mode_ineligible',
      displayName: 'Time Warp',
      powerupId: 'powerup-time-warp',
      selectable: false,
      unavailabilityReason: 'Time Warp is unavailable in ranked head-to-head mode.'
    })
  ];

  context.prematch.services.prematchPowerupLoadoutService.seedSetupSession({
    powerupOptions: baseOptions,
    session: createPrematchSessionFixture({
      matchId,
      participantId: registeredParticipantId
    })
  });
  context.prematch.services.prematchPowerupLoadoutService.seedSetupSession({
    powerupOptions: baseOptions,
    session: createPrematchSessionFixture({
      matchId,
      participantId: guestParticipantId,
      participantRole: 'guest_user'
    })
  });

  return {
    app,
    close: async () => server.close(),
    context,
    ids: {
      guestParticipantId,
      matchId,
      registeredParticipantId
    },
    headers: {
      admin: toRegisteredHeaders(adminSession.sessionId),
      guestParticipant: toGuestHeaders(guestSession.guestSessionId),
      inactiveRegistered: toRegisteredHeaders(inactiveSession.sessionId),
      nonParticipant: toRegisteredHeaders(nonParticipantSession.sessionId),
      registeredParticipant: toRegisteredHeaders(registeredSession.sessionId)
    },
    control: {
      advanceSeconds(seconds) {
        clock.advanceByMilliseconds(seconds * 1000);
      },
      recordMatchStartLoadout(participantId = registeredParticipantId) {
        return context.prematch.services.prematchPowerupLoadoutService.recordMatchStartLoadoutAssignment({
          matchId,
          participantId
        });
      },
      setOptionAvailability({
        availabilityState,
        participantId = registeredParticipantId,
        powerupId,
        unavailabilityReason
      }) {
        context.prematch.services.prematchPowerupLoadoutService.setOptionAvailability({
          availabilityState,
          matchId,
          participantId,
          powerupId,
          unavailabilityReason
        });
      },
      setPersistenceFailures({
        failuresRemaining,
        participantId = registeredParticipantId
      }) {
        context.prematch.services.prematchPowerupLoadoutService.setPersistenceFailures({
          failuresRemaining,
          matchId,
          participantId
        });
      },
      setSelectionDataState({
        participantId = registeredParticipantId,
        selectionDataState
      }) {
        context.prematch.services.prematchPowerupLoadoutService.setSelectionDataState({
          matchId,
          participantId,
          selectionDataState
        });
      },
      setSetupWindowState({
        participantId = registeredParticipantId,
        setupWindowState
      }) {
        context.prematch.services.prematchPowerupLoadoutService.setSetupWindowState({
          matchId,
          participantId,
          setupWindowState
        });
      }
    }
  };
}
