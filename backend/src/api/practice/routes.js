/* Purpose: Register the single-player practice endpoints and shared access guard on one router. */
import express from 'express';

/**
 * Create the UC-30 practice router.
 * @param {{
 *   closeSinglePlayerPracticeFullPathHandler: import('express').RequestHandler,
 *   exitSinglePlayerPracticeHandler: import('express').RequestHandler,
 *   giveUpSinglePlayerPracticeHandler: import('express').RequestHandler,
 *   getSinglePlayerPracticeFullPathHandler: import('express').RequestHandler,
 *   getSinglePlayerPracticeStateHandler: import('express').RequestHandler,
 *   requirePracticeAccess: ReturnType<import('../middleware/requirePracticeAccess.js').createRequirePracticeAccess>,
 *   searchSinglePlayerPlayersHandler: import('express').RequestHandler,
 *   startSinglePlayerPracticeHandler: import('express').RequestHandler,
 *   submitSinglePlayerConnectionHandler: import('express').RequestHandler
 * }} options
 */
export function createPracticeRouter({
  closeSinglePlayerPracticeFullPathHandler,
  exitSinglePlayerPracticeHandler,
  giveUpSinglePlayerPracticeHandler,
  getSinglePlayerPracticeFullPathHandler,
  getSinglePlayerPracticeStateHandler,
  requirePracticeAccess,
  searchSinglePlayerPlayersHandler,
  startSinglePlayerPracticeHandler,
  submitSinglePlayerConnectionHandler
}) {
  const router = express.Router();
  const requireSession = requirePracticeAccess.requireSession();

  router.post('/practice/single-player/start', requireSession, startSinglePlayerPracticeHandler);
  router.get(
    '/practice/single-player/:practiceAttemptId',
    requireSession,
    getSinglePlayerPracticeStateHandler
  );
  router.get(
    '/practice/single-player/attempts/:practiceAttemptId/full-path',
    requireSession,
    getSinglePlayerPracticeFullPathHandler
  );
  router.get(
    '/practice/single-player/:practiceAttemptId/player-search',
    requireSession,
    searchSinglePlayerPlayersHandler
  );
  router.post(
    '/practice/single-player/:practiceAttemptId/submissions',
    requireSession,
    submitSinglePlayerConnectionHandler
  );
  router.post(
    '/practice/single-player/:practiceAttemptId/give-up',
    requireSession,
    giveUpSinglePlayerPracticeHandler
  );
  router.post(
    '/practice/single-player/attempts/:practiceAttemptId/full-path/close',
    requireSession,
    closeSinglePlayerPracticeFullPathHandler
  );
  router.post(
    '/practice/single-player/:practiceAttemptId/exit',
    requireSession,
    exitSinglePlayerPracticeHandler
  );

  return router;
}
