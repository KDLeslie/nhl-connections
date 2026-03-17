/* Purpose: Verify the UC-36 history access rules for authorized match participants, admins, and outsiders. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSubmissionConnectionMetadataHistory,
  postMatchSubmission
} from '../../backend/tests/helpers/http.js';
import {
  seedRegisteredAccount,
  seedSession
} from '../../backend/tests/helpers/auth-fixtures.js';
import { registeredMatchHeaders } from '../../backend/tests/helpers/validation-fixtures.js';
import {
  createSubmissionPayload,
  createUc36Harness
} from '../helpers/uc36-test-harness.js';

test('history metadata is available to authorized participants and admins after match completion but blocked for outsiders', async () => {
  const harness = await createUc36Harness();
  const outsiderAccount = await seedRegisteredAccount(harness.context, {
    suffix: 'uc36-outsider'
  });
  const outsiderSession = seedSession(harness.context, {
    accountId: outsiderAccount.accountId,
    sessionId: 'session-outsider'
  });

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-access'
      }),
      harness.submitterHeaders
    );
    harness.context.validation.services.matchRuntimeService.setMatchStatus(
      harness.matchId,
      'completed'
    );

    const opponentHistory = await getSubmissionConnectionMetadataHistory(
      harness.app,
      harness.matchId,
      'submission-access',
      harness.opponentHeaders
    );
    const adminHistory = await getSubmissionConnectionMetadataHistory(
      harness.app,
      harness.matchId,
      'submission-access',
      harness.adminHeaders
    );
    const outsiderHistory = await getSubmissionConnectionMetadataHistory(
      harness.app,
      harness.matchId,
      'submission-access',
      registeredMatchHeaders({
        participantId: 'participant-outsider',
        sessionId: outsiderSession.sessionId
      })
    );

    assert.equal(opponentHistory.status, 200);
    assert.equal(adminHistory.status, 200);
    assert.equal(outsiderHistory.status, 403);
    assert.match(outsiderHistory.body.message, /not an active participant|authorized match participant identifier/i);
  } finally {
    await harness.close();
  }
});
