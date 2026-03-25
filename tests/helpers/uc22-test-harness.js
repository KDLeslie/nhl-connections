/* Purpose: Seed reusable UC-22 spectator sessions, match state, and HTTP headers for root-level tests. */
import { createSpectatorSessionRecord } from '../../backend/src/models/SpectatorSession.js';
import { seedGuestSession, seedRegisteredAccount, seedSession } from '../../backend/tests/helpers/auth-fixtures.js';
import { startTestServer } from '../../backend/tests/helpers/http.js';
import {
  createEdmontonPlayerRecords,
  createValidRelationshipBatch
} from '../../backend/tests/helpers/graph-fixtures.js';
import { createTestApp } from '../../backend/tests/helpers/test-app.js';
import {
  registeredMatchHeaders,
  seedValidationMatch
} from '../../backend/tests/helpers/validation-fixtures.js';

const MATCH_ID = 'match-uc22';
const SUBMITTER_PARTICIPANT_ID = 'participant-uc22-submitter';
const OPPONENT_PARTICIPANT_ID = 'participant-uc22-opponent';

function spectatorHeadersFromSession(session) {
  if (session.playerType === 'guest_user') {
    return {
      'x-guest-session-id': session.guestSessionId,
      'x-player-role': 'guest_user'
    };
  }

  return {
    'x-session-id': session.sessionId
  };
}

export function createUc22SubmissionPayload(overrides = {}) {
  return {
    submissionId: overrides.submissionId ?? 'submission-uc22-1',
    submittedPlayerText: overrides.submittedPlayerText ?? 'Leon Draisaitl',
    turnId: overrides.turnId ?? 'turn-1'
  };
}

export async function createUc22Harness({
  chainPlayerIds = ['8478402'],
  matchStatus = 'active',
  restrictedLive = false,
  spectatorType = 'registered_user'
} = {}) {
  const { app, context } = createTestApp();
  const server = await startTestServer(app);

  context.services.graphIngestionService.submitBatch(
    createValidRelationshipBatch({
      playerRecords: createEdmontonPlayerRecords()
    })
  );

  const submitterAccount = await seedRegisteredAccount(context, {
    suffix: 'uc22-submitter'
  });
  const submitterSession = seedSession(context, {
    accountId: submitterAccount.accountId,
    sessionId: 'session-uc22-submitter'
  });
  const opponentAccount = await seedRegisteredAccount(context, {
    suffix: 'uc22-opponent'
  });
  const opponentSession = seedSession(context, {
    accountId: opponentAccount.accountId,
    sessionId: 'session-uc22-opponent'
  });

  seedValidationMatch(context, {
    chainPlayerIds,
    currentPlayerId: chainPlayerIds.at(-1) ?? '8478402',
    matchId: MATCH_ID,
    participants: [
      {
        accountId: submitterAccount.accountId,
        participantId: SUBMITTER_PARTICIPANT_ID,
        role: 'registered_user'
      },
      {
        accountId: opponentAccount.accountId,
        participantId: OPPONENT_PARTICIPANT_ID,
        role: 'registered_user'
      }
    ],
    turnId: `turn-${Math.max(chainPlayerIds.length, 1)}`,
    turnSequence: Math.max(chainPlayerIds.length, 1)
  });

  if (matchStatus !== 'active') {
    context.validation.services.matchRuntimeService.setMatchStatus(MATCH_ID, matchStatus);
  }

  if (restrictedLive) {
    context.validation.services.matchRuntimeService.setSpectatorChainVisibility(
      MATCH_ID,
      'restricted_live'
    );
  }

  const spectatorSessionContext =
    spectatorType === 'guest_user'
      ? (() => {
          const guestSession = seedGuestSession(context, {
            guestSessionId: 'guest-uc22-spectator'
          });

          return {
            guestSessionId: guestSession.guestSessionId,
            playerType: 'guest_user'
          };
        })()
      : (() => {
          const spectatorAccountPromise = seedRegisteredAccount(context, {
            suffix: 'uc22-spectator'
          });

          return spectatorAccountPromise;
        })();

  const resolvedSpectatorSession =
    spectatorType === 'guest_user'
      ? spectatorSessionContext
      : await (async () => {
          const spectatorAccount = await spectatorSessionContext;
          const spectatorSession = seedSession(context, {
            accountId: spectatorAccount.accountId,
            sessionId: 'session-uc22-spectator'
          });

          return {
            accountId: spectatorAccount.accountId,
            playerType: 'registered_user',
            sessionId: spectatorSession.sessionId
          };
        })();

  const spectatorUserId =
    resolvedSpectatorSession.playerType === 'guest_user'
      ? resolvedSpectatorSession.guestSessionId
      : resolvedSpectatorSession.accountId;

  context.spectate.repositories.spectateInviteRepository.createSpectatorSession(
    createSpectatorSessionRecord({
      connectedAt: '2026-03-15T18:00:00.000Z',
      matchId: MATCH_ID,
      spectatorUserId,
      status: 'active',
      synchronizedAt: '2026-03-15T18:00:00.000Z',
      synchronizedState: context.spectate.services.spectateStateFilter.filterMatchState(
        context.validation.services.matchRuntimeService.getMatch(MATCH_ID)
      )
    })
  );

  return {
    app,
    close: async () => server.close(),
    context,
    matchId: MATCH_ID,
    opponentHeaders: registeredMatchHeaders({
      participantId: OPPONENT_PARTICIPANT_ID,
      sessionId: opponentSession.sessionId
    }),
    spectatorHeaders: spectatorHeadersFromSession(resolvedSpectatorSession),
    spectatorSession: resolvedSpectatorSession,
    submitterHeaders: registeredMatchHeaders({
      participantId: SUBMITTER_PARTICIPANT_ID,
      sessionId: submitterSession.sessionId
    })
  };
}
