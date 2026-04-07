/* Purpose: Seed reusable UC-027 match-roster, session, and rating fixtures for contract and integration tests. */
import {
  seedGuestSession,
  seedRegisteredAccount,
  seedSession
} from '../../backend/tests/helpers/auth-fixtures.js';
import { startTestServer } from '../../backend/tests/helpers/http.js';
import { createTestApp } from '../../backend/tests/helpers/test-app.js';
import {
  guestMatchHeaders,
  registeredMatchHeaders,
  seedValidationMatch
} from '../../backend/tests/helpers/validation-fixtures.js';

export const UC27_MATCH_ID = 'match-uc27';
export const UC27_VIEWER_PARTICIPANT_ID = 'participant-uc27-viewer';
export const UC27_OPPONENT_PARTICIPANT_ID = 'participant-uc27-opponent';
export const UC27_PROVISIONAL_PARTICIPANT_ID = 'participant-uc27-provisional';
export const UC27_GUEST_PARTICIPANT_ID = 'participant-uc27-guest';

function createParticipant({
  accountId = null,
  displayName,
  guestSessionId = null,
  participantId,
  role
}) {
  return {
    ...(accountId ? { accountId } : {}),
    ...(displayName ? { displayName, playerLabel: displayName } : {}),
    ...(guestSessionId ? { guestSessionId } : {}),
    participantId,
    role
  };
}

/**
 * Create one reusable UC-027 harness with registered, provisional, guest, and admin identities.
 * @param {{
 *   matchId?: string,
 *   matchMode?: 'ranked' | 'non_ranked',
 *   phase?: 'in_match' | 'pre_match',
 *   privacyRestricted?: boolean,
 *   testControls?: Record<string, unknown>,
 *   useGuestViewer?: boolean
 * }} options
 */
export async function createUc27Harness({
  matchId = UC27_MATCH_ID,
  matchMode = 'ranked',
  phase = 'in_match',
  privacyRestricted = false,
  testControls = {},
  useGuestViewer = false
} = {}) {
  const { app, context } = createTestApp({ testControls });
  const server = await startTestServer(app);

  const registeredViewer = await seedRegisteredAccount(context, {
    accountId: 'account-uc27-viewer',
    createProfile: true,
    eloRating: 1508,
    suffix: 'uc27-viewer',
    username: 'viewer_uc27'
  });
  const viewerSession = seedSession(context, {
    accountId: registeredViewer.accountId,
    sessionId: 'session-uc27-viewer'
  });

  const opponentAccount = await seedRegisteredAccount(context, {
    accountId: 'account-uc27-opponent',
    createProfile: true,
    eloRating: 1632,
    suffix: 'uc27-opponent',
    username: 'opponent_uc27'
  });
  const opponentSession = seedSession(context, {
    accountId: opponentAccount.accountId,
    sessionId: 'session-uc27-opponent'
  });

  const provisionalOpponentAccount = await seedRegisteredAccount(context, {
    accountId: 'account-uc27-provisional',
    createProfile: false,
    suffix: 'uc27-provisional',
    username: 'provisional_uc27'
  });
  seedSession(context, {
    accountId: provisionalOpponentAccount.accountId,
    sessionId: 'session-uc27-provisional'
  });

  const adminAccount = await seedRegisteredAccount(context, {
    accountId: 'account-uc27-admin',
    createProfile: false,
    role: 'admin',
    suffix: 'uc27-admin',
    username: 'admin_uc27'
  });
  const adminSession = seedSession(context, {
    accountId: adminAccount.accountId,
    role: 'admin',
    sessionId: 'session-uc27-admin'
  });

  const viewerGuestSession = seedGuestSession(context, {
    guestSessionId: 'guest-uc27-viewer'
  });
  const guestOpponentSession = seedGuestSession(context, {
    guestSessionId: 'guest-uc27-opponent'
  });
  context.models.guestSessionModel.update(viewerGuestSession.guestSessionId, (session) => ({
    ...session,
    playerState: {
      ...session.playerState,
      sessionCompetitiveProfile: {
        eloRating: 1474,
        initializedAt: '2026-03-14T12:00:00.000Z',
        losses: 0,
        recentGames: [],
        wins: 0
      }
    }
  }));
  context.models.guestSessionModel.update(guestOpponentSession.guestSessionId, (session) => ({
    ...session,
    playerState: {
      ...session.playerState,
      sessionCompetitiveProfile: {
        eloRating: 1388,
        initializedAt: '2026-03-14T12:00:00.000Z',
        losses: 0,
        recentGames: [],
        wins: 0
      }
    }
  }));

  const registeredViewerParticipant = createParticipant({
    accountId: registeredViewer.accountId,
    displayName: 'viewer_uc27',
    participantId: UC27_VIEWER_PARTICIPANT_ID,
    role: 'registered_user'
  });
  const opponentParticipant = createParticipant({
    accountId: opponentAccount.accountId,
    displayName: 'opponent_uc27',
    participantId: UC27_OPPONENT_PARTICIPANT_ID,
    role: 'registered_user'
  });
  const provisionalParticipant = createParticipant({
    accountId: provisionalOpponentAccount.accountId,
    displayName: 'provisional_uc27',
    participantId: UC27_PROVISIONAL_PARTICIPANT_ID,
    role: 'registered_user'
  });
  const guestViewerParticipant = createParticipant({
    displayName: 'guest_viewer_uc27',
    guestSessionId: viewerGuestSession.guestSessionId,
    participantId: UC27_GUEST_PARTICIPANT_ID,
    role: 'guest_user'
  });
  const guestOpponentParticipant = createParticipant({
    displayName: 'guest_opponent_uc27',
    guestSessionId: guestOpponentSession.guestSessionId,
    participantId: 'participant-uc27-guest-opponent',
    role: 'guest_user'
  });

  function setMatch({
    nextMatchId = matchId,
    nextMatchMode = matchMode,
    nextPhase = phase,
    nextPrivacyRestricted = privacyRestricted,
    participants = useGuestViewer
      ? [guestViewerParticipant, opponentParticipant]
      : [registeredViewerParticipant, opponentParticipant],
    status = nextPhase === 'in_match' ? 'active' : 'pending'
  } = {}) {
    return seedValidationMatch(context, {
      matchId: nextMatchId,
      matchMode: nextMatchMode,
      participants,
      phase: nextPhase,
      privacyRestricted: nextPrivacyRestricted,
      status,
      turnId: 'turn-uc27'
    });
  }

  const match = setMatch();

  return {
    adminHeaders: {
      'x-match-participant-id': useGuestViewer
        ? guestViewerParticipant.participantId
        : registeredViewerParticipant.participantId,
      'x-session-id': adminSession.sessionId
    },
    app,
    close: async () => server.close(),
    context,
    guestOpponentParticipant,
    guestViewerHeaders: guestMatchHeaders({
      guestSessionId: viewerGuestSession.guestSessionId,
      participantId: guestViewerParticipant.participantId
    }),
    guestViewerParticipant,
    match,
    matchId,
    opponentHeaders: registeredMatchHeaders({
      participantId: opponentParticipant.participantId,
      sessionId: opponentSession.sessionId
    }),
    opponentParticipant,
    provisionalParticipant,
    registeredViewerHeaders: registeredMatchHeaders({
      participantId: registeredViewerParticipant.participantId,
      sessionId: viewerSession.sessionId
    }),
    registeredViewerParticipant,
    setMatch
  };
}
