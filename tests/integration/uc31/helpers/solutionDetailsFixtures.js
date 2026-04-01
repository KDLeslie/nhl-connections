/* Purpose: Reuse the single-player practice harness for UC-31 solution-step visibility tests. */
import {
  getSinglePlayerPracticeState,
  postSinglePlayerPracticeSubmission,
  postStartSinglePlayerPractice
} from '../../../../backend/tests/helpers/http.js';
import {
  createPracticeChallengeOutcome,
  createUc30PracticeHarness,
  PRACTICE_GRAPH
} from '../../uc30/helpers/practiceFixtures.js';

export { createUc30PracticeHarness as createUc31PracticeHarness, PRACTICE_GRAPH };

export const THREE_STEP_SOLUTION_PLAYERS = Object.freeze([
  'Leon Draisaitl',
  'Zach Hyman',
  'Ryan Nugent-Hopkins'
]);

export const SINGLE_STEP_SOLUTION = Object.freeze({
  outcomeOverrides: {
    endPlayerId: PRACTICE_GRAPH.branchPlayerId,
    shortestPathLength: 1,
    startPlayerId: PRACTICE_GRAPH.middlePlayerId
  },
  playerNames: ['Matt Savoie']
});

/**
 * Start one practice attempt whose completion state can be used as the UC-31 solution-details equivalent.
 * @param {Awaited<ReturnType<typeof createUc30PracticeHarness>>} harness
 * @param {Parameters<typeof createPracticeChallengeOutcome>[0]} outcomeOverrides
 */
export async function startSolutionDetailsPractice(harness, outcomeOverrides = {}) {
  harness.queueChallengeOutcome(createPracticeChallengeOutcome(outcomeOverrides));

  return postStartSinglePlayerPractice(harness.app, harness.primaryHeaders);
}

/**
 * Read the current completed-practice payload that exposes the UC-31 step-count equivalent.
 * @param {Awaited<ReturnType<typeof createUc30PracticeHarness>>} harness
 * @param {string} practiceAttemptId
 * @param {Record<string, string>} [headers]
 */
export async function readSolutionDetailsEquivalent(
  harness,
  practiceAttemptId,
  headers = harness.primaryHeaders
) {
  return getSinglePlayerPracticeState(harness.app, practiceAttemptId, headers);
}

/**
 * Drive one practice attempt to completion and return both the completion submission and persisted state payloads.
 * @param {Awaited<ReturnType<typeof createUc30PracticeHarness>>} harness
 * @param {{
 *   outcomeOverrides?: Parameters<typeof createPracticeChallengeOutcome>[0],
 *   playerNames?: string[]
 * }} [options]
 */
export async function completeSolutionDetailsPractice(
  harness,
  {
    outcomeOverrides = {},
    playerNames = THREE_STEP_SOLUTION_PLAYERS
  } = {}
) {
  const startResponse = await startSolutionDetailsPractice(harness, outcomeOverrides);
  const practiceAttemptId = startResponse.body.practiceAttemptId;
  const submissionResponses = [];

  for (const submittedPlayerText of playerNames) {
    submissionResponses.push(
      await postSinglePlayerPracticeSubmission(
        harness.app,
        practiceAttemptId,
        {
          submittedPlayerText
        },
        harness.primaryHeaders
      )
    );
  }

  const completionResponse = submissionResponses[submissionResponses.length - 1];
  const stateResponse = await readSolutionDetailsEquivalent(harness, practiceAttemptId);

  return {
    completionResponse,
    practiceAttemptId,
    startResponse,
    stateResponse,
    submissionResponses
  };
}
