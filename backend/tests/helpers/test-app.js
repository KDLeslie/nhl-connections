/* Purpose: Create isolated test applications and a controllable clock for backend registration tests. */
import { createApp } from '../../src/api/server.js';

/**
 * Create a simple controllable clock for deterministic throttle and replay tests.
 * @param {string} isoTimestamp
 */
export function createFakeClock(isoTimestamp = '2026-03-13T12:00:00.000Z') {
  let currentTime = new Date(isoTimestamp);

  return {
    advanceByMilliseconds(milliseconds) {
      currentTime = new Date(currentTime.getTime() + milliseconds);
      return currentTime;
    },
    now() {
      return new Date(currentTime);
    }
  };
}

/**
 * Spin up an isolated app instance with in-memory SQLite storage.
 * @param {{
 *   datasetRefreshFetchImplementation?: typeof fetch,
 *   hashPasswordImplementation?: (password: string) => Promise<string>,
 *   now?: () => Date,
 *   sleep?: (delayMs: number) => Promise<void>,
 *   testControls?: {
 *     afterGuestStartFailure?: () => void,
 *     authVerifyPasswordImplementation?: (storedHash: string, password: string) => Promise<boolean>,
 *     datasetRefreshSource?: {
 *       fetchFailuresRemaining?: number,
 *       forceIntegrityFailure?: boolean,
 *       records?: Array<Record<string, unknown>>
 *     },
 *     failNextCreation?: boolean,
 *     friendsServiceFailuresRemaining?: number,
 *     guestCreationFailuresRemaining?: number,
 *     graphFailureModesByGameId?: Record<string, string>,
 *     graphLagBatchIds?: Record<string, boolean> | Set<string> | string[],
 *     initialLobbyConnectFailuresRemaining?: number,
 *     matchParticipantRatingsRequestFailuresRemainingByMatchId?: Record<string, number>,
 *     matchParticipantRatingsResponseDelayMsByMatchId?: Record<string, number>,
 *     matchParticipantRatingsTemporarilyUnavailableParticipantIdsByMatchId?: Record<string, string[] | Set<string>>,
 *     matchRatingPersistenceFailuresRemainingByAccountId?: Record<string, number>,
 *     initialGameStartFailuresRemaining?: number,
 *     invalidRatingAccountIds?: Record<string, boolean> | Set<string> | string[],
 *     lobbyIdSequence?: string[],
 *     prematchPowerupPersistenceFailuresByMatchParticipant?: Record<string, number>,
 *     publicLobbyLateJoinDenialsRemaining?: number,
 *     publicLobbyMatchmakingFailuresRemaining?: number,
 *     publicLobbyRaceToFullFailuresRemaining?: number,
 *     publicLobbyRealtimeFailuresRemaining?: number,
 *     provisionalAccountIds?: Record<string, boolean> | Set<string> | string[],
 *     profileLoadModeByAccountId?: Record<string, string>,
 *     profileSummaryModeByAccountId?: Record<string, string>,
 *     retryLobbyConnectFailuresRemaining?: number,
 *     retryGameStartFailuresRemaining?: number,
 *     verifyMfaSecretImplementation?: (storedHash: string, value: string) => Promise<boolean>
 *   }
 * }} options
 */
export function createTestApp(options = {}) {
  const app = createApp({
    databasePath: ':memory:',
    datasetRefreshFetchImplementation: options.datasetRefreshFetchImplementation,
    hashPasswordImplementation: options.hashPasswordImplementation,
    now: options.now,
    sleep: options.sleep,
    testControls: options.testControls
  });
  const registrationContext = app.locals.registrationContext;
  const authContext = app.locals.authContext;
  const guestContext = app.locals.guestContext;
  const joinMatchContext = app.locals.joinMatchContext;
  const lobbyContext = app.locals.lobbyContext;
  const realtimeMatchContext = app.locals.realtimeMatchContext;
  const disconnectHandlingContext = app.locals.disconnectHandlingContext;
  const friendsContext = app.locals.friendsContext;
  const directMessagesContext = app.locals.directMessagesContext;
  const profileContext = app.locals.profileContext;
  const competitiveRatingContext = app.locals.competitiveRatingContext;
  const matchParticipantRatingsContext = app.locals.matchParticipantRatingsContext;
  const matchRatingContext = app.locals.matchRatingContext;
  const prematchContext = app.locals.prematchContext;
  const matchPowerupContext = app.locals.matchPowerupContext;
  const rankedMatchmakingContext = app.locals.rankedMatchmakingContext;
  const concurrentMatchmakingContext = app.locals.concurrentMatchmakingContext;
  const competitiveLeaderboardContext = app.locals.competitiveLeaderboardContext;
  const spectateContext = app.locals.spectateContext;
  const graphContext = app.locals.graphContext;
  const datasetRefreshContext = app.locals.datasetRefreshContext;
  const validationContext = app.locals.validationContext;
  const practiceContext = app.locals.practiceContext;

  return {
    app,
    context: {
      auth: authContext,
      ...registrationContext,
      graph: {
        config: graphContext.config,
        ingestionService: graphContext.services.graphIngestionService,
        observability: graphContext.observability,
        queryService: graphContext.services.playerRelationshipQueryService,
        repository: graphContext.repository
      },
      jobs: graphContext.jobs,
      profile: profileContext,
      guest: guestContext,
      joinMatch: joinMatchContext,
      friends: friendsContext,
      directMessages: directMessagesContext,
      lobby: lobbyContext,
      disconnectHandling: disconnectHandlingContext,
      realtimeMatch: realtimeMatchContext,
      spectate: spectateContext,
      rankedMatchmaking: rankedMatchmakingContext,
      concurrentMatchmaking: concurrentMatchmakingContext,
      competitiveLeaderboard: competitiveLeaderboardContext,
      datasetRefresh: {
        config: datasetRefreshContext.config,
        jobs: datasetRefreshContext.jobs,
        repositories: datasetRefreshContext.repositories,
        services: datasetRefreshContext.services
      },
      competitiveRating: competitiveRatingContext,
      matchParticipantRatings: matchParticipantRatingsContext,
      matchRating: matchRatingContext,
      prematch: prematchContext,
      matchPowerup: matchPowerupContext,
      validation: validationContext,
      practice: practiceContext,
      models: {
        ...authContext.models,
        ...matchRatingContext.models,
        ...competitiveRatingContext.models,
        ...directMessagesContext.repositories,
        ...friendsContext.repositories,
        ...profileContext.models,
        ...registrationContext.models,
        ...guestContext.models
      },
      services: {
        ...competitiveLeaderboardContext.services,
        ...authContext.services,
        ...matchRatingContext.services,
        ...competitiveRatingContext.services,
        ...directMessagesContext.services,
        ...friendsContext.services,
        ...graphContext.services,
        ...validationContext.services,
        ...profileContext.services,
        ...guestContext.services,
        ...practiceContext.services
      }
    }
  };
}
