/* Purpose: Verify the UC-38 internal active-dataset selection contract for new and active match contexts. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  backendServiceHeaders,
  seedPublishedDataset
} from '../../helpers/dataset-refresh-fixtures.js';
import {
  getActiveValidationDataset,
  startTestServer
} from '../../helpers/http.js';
import { createTestApp } from '../../helpers/test-app.js';

test('backend_service callers can inspect the active dataset for new and active match contexts', async () => {
  const { app, context } = createTestApp();
  seedPublishedDataset(context, {
    datasetVersionId: 'dataset-query'
  });
  const server = await startTestServer(app);

  try {
    const newMatch = await getActiveValidationDataset(
      server.baseUrl,
      {
        matchId: 'match-contract-1',
        requestContext: 'new_match'
      },
      backendServiceHeaders()
    );
    const activeMatch = await getActiveValidationDataset(
      server.baseUrl,
      {
        matchId: 'match-contract-1',
        requestContext: 'active_match'
      },
      backendServiceHeaders()
    );

    assert.equal(newMatch.status, 200);
    assert.equal(newMatch.body.datasetVersionId, 'dataset-query');
    assert.equal(newMatch.body.bindingPreserved, false);
    assert.equal(newMatch.body.boundMatchId, 'match-contract-1');

    assert.equal(activeMatch.status, 200);
    assert.equal(activeMatch.body.datasetVersionId, 'dataset-query');
    assert.equal(activeMatch.body.bindingPreserved, true);
    assert.equal(activeMatch.body.boundMatchId, 'match-contract-1');
  } finally {
    await server.close();
  }
});

test('invalid dataset-selection queries and unprivileged callers receive explicit contract errors', async () => {
  const { app } = createTestApp();
  const server = await startTestServer(app);

  try {
    const invalid = await getActiveValidationDataset(
      server.baseUrl,
      {
        requestContext: 'unknown_context'
      },
      backendServiceHeaders()
    );
    const missingMatch = await getActiveValidationDataset(
      server.baseUrl,
      {
        requestContext: 'active_match'
      },
      backendServiceHeaders()
    );
    const forbidden = await getActiveValidationDataset(
      server.baseUrl,
      {
        requestContext: 'new_match'
      },
      {
        'x-player-role': 'registered_user'
      }
    );

    assert.equal(invalid.status, 400);
    assert.equal(invalid.body.errorCode, 'invalid_dataset_request_context');
    assert.equal(missingMatch.status, 400);
    assert.equal(missingMatch.body.errorCode, 'missing_match_id');
    assert.equal(forbidden.status, 403);
    assert.equal(forbidden.body.errorCode, 'active_validation_dataset_forbidden');
  } finally {
    await server.close();
  }
});

