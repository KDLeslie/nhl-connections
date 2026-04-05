/* Purpose: Cover UC-26 match rating services, repository branches, and request policy. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createSqliteConnection } from '../../src/db/sqlite.js';
import { createMatchRatingOperationalEventModel } from '../../src/models/matchRating/matchRatingOperationalEventModel.js';
import { createMatchRatingPersistenceAttempt } from '../../src/models/matchRating/matchRatingPersistenceAttemptModel.js';
import { createMatchRatingProcessingRequest } from '../../src/models/matchRating/matchRatingProcessingRequestModel.js';
import { createParticipantRatingState } from '../../src/models/matchRating/participantRatingStateModel.js';
import { createPostMatchRatingOutcome } from '../../src/models/matchRating/postMatchRatingOutcomeModel.js';
import { createRatingDeltaComputation } from '../../src/models/matchRating/ratingDeltaComputationModel.js';
import { createRatingReconciliationItem } from '../../src/models/matchRating/ratingReconciliationItemModel.js';
import { createPlayerCompetitiveProfileModel } from '../../src/models/player-competitive-profile.js';
import {
  createMatchRatingRepository,
  readFailureCount,
  decrementFailureCount
} from '../../src/repositories/matchRating/matchRatingRepository.js';
import { createMatchRatingComputationService } from '../../src/services/matchRating/matchRatingComputationService.js';
import { createMatchRatingHoldService } from '../../src/services/matchRating/matchRatingHoldService.js';
import { createMatchRatingOperationalEventService } from '../../src/services/matchRating/matchRatingOperationalEventService.js';
import { createMatchRatingOutcomeQueryService } from '../../src/services/matchRating/matchRatingOutcomeQueryService.js';
import { createMatchRatingProcessingOrchestrator } from '../../src/services/matchRating/matchRatingProcessingOrchestrator.js';
import { createMatchRatingReconciliationService } from '../../src/services/matchRating/matchRatingReconciliationService.js';
import { createMatchRatingRequestPolicy } from '../../src/services/matchRating/matchRatingRequestPolicy.js';
import { createParticipantRatingStateService } from '../../src/services/matchRating/participantRatingStateService.js';
import { createProvisionalRatingPolicyService } from '../../src/services/matchRating/provisionalRatingPolicyService.js';
import { createPlayerAccountModel } from '../../src/models/player-account.js';
import { createFakeClock, createTestApp } from '../helpers/test-app.js';
import { seedGuestSession, seedRegisteredAccount, seedSession } from '../helpers/auth-fixtures.js';

function createRepoFixture({ testControls } = {}) {
  const db = createSqliteConnection({ databasePath: ':memory:' });
  const playerAccountModel = createPlayerAccountModel({ db });
  const playerCompetitiveProfileModel = createPlayerCompetitiveProfileModel({ db });
  const clock = {
    now: () => new Date('2026-03-24T00:00:00.000Z')
  };
  const repository = createMatchRatingRepository({
    clock,
    playerCompetitiveProfileModel,
    testControls
  });

  function createAccount(accountId) {
    return playerAccountModel.create({
      accountId,
      username: `user_${accountId}`,
      emailCanonical: `${accountId}@example.com`,
      passwordHash: 'hash',
      role: 'registered_user',
      status: 'active',
      createdAt: '2026-03-24T00:00:00.000Z',
      creationSource: 'seeded_test'
    });
  }

  function createProfile(accountId, eloRating = 1500) {
    if (!playerAccountModel.findById(accountId)) {
      createAccount(accountId);
    }
    playerCompetitiveProfileModel.create({
      accountId,
      eloRating,
      initializedAt: '2026-03-24T00:00:00.000Z',
      matchHistoryEnabled: true,
      profileId: `profile-${accountId}`
    });
  }

  return {
    clock,
    createAccount,
    createProfile,
    db,
    playerAccountModel,
    playerCompetitiveProfileModel,
    repository
  };
}

test('match rating repository tracks processing requests and participant accounts', () => {
  const { db, repository } = createRepoFixture();
  try {
    const request = createMatchRatingProcessingRequest({
      processingRequestId: 'request-1',
      matchId: 'match-1',
      authoritativeResultId: 'result-1',
      participantCount: 2,
      matchStatusAtStart: 'finalized_valid',
      processingStatus: 'pending_retrieval',
      triggeredAt: '2026-03-24T00:00:00.000Z'
    });
    repository.createProcessingRequest(request);
    const duplicateById = repository.createProcessingRequest({
      ...request,
      matchId: 'match-2'
    });
    const duplicateByMatch = repository.createProcessingRequest({
      ...request,
      processingRequestId: 'request-2'
    });
    const missingUpdate = repository.updateProcessingRequest('missing', (current) => current);

    assert.equal(duplicateById.matchId, 'match-1');
    assert.equal(duplicateByMatch.processingRequestId, 'request-1');
    assert.equal(missingUpdate, null);
    assert.equal(repository.listProcessingRequests().length, 1);
    assert.equal(repository.findProcessingRequestByMatchId('match-1').processingRequestId, 'request-1');
    assert.equal(repository.getProcessingRequest('request-1').matchId, 'match-1');
    assert.equal(repository.getProcessingRequest('missing-request'), null);

    assert.throws(() => {
      repository.applyRatingUpdate({
        accountId: 'missing-account',
        matchId: 'match-1',
        nextEloRating: 1200
      });
    }, /No competitive rating profile exists/i);

    const participants = repository.saveParticipantAccounts('request-1', [
      'account-a',
      '',
      'account-a',
      'account-b'
    ]);
    assert.deepEqual(participants, ['account-a', 'account-b']);
    assert.deepEqual(repository.listParticipantAccounts('request-1'), ['account-a', 'account-b']);
    assert.deepEqual(repository.listParticipantAccounts('missing-request'), []);

    const state = createParticipantRatingState({
      participantRatingStateId: 'state-1',
      processingRequestId: 'request-1',
      participantAccountId: 'account-a',
      participantRole: 'registered_user',
      ratingPolicyType: 'standard',
      currentEloRating: 1200,
      stateAvailability: 'available',
      evaluatedAt: '2026-03-24T00:00:00.000Z'
    });
    repository.saveParticipantRatingState(state);
    assert.equal(repository.listParticipantRatingStates('request-1').length, 1);
    assert.deepEqual(repository.listParticipantRatingStates('missing-request'), []);

    const computation = createRatingDeltaComputation({
      ratingDeltaComputationId: 'comp-1',
      processingRequestId: 'request-1',
      participantAccountId: 'account-a',
      preMatchEloRating: 1200,
      expectedOutcomeProfile: 'standard_expected',
      actualOutcome: 'win',
      appliedPolicyType: 'standard',
      ratingDelta: 10,
      postMatchEloRating: 1210,
      computationStatus: 'calculated',
      computedAt: '2026-03-24T00:00:00.000Z'
    });
    repository.saveRatingDeltaComputation(computation);
    assert.equal(repository.listRatingDeltaComputations('request-1').length, 1);

    const attempt = createMatchRatingPersistenceAttempt({
      persistenceAttemptId: 'attempt-1',
      ratingDeltaComputationId: 'comp-1',
      attemptNumber: 1,
      attemptStatus: 'persisted',
      attemptedAt: '2026-03-24T00:00:00.000Z',
      resolvedAt: '2026-03-24T00:00:00.000Z'
    });
    repository.savePersistenceAttempt(attempt);
    assert.equal(repository.listPersistenceAttempts('comp-1').length, 1);
    assert.deepEqual(repository.listPersistenceAttempts('missing-comp'), []);

    const reconciliationItem = createRatingReconciliationItem({
      reconciliationItemId: 'recon-1',
      processingRequestId: 'request-1',
      participantAccountId: 'account-a',
      pendingReason: 'storage_failure',
      reconciliationStatus: 'pending_retry',
      nextRetryAt: '2026-03-24T00:00:10.000Z',
      createdAt: '2026-03-24T00:00:00.000Z'
    });
    repository.saveReconciliationItem(reconciliationItem);
    repository.updateReconciliationItem('recon-1', (current) => ({
      ...current,
      processingRequestId: 'request-missing',
      reconciliationStatus: 'completed'
    }));
    assert.deepEqual(repository.listReconciliationItems('missing-request'), []);

    repository.savePostMatchRatingOutcome(
      createPostMatchRatingOutcome({
        postMatchRatingOutcomeId: 'outcome-1',
        matchId: 'match-1',
        requestingAccountId: 'account-a',
        outcomeStatus: 'finalized',
        pendingReason: 'none',
        ratingDelta: 10,
        updatedEloRating: 1210,
        policyLabel: 'standard',
        messageCode: 'NONE',
        generatedAt: '2026-03-24T00:00:00.000Z'
      })
    );
    assert.equal(repository.listPostMatchRatingOutcomes('match-1').length, 1);
    assert.equal(repository.createId().startsWith('rating-'), true);
  } finally {
    db.close();
  }
});

test('match rating repository updates reconciliation items within existing request lists', () => {
  const { db, repository } = createRepoFixture();
  try {
    const reconciliationItem = createRatingReconciliationItem({
      reconciliationItemId: 'recon-existing',
      processingRequestId: 'request-existing',
      participantAccountId: 'account-existing',
      pendingReason: 'storage_failure',
      reconciliationStatus: 'pending_retry',
      nextRetryAt: '2026-03-24T00:00:10.000Z',
      createdAt: '2026-03-24T00:00:00.000Z'
    });
    repository.saveReconciliationItem(reconciliationItem);
    const updatedItem = repository.updateReconciliationItem('recon-existing', (current) => ({
      ...current,
      reconciliationStatus: 'completed'
    }));

    assert.equal(updatedItem.reconciliationStatus, 'completed');
    assert.equal(
      repository
        .listReconciliationItems('request-existing')
        .some((item) => item.reconciliationStatus === 'completed'),
      true
    );
  } finally {
    db.close();
  }
});

test('match rating repository applies persistence failure controls for map and object types', () => {
  const objectFailures = { 'account-a': 1 };
  const { db, repository, createProfile } = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: objectFailures
    }
  });

  try {
    createProfile('account-a', 1600);
    assert.throws(() => {
      repository.applyRatingUpdate({
        accountId: 'account-a',
        matchId: 'match-1',
        nextEloRating: 1610
      });
    }, /Match rating persistence failed/i);
    assert.equal(objectFailures['account-a'], 0);
    assert.equal(
      repository.applyRatingUpdate({
        accountId: 'account-a',
        matchId: 'match-1',
        nextEloRating: 1610
      }).eloRating,
      1610
    );
    assert.equal(
      repository.updateReconciliationItem('missing', (current) => current),
      null
    );
  } finally {
    db.close();
  }

  const mapFailures = new Map([['account-b', 1]]);
  const mapFixture = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: mapFailures
    }
  });
  try {
    mapFixture.createProfile('account-b', 1500);
    assert.throws(() => {
      mapFixture.repository.applyRatingUpdate({
        accountId: 'account-b',
        matchId: 'match-2',
        nextEloRating: 1490
      });
    }, /Match rating persistence failed/i);
    assert.equal(mapFailures.get('account-b'), 0);
  } finally {
    mapFixture.db.close();
  }
});

test('match rating repository covers array failure control and neutralized updates', () => {
  const arrayFailures = [{ key: 'account-c', value: 1 }];
  const originalFind = arrayFailures.find.bind(arrayFailures);
  let findCalls = 0;
  arrayFailures.find = (predicate) => {
    findCalls += 1;
    if (findCalls === 1) {
      return originalFind(predicate);
    }
    return undefined;
  };

  const { db, repository, createProfile } = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: arrayFailures
    }
  });

  try {
    createProfile('account-c', 1400);
    assert.throws(() => {
      repository.applyRatingUpdate({
        accountId: 'account-c',
        matchId: 'match-3',
        nextEloRating: 1410
      });
    }, /Match rating persistence failed/i);
    arrayFailures[0].value = 0;
    assert.equal(
      repository.applyRatingUpdate({
        accountId: 'account-c',
        matchId: 'match-3',
        nextEloRating: 1410
      }).eloRating,
      1410
    );
    repository.reverseRatingUpdate({
      accountId: 'account-c',
      matchId: 'match-3',
      previousEloRating: 1400
    });
    assert.equal(repository.hasAppliedRating('match-3', 'account-c'), false);
    assert.equal(repository.readCurrentRating('missing'), null);
  } finally {
    db.close();
  }
});

test('match rating repository decrements array failures and rejects missing reversals', () => {
  const arrayFailures = [{ key: 'account-array', value: 2 }];
  const { db, repository, createProfile } = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: arrayFailures
    }
  });

  try {
    createProfile('account-array', 1500);
    assert.throws(() => {
      repository.applyRatingUpdate({
        accountId: 'account-array',
        matchId: 'match-array',
        nextEloRating: 1505
      });
    }, /Match rating persistence failed/i);
    assert.equal(arrayFailures[0].value, 1);

    assert.throws(() => {
      repository.reverseRatingUpdate({
        accountId: 'missing-account',
        matchId: 'match-array',
        previousEloRating: 1500
      });
    }, /No competitive rating profile exists/i);
  } finally {
    db.close();
  }
});

test('match rating repository ignores non-collection failure controls', () => {
  const testControls = {
    matchRatingPersistenceFailuresRemainingByAccountId: 5
  };
  const { db, repository, createProfile } = createRepoFixture({ testControls });

  try {
    createProfile('account-primitive', 1500);
    const updated = repository.applyRatingUpdate({
      accountId: 'account-primitive',
      matchId: 'match-primitive',
      nextEloRating: 1501
    });
    assert.equal(updated.eloRating, 1501);
  } finally {
    db.close();
  }
});

test('match rating repository tolerates nullified failure controls during decrement', () => {
  const testControls = {};
  const failureMap = {};
  Object.defineProperty(failureMap, 'account-flip', {
    configurable: true,
    get() {
      testControls.matchRatingPersistenceFailuresRemainingByAccountId = null;
      return 1;
    }
  });
  testControls.matchRatingPersistenceFailuresRemainingByAccountId = failureMap;

  const { db, repository, createProfile } = createRepoFixture({ testControls });
  try {
    createProfile('account-flip', 1500);
    assert.throws(() => {
      repository.applyRatingUpdate({
        accountId: 'account-flip',
        matchId: 'match-flip',
        nextEloRating: 1501
      });
    }, /Match rating persistence failed/i);
  } finally {
    db.close();
  }
});
test('match rating repository defaults persistence failures when none provided', () => {
  const { db, repository, createProfile } = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: null
    }
  });

  try {
    createProfile('account-none', 1550);
    const updated = repository.applyRatingUpdate({
      accountId: 'account-none',
      matchId: 'match-none',
      nextEloRating: 1555
    });
    assert.equal(updated.eloRating, 1555);
  } finally {
    db.close();
  }
});

test('match rating repository covers nullish failure branches', () => {
  const mapFailures = new Map([['account-map', 1]]);
  const mapFixture = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: mapFailures
    }
  });
  try {
    mapFixture.createProfile('account-other', 1500);
    const updated = mapFixture.repository.applyRatingUpdate({
      accountId: 'account-other',
      matchId: 'match-map',
      nextEloRating: 1501
    });
    assert.equal(updated.eloRating, 1501);
  } finally {
    mapFixture.db.close();
  }

  const arrayFailures = [{ key: 'account-array', value: 1 }];
  const arrayFixture = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: arrayFailures
    }
  });
  try {
    arrayFixture.createProfile('account-other', 1500);
    const updated = arrayFixture.repository.applyRatingUpdate({
      accountId: 'account-other',
      matchId: 'match-array-missing',
      nextEloRating: 1502
    });
    assert.equal(updated.eloRating, 1502);
  } finally {
    arrayFixture.db.close();
  }

  let arrayReads = 0;
  let arrayStored;
  const toggleArrayEntry = { key: 'account-toggle' };
  Object.defineProperty(toggleArrayEntry, 'value', {
    configurable: true,
    get() {
      arrayReads += 1;
      return arrayReads === 1 ? 1 : undefined;
    },
    set(value) {
      arrayStored = value;
    }
  });
  const toggleArrayFixture = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: [toggleArrayEntry]
    }
  });
  try {
    toggleArrayFixture.createProfile('account-toggle', 1500);
    assert.throws(() => {
      toggleArrayFixture.repository.applyRatingUpdate({
        accountId: 'account-toggle',
        matchId: 'match-toggle',
        nextEloRating: 1503
      });
    }, /Match rating persistence failed/i);
    assert.equal(arrayStored, -1);
  } finally {
    toggleArrayFixture.db.close();
  }

  let objectReads = 0;
  let objectStored;
  const objectFailures = {};
  Object.defineProperty(objectFailures, 'account-object', {
    configurable: true,
    get() {
      objectReads += 1;
      return objectReads === 1 ? 1 : undefined;
    },
    set(value) {
      objectStored = value;
    }
  });
  const objectFixture = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: objectFailures
    }
  });
  try {
    objectFixture.createProfile('account-object', 1500);
    assert.throws(() => {
      objectFixture.repository.applyRatingUpdate({
        accountId: 'account-object',
        matchId: 'match-object',
        nextEloRating: 1504
      });
    }, /Match rating persistence failed/i);
    assert.equal(objectStored, -1);
  } finally {
    objectFixture.db.close();
  }
});

test('match rating repository covers list defaults and failure map branches', () => {
  const { db, repository } = createRepoFixture();
  try {
    assert.equal(repository.getProcessingRequest('missing-request'), null);
    assert.deepEqual(repository.listParticipantAccounts('missing-request'), []);
    assert.deepEqual(repository.listParticipantRatingStates('missing-request'), []);
    assert.deepEqual(repository.listPersistenceAttempts('missing-comp'), []);
    assert.deepEqual(repository.listReconciliationItems('missing-request'), []);

    const reconciliationItem = createRatingReconciliationItem({
      reconciliationItemId: 'recon-defaults',
      processingRequestId: 'request-defaults',
      participantAccountId: 'account-defaults',
      pendingReason: 'storage_failure',
      reconciliationStatus: 'pending_retry',
      nextRetryAt: '2026-03-24T00:00:10.000Z',
      createdAt: '2026-03-24T00:00:00.000Z'
    });
    repository.saveReconciliationItem(reconciliationItem);
    const updated = repository.updateReconciliationItem('recon-defaults', (current) => ({
      ...current,
      processingRequestId: 'request-missing'
    }));
    assert.equal(updated.processingRequestId, 'request-missing');
    assert.deepEqual(repository.listReconciliationItems('request-missing'), []);
  } finally {
    db.close();
  }

  const mapFailures = new Map([['account-map-hit', 1]]);
  const mapFixture = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: mapFailures
    }
  });
  try {
    mapFixture.createProfile('account-map-miss', 1500);
    const mapUpdate = mapFixture.repository.applyRatingUpdate({
      accountId: 'account-map-miss',
      matchId: 'match-map-miss',
      nextEloRating: 1501
    });
    assert.equal(mapUpdate.eloRating, 1501);

    mapFixture.createProfile('account-map-hit', 1500);
    assert.throws(() => {
      mapFixture.repository.applyRatingUpdate({
        accountId: 'account-map-hit',
        matchId: 'match-map-hit',
        nextEloRating: 1502
      });
    }, /Match rating persistence failed/i);
    assert.equal(mapFailures.get('account-map-hit'), 0);
  } finally {
    mapFixture.db.close();
  }

  const arrayFailures = [{ key: 'account-array-hit', value: 1 }];
  const arrayFixture = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: arrayFailures
    }
  });
  try {
    arrayFixture.createProfile('account-array-hit', 1500);
    assert.throws(() => {
      arrayFixture.repository.applyRatingUpdate({
        accountId: 'account-array-hit',
        matchId: 'match-array-hit',
        nextEloRating: 1503
      });
    }, /Match rating persistence failed/i);
    assert.equal(arrayFailures[0].value, 0);
  } finally {
    arrayFixture.db.close();
  }

  const objectFailures = { 'account-object-hit': 1 };
  const objectFixture = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: objectFailures
    }
  });
  try {
    objectFixture.createProfile('account-object-hit', 1500);
    assert.throws(() => {
      objectFixture.repository.applyRatingUpdate({
        accountId: 'account-object-hit',
        matchId: 'match-object-hit',
        nextEloRating: 1504
      });
    }, /Match rating persistence failed/i);
    assert.equal(objectFailures['account-object-hit'], 0);
  } finally {
    objectFixture.db.close();
  }
});

test('match rating repository exercises nullish fallback branches', () => {
  const mapFailures = new Map([['account-map-null', undefined]]);
  const { db, repository, createProfile } = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: mapFailures
    }
  });
  try {
    createProfile('account-map-null', 1500);
    const updated = repository.applyRatingUpdate({
      accountId: 'account-map-null',
      matchId: 'match-map-null',
      nextEloRating: 1501
    });
    assert.equal(updated.eloRating, 1501);
    assert.equal(repository.getProcessingRequest('missing-request'), null);
    assert.deepEqual(repository.listParticipantAccounts('missing-request'), []);
    assert.deepEqual(repository.listParticipantRatingStates('missing-request'), []);
    assert.deepEqual(repository.listPersistenceAttempts('missing-comp'), []);
    assert.deepEqual(repository.listReconciliationItems('missing-request'), []);

    const reconciliationItem = createRatingReconciliationItem({
      reconciliationItemId: 'recon-fallback',
      processingRequestId: 'request-fallback',
      participantAccountId: 'account-fallback',
      pendingReason: 'storage_failure',
      reconciliationStatus: 'pending_retry',
      nextRetryAt: '2026-03-24T00:00:10.000Z',
      createdAt: '2026-03-24T00:00:00.000Z'
    });
    repository.saveReconciliationItem(reconciliationItem);
    const updatedItem = repository.updateReconciliationItem('recon-fallback', (current) => ({
      ...current,
      processingRequestId: 'request-missing'
    }));
    assert.equal(updatedItem.processingRequestId, 'request-missing');
  } finally {
    db.close();
  }

  const arrayEntry = { key: 'account-array-fallback' };
  let arrayReads = 0;
  Object.defineProperty(arrayEntry, 'value', {
    configurable: true,
    get() {
      arrayReads += 1;
      return arrayReads === 1 ? 1 : undefined;
    },
    set(value) {
      arrayEntry.storedValue = value;
    }
  });
  const arrayFixture = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: [arrayEntry]
    }
  });
  try {
    arrayFixture.createProfile('account-array-fallback', 1500);
    assert.throws(() => {
      arrayFixture.repository.applyRatingUpdate({
        accountId: 'account-array-fallback',
        matchId: 'match-array-fallback',
        nextEloRating: 1502
      });
    }, /Match rating persistence failed/i);
    assert.equal(arrayEntry.storedValue, -1);
  } finally {
    arrayFixture.db.close();
  }

  const objectFailures = {};
  let objectReads = 0;
  Object.defineProperty(objectFailures, 'account-object-fallback', {
    configurable: true,
    get() {
      objectReads += 1;
      return objectReads === 1 ? 1 : undefined;
    },
    set(value) {
      objectFailures.storedValue = value;
    }
  });
  const objectFixture = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: objectFailures
    }
  });
  try {
    objectFixture.createProfile('account-object-fallback', 1500);
    assert.throws(() => {
      objectFixture.repository.applyRatingUpdate({
        accountId: 'account-object-fallback',
        matchId: 'match-object-fallback',
        nextEloRating: 1503
      });
    }, /Match rating persistence failed/i);
    assert.equal(objectFailures.storedValue, -1);
  } finally {
    objectFixture.db.close();
  }
});

test('match rating repository covers nullish list defaults and missing processing requests', () => {
  const mapFailures = new Map([['account-hit', 1]]);
  const { db, repository, createProfile } = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: mapFailures
    }
  });

  try {
    createProfile('account-miss', 1500);
    const updated = repository.applyRatingUpdate({
      accountId: 'account-miss',
      matchId: 'match-miss',
      nextEloRating: 1501
    });
    assert.equal(updated.eloRating, 1501);

    const processingRequest = createMatchRatingProcessingRequest({
      processingRequestId: 'request-branch',
      matchId: 'match-branch',
      authoritativeResultId: 'result-branch',
      participantCount: 2,
      matchStatusAtStart: 'finalized_valid',
      processingStatus: 'pending_retrieval',
      triggeredAt: '2026-03-24T00:00:00.000Z'
    });
    repository.createProcessingRequest(processingRequest);
    assert.equal(repository.getProcessingRequest('request-branch').matchId, 'match-branch');
    assert.equal(repository.getProcessingRequest('missing-request'), null);
    assert.deepEqual(repository.listParticipantAccounts('missing-request'), []);
    assert.deepEqual(repository.listParticipantRatingStates('missing-request'), []);
    assert.deepEqual(repository.listPersistenceAttempts('missing-comp'), []);
    assert.deepEqual(repository.listReconciliationItems('missing-request'), []);

    const reconciliationItem = createRatingReconciliationItem({
      reconciliationItemId: 'recon-branch',
      processingRequestId: 'request-branch',
      participantAccountId: 'account-branch',
      pendingReason: 'storage_failure',
      reconciliationStatus: 'pending_retry',
      nextRetryAt: '2026-03-24T00:00:10.000Z',
      createdAt: '2026-03-24T00:00:00.000Z'
    });
    repository.saveReconciliationItem(reconciliationItem);
    const updatedItem = repository.updateReconciliationItem('recon-branch', (current) => ({
      ...current,
      processingRequestId: 'request-missing'
    }));
    assert.equal(updatedItem.processingRequestId, 'request-missing');
  } finally {
    db.close();
  }
});

test('match rating repository decrements with nullish failure values', () => {
  const arrayEntry = { key: 'account-array-nullish' };
  let arrayReads = 0;
  let arrayStored;
  Object.defineProperty(arrayEntry, 'value', {
    configurable: true,
    get() {
      arrayReads += 1;
      return arrayReads === 1 ? 1 : undefined;
    },
    set(value) {
      arrayStored = value;
    }
  });
  const arrayFixture = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: [arrayEntry]
    }
  });

  try {
    arrayFixture.createProfile('account-array-nullish', 1500);
    assert.throws(() => {
      arrayFixture.repository.applyRatingUpdate({
        accountId: 'account-array-nullish',
        matchId: 'match-array-nullish',
        nextEloRating: 1502
      });
    }, /Match rating persistence failed/i);
    assert.equal(arrayStored, -1);
  } finally {
    arrayFixture.db.close();
  }

  const objectFailures = {};
  let objectReads = 0;
  let objectStored;
  Object.defineProperty(objectFailures, 'account-object-nullish', {
    configurable: true,
    get() {
      objectReads += 1;
      return objectReads === 1 ? 1 : undefined;
    },
    set(value) {
      objectStored = value;
    }
  });
  const objectFixture = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: objectFailures
    }
  });
  try {
    objectFixture.createProfile('account-object-nullish', 1500);
    assert.throws(() => {
      objectFixture.repository.applyRatingUpdate({
        accountId: 'account-object-nullish',
        matchId: 'match-object-nullish',
        nextEloRating: 1503
      });
    }, /Match rating persistence failed/i);
    assert.equal(objectStored, -1);
  } finally {
    objectFixture.db.close();
  }
});

test('match rating repository reuses existing lists on subsequent saves', () => {
  const { db, repository } = createRepoFixture();
  try {
    const request = createMatchRatingProcessingRequest({
      processingRequestId: 'request-reuse',
      matchId: 'match-reuse',
      authoritativeResultId: 'result-reuse',
      participantCount: 2,
      matchStatusAtStart: 'finalized_valid',
      processingStatus: 'pending_retrieval',
      triggeredAt: '2026-03-24T00:00:00.000Z'
    });
    repository.createProcessingRequest(request);
    const updated = repository.updateProcessingRequest('request-reuse', (current) => ({
      ...current,
      processingStatus: 'completed'
    }));
    assert.equal(updated.processingStatus, 'completed');

    repository.saveParticipantAccounts('request-reuse', ['account-a', 'account-a', null, undefined]);

    const state = createParticipantRatingState({
      participantRatingStateId: 'state-reuse-1',
      processingRequestId: 'request-reuse',
      participantAccountId: 'account-a',
      participantRole: 'registered_user',
      ratingPolicyType: 'standard',
      currentEloRating: 1200,
      stateAvailability: 'available',
      evaluatedAt: '2026-03-24T00:00:00.000Z'
    });
    repository.saveParticipantRatingState(state);
    repository.saveParticipantRatingState({
      ...state,
      participantRatingStateId: 'state-reuse-2',
      participantAccountId: 'account-b'
    });
    assert.equal(repository.listParticipantRatingStates('request-reuse').length, 2);

    const computation = createRatingDeltaComputation({
      ratingDeltaComputationId: 'comp-reuse-1',
      processingRequestId: 'request-reuse',
      participantAccountId: 'account-a',
      preMatchEloRating: 1200,
      expectedOutcomeProfile: 'standard_expected',
      actualOutcome: 'win',
      appliedPolicyType: 'standard',
      ratingDelta: 10,
      postMatchEloRating: 1210,
      computationStatus: 'calculated',
      computedAt: '2026-03-24T00:00:00.000Z'
    });
    repository.saveRatingDeltaComputation(computation);
    repository.saveRatingDeltaComputation({
      ...computation,
      ratingDeltaComputationId: 'comp-reuse-2',
      participantAccountId: 'account-b'
    });
    assert.equal(repository.listRatingDeltaComputations('request-reuse').length, 2);

    const attempt = createMatchRatingPersistenceAttempt({
      persistenceAttemptId: 'attempt-reuse-1',
      ratingDeltaComputationId: 'comp-reuse-1',
      attemptNumber: 1,
      attemptStatus: 'persisted',
      attemptedAt: '2026-03-24T00:00:00.000Z',
      resolvedAt: '2026-03-24T00:00:00.000Z'
    });
    repository.savePersistenceAttempt(attempt);
    repository.savePersistenceAttempt({
      ...attempt,
      persistenceAttemptId: 'attempt-reuse-2',
      attemptNumber: 2
    });
    assert.equal(repository.listPersistenceAttempts('comp-reuse-1').length, 2);

    const reconciliationItem = createRatingReconciliationItem({
      reconciliationItemId: 'recon-reuse-1',
      processingRequestId: 'request-reuse',
      participantAccountId: 'account-a',
      pendingReason: 'storage_failure',
      reconciliationStatus: 'pending_retry',
      nextRetryAt: '2026-03-24T00:00:10.000Z',
      createdAt: '2026-03-24T00:00:00.000Z'
    });
    repository.saveReconciliationItem(reconciliationItem);
    repository.saveReconciliationItem({
      ...reconciliationItem,
      reconciliationItemId: 'recon-reuse-2',
      participantAccountId: 'account-b'
    });
    assert.equal(repository.listReconciliationItems('request-reuse').length, 2);
  } finally {
    db.close();
  }
});

test('match rating repository handles array failures with undefined entries', () => {
  const arrayFailures = [undefined, { key: 'account-array-undefined', value: 1 }];
  const { db, repository, createProfile } = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: arrayFailures
    }
  });

  try {
    createProfile('account-array-undefined', 1500);
    assert.throws(() => {
      repository.applyRatingUpdate({
        accountId: 'account-array-undefined',
        matchId: 'match-array-undefined',
        nextEloRating: 1501
      });
    }, /Match rating persistence failed/i);

    createProfile('account-array-miss', 1500);
    const updated = repository.applyRatingUpdate({
      accountId: 'account-array-miss',
      matchId: 'match-array-miss',
      nextEloRating: 1502
    });
    assert.equal(updated.eloRating, 1502);
  } finally {
    db.close();
  }
});

test('match rating repository exercises map, array, and list branches explicitly', () => {
  const mapFailures = new Map([['account-map-branch', 1]]);
  const arrayEntry = { key: 'account-array-branch' };
  let arrayReads = 0;
  Object.defineProperty(arrayEntry, 'value', {
    configurable: true,
    get() {
      arrayReads += 1;
      return arrayReads === 1 ? 1 : undefined;
    },
    set(value) {
      arrayEntry.storedValue = value;
    }
  });
  const { db, repository, createProfile } = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: mapFailures
    }
  });

  try {
    createProfile('account-map-branch', 1500);
    assert.throws(() => {
      repository.applyRatingUpdate({
        accountId: 'account-map-branch',
        matchId: 'match-map-branch',
        nextEloRating: 1505
      });
    }, /Match rating persistence failed/i);
    assert.equal(mapFailures.get('account-map-branch'), 0);

    repository.saveParticipantAccounts('request-branch', ['account-a', '', null, 'account-b']);

    const request = createMatchRatingProcessingRequest({
      processingRequestId: 'request-branch',
      matchId: 'match-branch',
      authoritativeResultId: 'result-branch',
      participantCount: 2,
      matchStatusAtStart: 'finalized_valid',
      processingStatus: 'pending_retrieval',
      triggeredAt: '2026-03-24T00:00:00.000Z'
    });
    repository.createProcessingRequest(request);
    const duplicate = repository.createProcessingRequest({
      ...request,
      processingRequestId: 'request-branch-2'
    });
    assert.equal(duplicate.processingRequestId, 'request-branch');

    const updatedRequest = repository.updateProcessingRequest('request-branch', (current) => ({
      ...current,
      processingStatus: 'completed'
    }));
    assert.equal(updatedRequest.processingStatus, 'completed');

    const state = createParticipantRatingState({
      participantRatingStateId: 'state-branch',
      processingRequestId: 'request-branch',
      participantAccountId: 'account-a',
      participantRole: 'registered_user',
      ratingPolicyType: 'standard',
      currentEloRating: 1200,
      stateAvailability: 'available',
      evaluatedAt: '2026-03-24T00:00:00.000Z'
    });
    repository.saveParticipantRatingState(state);
    assert.equal(repository.listParticipantRatingStates('request-branch').length, 1);

    const computation = createRatingDeltaComputation({
      ratingDeltaComputationId: 'comp-branch',
      processingRequestId: 'request-branch',
      participantAccountId: 'account-a',
      preMatchEloRating: 1200,
      expectedOutcomeProfile: 'standard_expected',
      actualOutcome: 'win',
      appliedPolicyType: 'standard',
      ratingDelta: 10,
      postMatchEloRating: 1210,
      computationStatus: 'calculated',
      computedAt: '2026-03-24T00:00:00.000Z'
    });
    repository.saveRatingDeltaComputation(computation);

    const attempt = createMatchRatingPersistenceAttempt({
      persistenceAttemptId: 'attempt-branch',
      ratingDeltaComputationId: 'comp-branch',
      attemptNumber: 1,
      attemptStatus: 'persisted',
      attemptedAt: '2026-03-24T00:00:00.000Z',
      resolvedAt: '2026-03-24T00:00:00.000Z'
    });
    repository.savePersistenceAttempt(attempt);
    assert.equal(repository.listPersistenceAttempts('comp-branch').length, 1);
  } finally {
    db.close();
  }

  const arrayFixture = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: [arrayEntry]
    }
  });
  try {
    arrayFixture.createProfile('account-array-branch', 1500);
    assert.throws(() => {
      arrayFixture.repository.applyRatingUpdate({
        accountId: 'account-array-branch',
        matchId: 'match-array-branch',
        nextEloRating: 1506
      });
    }, /Match rating persistence failed/i);
    assert.equal(arrayEntry.storedValue, -1);
  } finally {
    arrayFixture.db.close();
  }
});

test('participant rating state service normalizes inputs and captures missing states', () => {
  const { db, repository, playerCompetitiveProfileModel, createProfile } = createRepoFixture();
  try {
    createProfile('account-available', 1500);
    createProfile('account-provisional', 1200);

    const service = createParticipantRatingStateService({
      clock: {
        now: () => new Date('2026-03-24T00:00:00.000Z')
      },
      matchRatingRepository: repository,
      playerCompetitiveProfileModel,
      testControls: {
        provisionalAccountIds: new Set(['account-provisional']),
        invalidRatingAccountIds: ['account-invalid']
      }
    });

    const evaluation = service.evaluateParticipantStates({
      processingRequestId: 'request-1',
      participantAccountIds: ['account-available', 'account-invalid', 'account-missing']
    });

    assert.equal(evaluation.hasMissing, true);
    assert.equal(
      evaluation.states.find((state) => state.participantAccountId === 'account-invalid').stateAvailability,
      'invalid'
    );
    assert.equal(
      evaluation.states.find((state) => state.participantAccountId === 'account-missing').stateAvailability,
      'missing'
    );
    assert.equal(
      evaluation.states.find((state) => state.participantAccountId === 'account-available').stateAvailability,
      'available'
    );

    const objectService = createParticipantRatingStateService({
      clock: {
        now: () => new Date('2026-03-24T00:00:00.000Z')
      },
      matchRatingRepository: repository,
      playerCompetitiveProfileModel,
      testControls: {
        provisionalAccountIds: { 'account-provisional': true },
        invalidRatingAccountIds: { 'account-invalid': true }
      }
    });
    const objectEvaluation = objectService.evaluateParticipantStates({
      processingRequestId: 'request-2',
      participantAccountIds: ['account-provisional']
    });
    assert.equal(objectEvaluation.states[0].ratingPolicyType, 'provisional');

    const emptyService = createParticipantRatingStateService({
      clock: {
        now: () => new Date('2026-03-24T00:00:00.000Z')
      },
      matchRatingRepository: repository,
      playerCompetitiveProfileModel,
      testControls: {}
    });
    const emptyEvaluation = emptyService.evaluateParticipantStates({
      processingRequestId: 'request-3',
      participantAccountIds: ['account-available']
    });
    assert.equal(emptyEvaluation.states[0].ratingPolicyType, 'standard');

    const primitiveService = createParticipantRatingStateService({
      clock: {
        now: () => new Date('2026-03-24T00:00:00.000Z')
      },
      matchRatingRepository: repository,
      playerCompetitiveProfileModel,
      testControls: {
        provisionalAccountIds: 1
      }
    });
    const primitiveEvaluation = primitiveService.evaluateParticipantStates({
      processingRequestId: 'request-4',
      participantAccountIds: ['account-available']
    });
    assert.equal(primitiveEvaluation.states[0].ratingPolicyType, 'standard');
  } finally {
    db.close();
  }
});

test('match rating computation service enforces winner and availability rules', () => {
  const clock = createFakeClock('2026-03-24T00:00:00.000Z');
  const { db, repository } = createRepoFixture();
  try {
    const service = createMatchRatingComputationService({
      clock,
      matchRatingRepository: repository,
      provisionalRatingPolicyService: createProvisionalRatingPolicyService({ kFactor: Number.NaN })
    });

    const participantStates = [
      {
        participantAccountId: 'account-a',
        currentEloRating: 1500,
        ratingPolicyType: 'standard',
        stateAvailability: 'available'
      },
      {
        participantAccountId: 'account-b',
        currentEloRating: 1500,
        ratingPolicyType: 'provisional',
        stateAvailability: 'available'
      }
    ];

    const computations = service.compute({
      processingRequestId: 'request-1',
      participantStates,
      winnerAccountId: ''
    });
    assert.equal(computations.length, 2);

    const undefinedWinner = service.compute({
      processingRequestId: 'request-1',
      participantStates,
      winnerAccountId: undefined
    });
    assert.equal(undefinedWinner[0].actualOutcome, 'draw');

    const leftWinner = service.compute({
      processingRequestId: 'request-1',
      participantStates: [
        {
          participantAccountId: 'account-a',
          currentEloRating: 1500,
          ratingPolicyType: 'provisional',
          stateAvailability: 'available'
        },
        {
          participantAccountId: 'account-b',
          currentEloRating: 1500,
          ratingPolicyType: 'standard',
          stateAvailability: 'available'
        }
      ],
      winnerAccountId: 'account-a'
    });
    assert.equal(leftWinner[0].actualOutcome, 'win');
    assert.equal(leftWinner[1].actualOutcome, 'loss');

    const rightWinner = service.compute({
      processingRequestId: 'request-1',
      participantStates,
      winnerAccountId: 'account-b'
    });
    assert.equal(rightWinner[0].actualOutcome, 'loss');

    assert.throws(() => {
      service.compute({
        processingRequestId: 'request-1',
        participantStates: [],
        winnerAccountId: null
      });
    }, /Exactly two participant rating states/i);
    assert.throws(() => {
      service.compute({
        processingRequestId: 'request-1',
        participantStates,
        winnerAccountId: 'account-missing'
      });
    }, /winnerAccountId must match/i);
    assert.throws(() => {
      service.compute({
        processingRequestId: 'request-1',
        participantStates: [
          {
            participantAccountId: 'account-a',
            currentEloRating: 1500,
            ratingPolicyType: 'standard',
            stateAvailability: 'available'
          },
          {
            participantAccountId: 'account-b',
            currentEloRating: null,
            ratingPolicyType: 'standard',
            stateAvailability: 'missing'
          }
        ],
        winnerAccountId: 'account-a'
      });
    }, /Participant rating states must be available/i);
  } finally {
    db.close();
  }
});

test('operational event service sanitizes secret metadata', () => {
  const model = createMatchRatingOperationalEventModel();
  const service = createMatchRatingOperationalEventService({
    clock: {
      now: () => new Date('2026-03-24T00:00:00.000Z')
    },
    operationalEventModel: model
  });

  service.recordEvent({
    correlationProcessingRequestId: 'request-1',
    eventType: 'persistence_retryable_failure',
    matchId: 'match-1',
    metadata: {
      safe: 'ok',
      token: 'secret-token',
      nested: {
        password: 'hidden',
        value: 4
      },
      list: [
        { cookie: 'secret-cookie', value: 1 },
        { safe: 'ok' }
      ]
    },
    participantAccountId: 'account-1'
  });
  service.recordEvent({
    correlationProcessingRequestId: 'request-2',
    eventType: 'simple',
    matchId: 'match-2',
    metadata: 'raw'
  });

  const event = service.listEvents()[0];
  assert.deepEqual(event.metadata, {
    safe: 'ok',
    nested: {
      value: 4
    },
    list: [
      { value: 1 },
      { safe: 'ok' }
    ]
  });
  assert.equal(service.listEvents()[1].metadata, 'raw');
});

test('reconciliation and hold services handle pending, resolved, and adjudication paths', () => {
  const { db, repository, createProfile } = createRepoFixture();
  try {
    createProfile('account-a', 1500);
    createProfile('account-b', 1400);

    const operationalEventModel = createMatchRatingOperationalEventModel();
    const operationalEventService = createMatchRatingOperationalEventService({
      clock: {
        now: () => new Date('2026-03-24T00:00:00.000Z')
      },
      operationalEventModel
    });
    const reconciliationService = createMatchRatingReconciliationService({
      clock: {
        now: () => new Date('2026-03-24T00:00:00.000Z')
      },
      matchRatingRepository: repository,
      operationalEventService
    });
    const holdService = createMatchRatingHoldService({
      clock: {
        now: () => new Date('2026-03-24T00:00:00.000Z')
      },
      matchRatingRepository: repository,
      operationalEventService,
      reconciliationService
    });

    const request = createMatchRatingProcessingRequest({
      processingRequestId: 'request-1',
      matchId: 'match-1',
      authoritativeResultId: 'result-1',
      participantCount: 2,
      matchStatusAtStart: 'finalized_valid',
      processingStatus: 'pending_retrieval',
      triggeredAt: '2026-03-24T00:00:00.000Z'
    });
    repository.createProcessingRequest(request);

    const computation = createRatingDeltaComputation({
      ratingDeltaComputationId: 'comp-1',
      processingRequestId: 'request-1',
      participantAccountId: 'account-a',
      preMatchEloRating: 1500,
      expectedOutcomeProfile: 'standard_expected',
      actualOutcome: 'win',
      appliedPolicyType: 'standard',
      ratingDelta: 10,
      postMatchEloRating: 1510,
      computationStatus: 'calculated',
      computedAt: '2026-03-24T00:00:00.000Z'
    });
    const ignoredComputation = createRatingDeltaComputation({
      ratingDeltaComputationId: 'comp-2',
      processingRequestId: 'request-1',
      participantAccountId: 'account-b',
      preMatchEloRating: 1400,
      expectedOutcomeProfile: 'standard_expected',
      actualOutcome: 'loss',
      appliedPolicyType: 'standard',
      ratingDelta: -10,
      postMatchEloRating: 1390,
      computationStatus: 'calculated',
      computedAt: '2026-03-24T00:00:00.000Z'
    });
    repository.saveRatingDeltaComputation(computation);
    repository.saveRatingDeltaComputation(ignoredComputation);
    repository.applyRatingUpdate({
      accountId: 'account-a',
      matchId: 'match-1',
      nextEloRating: 1510
    });

    const pendingItem = reconciliationService.recordFailure({
      processingRequestId: 'request-1',
      participantAccountId: 'account-b',
      matchId: 'match-1'
    });
    const repeat = reconciliationService.recordFailure({
      processingRequestId: 'request-1',
      participantAccountId: 'account-b',
      matchId: 'match-1'
    });
    assert.equal(pendingItem.reconciliationItemId, repeat.reconciliationItemId);
    assert.equal(operationalEventModel.list().length, 1);

    assert.equal(
      reconciliationService.markResolved({
        processingRequestId: 'request-1',
        participantAccountId: 'missing'
      }),
      null
    );
    const resolved = reconciliationService.markResolved({
      processingRequestId: 'request-1',
      participantAccountId: 'account-b'
    });
    assert.equal(resolved.reconciliationStatus, 'completed');

    repository.saveReconciliationItem(
      createRatingReconciliationItem({
        reconciliationItemId: 'recon-2',
        processingRequestId: 'request-1',
        participantAccountId: 'account-a',
        reconciliationStatus: 'pending_retry',
        pendingReason: 'storage_failure',
        createdAt: '2026-03-24T00:00:00.000Z'
      })
    );
    repository.saveReconciliationItem(
      createRatingReconciliationItem({
        reconciliationItemId: 'recon-3',
        processingRequestId: 'request-1',
        participantAccountId: 'account-b',
        reconciliationStatus: 'completed',
        pendingReason: 'storage_failure',
        createdAt: '2026-03-24T00:00:00.000Z',
        resolvedAt: '2026-03-24T00:00:00.000Z'
      })
    );
    const newFailure = reconciliationService.recordFailure({
      processingRequestId: 'request-1',
      participantAccountId: 'account-b',
      matchId: 'match-1'
    });
    assert.notEqual(newFailure.reconciliationItemId, 'recon-3');
    reconciliationService.cancelForAdjudication({
      processingRequestId: 'request-1',
      matchId: 'match-1'
    });
    assert.equal(
      repository.listReconciliationItems('request-1').some(
        (item) => item.reconciliationStatus === 'canceled_for_adjudication'
      ),
      true
    );

    holdService.applyAdjudicationHold({
      matchId: 'match-1',
      processingRequestId: 'request-1'
    });
    assert.equal(repository.hasAppliedRating('match-1', 'account-a'), false);
  } finally {
    db.close();
  }
});

test('match rating outcome query service handles pending, forbidden, and completed cases', () => {
  const { db, repository } = createRepoFixture();
  try {
    const queryService = createMatchRatingOutcomeQueryService({
      clock: {
        now: () => new Date('2026-03-24T00:00:00.000Z')
      },
      matchRatingRepository: repository
    });

    const pending = queryService.getOutcome({
      matchId: 'match-1',
      accountId: 'account-a'
    });
    assert.equal(pending.body.pendingReason, 'processing_not_started');
    assert.throws(() => {
      queryService.getOutcome({
        matchId: '',
        accountId: 'account-a'
      });
    }, /matchId is required/i);

    const request = createMatchRatingProcessingRequest({
      processingRequestId: 'request-1',
      matchId: 'match-1',
      authoritativeResultId: 'result-1',
      participantCount: 2,
      matchStatusAtStart: 'finalized_valid',
      processingStatus: 'held_for_adjudication',
      triggeredAt: '2026-03-24T00:00:00.000Z'
    });
    repository.createProcessingRequest(request);
    repository.saveParticipantAccounts('request-1', ['account-a', 'account-b']);

    const adjudication = queryService.getOutcome({
      matchId: 'match-1',
      accountId: 'account-a'
    });
    assert.equal(adjudication.body.outcomeStatus, 'under_adjudication');
    assert.throws(() => {
      queryService.getOutcome({
        matchId: 'match-1',
        accountId: ''
      });
    }, /accountId is required/i);

    assert.throws(() => {
      queryService.getOutcome({
        matchId: 'match-1',
        accountId: 'account-c'
      });
    }, /not authorized/i);

    repository.updateProcessingRequest('request-1', (current) => ({
      ...current,
      processingStatus: 'pending_persistence'
    }));
    const pendingPersistence = queryService.getOutcome({
      matchId: 'match-1',
      accountId: 'account-a'
    });
    assert.equal(pendingPersistence.body.pendingReason, 'persistence_retry');

    repository.saveParticipantAccounts('request-1', []);
    const emptyParticipantAccess = queryService.getOutcome({
      matchId: 'match-1',
      accountId: 'account-c'
    });
    assert.equal(emptyParticipantAccess.body.pendingReason, 'persistence_retry');

    repository.updateProcessingRequest('request-1', (current) => ({
      ...current,
      processingStatus: 'held_for_missing_rating_state'
    }));
  const missingState = queryService.getOutcome({
    matchId: 'match-1',
    accountId: 'account-a'
  });
  assert.equal(missingState.body.pendingReason, 'missing_rating_state');

  const calculatingRequest = createMatchRatingProcessingRequest({
    processingRequestId: 'request-2',
    matchId: 'match-2',
    authoritativeResultId: 'result-2',
    participantCount: 2,
    matchStatusAtStart: 'finalized_valid',
    processingStatus: 'calculating',
    triggeredAt: '2026-03-24T00:00:00.000Z'
  });
  repository.createProcessingRequest(calculatingRequest);
  repository.saveParticipantAccounts('request-2', ['account-a']);
  const calculatingOutcome = queryService.getOutcome({
    matchId: 'match-2',
    accountId: 'account-a'
  });
  assert.equal(calculatingOutcome.body.pendingReason, 'processing_not_started');

  repository.savePostMatchRatingOutcome(
    createPostMatchRatingOutcome({
      postMatchRatingOutcomeId: 'outcome-1',
      matchId: 'match-1',
      requestingAccountId: 'account-a',
        outcomeStatus: 'finalized',
        pendingReason: 'none',
        ratingDelta: 4,
        updatedEloRating: 1504,
        policyLabel: 'standard',
        messageCode: 'NONE',
        generatedAt: '2026-03-24T00:00:00.000Z'
      })
    );
    const finalized = queryService.getOutcome({
      matchId: 'match-1',
      accountId: 'account-a'
    });
    assert.equal(finalized.body.outcomeStatus, 'finalized');

    repository.updateProcessingRequest('request-1', (current) => ({
      ...current,
      processingStatus: 'completed'
    }));
    assert.throws(() => {
      queryService.getOutcome({
        matchId: 'match-1',
        accountId: 'account-b'
    });
  }, /No match rating outcome exists/i);
  } finally {
    db.close();
  }
});

test('match rating processing orchestrator handles holds, persistence retries, and completion', async () => {
  const persistenceFailures = { 'account-b': 0 };
  const { db, repository, createProfile, playerCompetitiveProfileModel } = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: persistenceFailures,
      invalidRatingAccountIds: { 'account-missing': true }
    }
  });

  try {
    createProfile('account-a', 1500);
    createProfile('account-b', 1500);
    createProfile('123', 1500);

    const operationalEventService = createMatchRatingOperationalEventService({
      clock: {
        now: () => new Date('2026-03-24T00:00:00.000Z')
      },
      operationalEventModel: createMatchRatingOperationalEventModel()
    });
    const reconciliationService = createMatchRatingReconciliationService({
      clock: {
        now: () => new Date('2026-03-24T00:00:00.000Z')
      },
      matchRatingRepository: repository,
      operationalEventService
    });
    const holdService = createMatchRatingHoldService({
      clock: {
        now: () => new Date('2026-03-24T00:00:00.000Z')
      },
      matchRatingRepository: repository,
      operationalEventService,
      reconciliationService
    });
    const participantRatingStateService = createParticipantRatingStateService({
      clock: {
        now: () => new Date('2026-03-24T00:00:00.000Z')
      },
      matchRatingRepository: repository,
      playerCompetitiveProfileModel,
      testControls: {
        invalidRatingAccountIds: { 'account-missing': true }
      }
    });
    const computationService = createMatchRatingComputationService({
      clock: {
        now: () => new Date('2026-03-24T00:00:00.000Z')
      },
      matchRatingRepository: repository
    });
    const orchestrator = createMatchRatingProcessingOrchestrator({
      clock: {
        now: () => new Date('2026-03-24T00:00:00.000Z')
      },
      matchRatingComputationService: computationService,
      matchRatingHoldService: holdService,
      matchRatingOperationalEventService: operationalEventService,
      matchRatingRepository: repository,
      matchRatingReconciliationService: reconciliationService,
      participantRatingStateService
    });

    await assert.rejects(
      orchestrator.processFinalizedResult({
        matchId: '',
        payload: {
          authoritativeResultId: 'result-1',
          participants: ['account-a', 'account-b'],
          resultStatus: 'finalized_valid'
        }
      }),
      /matchId is required/i
    );
    await assert.rejects(
      orchestrator.processFinalizedResult({
        matchId: 'match-invalid',
        payload: {
          authoritativeResultId: '',
          participants: ['account-a', 'account-b'],
          resultStatus: 'finalized_valid'
        }
      }),
      /authoritativeResultId is required/i
    );
    await assert.rejects(
      orchestrator.processFinalizedResult({
        matchId: 'match-invalid',
        payload: {
          authoritativeResultId: 'result-1',
          participants: ['account-a', 'account-b'],
          resultStatus: 'invalid'
        }
      }),
      /resultStatus must be finalized_valid/i
    );
    await assert.rejects(
      orchestrator.processFinalizedResult({
        matchId: 'match-invalid',
        payload: {
          authoritativeResultId: 'result-1',
          participants: ['account-a'],
          resultStatus: 'finalized_valid'
        }
      }),
      /participants must be an array of exactly 2/i
    );
    await assert.rejects(
      orchestrator.processFinalizedResult({
        matchId: 'match-invalid',
        payload: {
          authoritativeResultId: 'result-1',
          participants: ['account-a', ' '],
          resultStatus: 'finalized_valid'
        }
      }),
      /participants entries must be non-empty strings/i
    );
    await assert.rejects(
      orchestrator.processFinalizedResult({
        matchId: 'match-invalid',
        payload: {
          authoritativeResultId: 'result-1',
          participants: [undefined, 'account-b'],
          resultStatus: 'finalized_valid'
        }
      }),
      /participants entries must be non-empty strings/i
    );

    const pendingMissing = await orchestrator.processFinalizedResult({
      matchId: 'match-missing',
      payload: {
        authoritativeResultId: 'result-2',
        participants: ['account-a', 'account-missing'],
        resultStatus: 'finalized_valid',
        winnerAccountId: 'account-a'
      }
    });
    assert.equal(pendingMissing.body.processingStatus, 'held_for_missing_rating_state');

    const completedResponse = await orchestrator.processFinalizedResult({
      matchId: 'match-1',
      payload: {
        authoritativeResultId: 'result-1',
        participants: ['account-a', 'account-b'],
        resultStatus: 'finalized_valid',
        winnerAccountId: 'account-a'
      }
    });
    assert.equal(completedResponse.status, 200);

    const completedNullFinalizedAtRequest = createMatchRatingProcessingRequest({
      processingRequestId: 'request-null-finalized',
      matchId: 'match-null-finalized',
      authoritativeResultId: 'result-null-finalized',
      participantCount: 2,
      matchStatusAtStart: 'finalized_valid',
      processingStatus: 'completed',
      triggeredAt: '2026-03-24T00:00:00.000Z',
      completedAt: null
    });
    repository.createProcessingRequest(completedNullFinalizedAtRequest);
    const completedNullFinalizedAt = await orchestrator.processFinalizedResult({
      matchId: 'match-null-finalized',
      payload: {
        authoritativeResultId: 'result-null-finalized',
        participants: ['account-a', 'account-b'],
        resultStatus: 'finalized_valid'
      }
    });
    assert.equal(completedNullFinalizedAt.body.finalizedAt, '2026-03-24T00:00:00.000Z');

    persistenceFailures['account-b'] = 1;
    const pendingPersistence = await orchestrator.processFinalizedResult({
      matchId: 'match-2',
      payload: {
        authoritativeResultId: 'result-3',
        participants: ['account-a', 'account-b'],
        resultStatus: 'finalized_valid',
        winnerAccountId: 'account-a'
      }
    });
    assert.equal(pendingPersistence.status, 202);

    const numericParticipant = await orchestrator.processFinalizedResult({
      matchId: 'match-numeric',
      payload: {
        authoritativeResultId: 'result-numeric',
        participants: [123, 'account-b'],
        resultStatus: 'finalized_valid'
      }
    });
    assert.equal(numericParticipant.status, 200);

    const pendingRequestForHold = createMatchRatingProcessingRequest({
      processingRequestId: 'request-hold',
      matchId: 'match-hold',
      authoritativeResultId: 'result-hold',
      participantCount: 2,
      matchStatusAtStart: 'finalized_valid',
      processingStatus: 'pending_persistence',
      triggeredAt: '2026-03-24T00:00:00.000Z'
    });
    repository.createProcessingRequest(pendingRequestForHold);
    repository.saveParticipantAccounts('request-hold', ['account-a', 'account-b']);
    const heldExisting = await orchestrator.processFinalizedResult({
      matchId: 'match-hold',
      payload: {
        authoritativeResultId: 'result-hold',
        participants: ['account-a', 'account-b'],
        resultStatus: 'invalidated',
        winnerAccountId: 'account-a'
      }
    });
    assert.equal(heldExisting.body.processingStatus, 'held_for_adjudication');

    const heldNew = await orchestrator.processFinalizedResult({
      matchId: 'match-4',
      payload: {
        authoritativeResultId: 'result-5',
        participants: ['account-a', 'account-b'],
        resultStatus: 'under_adjudication',
        winnerAccountId: 'account-a'
      }
    });
    assert.equal(heldNew.body.processingStatus, 'held_for_adjudication');

    const pendingRequest = createMatchRatingProcessingRequest({
      processingRequestId: 'request-pending',
      matchId: 'match-5',
      authoritativeResultId: 'result-6',
      participantCount: 2,
      matchStatusAtStart: 'finalized_valid',
      processingStatus: 'pending_persistence',
      triggeredAt: '2026-03-24T00:00:00.000Z'
    });
    repository.createProcessingRequest(pendingRequest);
    repository.saveParticipantAccounts('request-pending', ['account-a', 'account-b']);
    const pendingNoComputations = await orchestrator.processFinalizedResult({
      matchId: 'match-5',
      payload: {
        authoritativeResultId: 'result-6',
        participants: ['account-a', 'account-b'],
        resultStatus: 'finalized_valid',
        winnerAccountId: 'account-a'
      }
    });
    assert.equal(pendingNoComputations.status, 200);

    repository.applyRatingUpdate({
      accountId: 'account-a',
      matchId: 'match-dup',
      nextEloRating: 1501
    });
    const duplicateApplied = await orchestrator.processFinalizedResult({
      matchId: 'match-dup',
      payload: {
        authoritativeResultId: 'result-dup',
        participants: ['account-a', 'account-b'],
        resultStatus: 'finalized_valid',
        winnerAccountId: 'account-a'
      }
    });
    assert.equal(duplicateApplied.status, 200);

    const recovery = await orchestrator.processFinalizedResult({
      matchId: 'match-2',
      payload: {
        authoritativeResultId: 'result-3',
        participants: ['account-a', 'account-b'],
        resultStatus: 'finalized_valid',
        winnerAccountId: 'account-a'
      }
    });
    assert.equal(recovery.status, 200);

    const completedRequest = createMatchRatingProcessingRequest({
      processingRequestId: 'request-complete',
      matchId: 'match-3',
      authoritativeResultId: 'result-4',
      participantCount: 2,
      matchStatusAtStart: 'finalized_valid',
      processingStatus: 'completed',
      triggeredAt: '2026-03-24T00:00:00.000Z',
      completedAt: '2026-03-24T00:10:00.000Z'
    });
    repository.createProcessingRequest(completedRequest);

    const completedExisting = await orchestrator.processFinalizedResult({
      matchId: 'match-3',
      payload: {
        authoritativeResultId: 'result-4',
        participants: ['account-a', 'account-b'],
        resultStatus: 'finalized_valid',
        winnerAccountId: 'account-a'
      }
    });
    assert.equal(completedExisting.body.processingStatus, 'completed');

    const held = await orchestrator.processFinalizedResult({
      matchId: 'match-3',
      payload: {
        authoritativeResultId: 'result-4',
        participants: ['account-a', 'account-b'],
        resultStatus: 'invalidated',
        winnerAccountId: 'account-a'
      }
    });
    assert.equal(held.body.processingStatus, 'held_for_adjudication');

    repository.updateProcessingRequest('request-complete', (current) => ({
      ...current,
      processingStatus: 'pending_persistence'
    }));
    const recoveryRequest = await orchestrator.processFinalizedResult({
      matchId: 'match-3',
      payload: {
        authoritativeResultId: 'result-4',
        participants: ['account-a', 'account-b'],
        resultStatus: 'finalized_valid',
        winnerAccountId: 'account-a'
      }
    });
    assert.equal(recoveryRequest.status, 200);
  } finally {
    db.close();
  }
});

test('match rating request policy enforces role and session rules', async () => {
  const { context } = createTestApp();
  const account = await seedRegisteredAccount(context, {
    accountId: 'account-policy',
    suffix: 'policy'
  });
  const session = seedSession(context, {
    accountId: account.accountId,
    sessionId: 'session-policy'
  });
  const guest = seedGuestSession(context, {
    guestSessionId: 'guest-policy'
  });

  const policy = createMatchRatingRequestPolicy({
    authenticatedSessionModel: context.models.authenticatedSessionModel,
    guestSessionModel: context.models.guestSessionModel
  });

  const registered = policy.resolveRegisteredParticipant({
    headers: {
      'x-session-id': session.sessionId
    }
  });
  assert.equal(registered.accountId, account.accountId);

  const guestResult = policy.resolveParticipantSession({
    headers: {
      'x-guest-session-id': guest.guestSessionId,
      'x-player-role': 'guest_user'
    }
  });
  assert.equal(guestResult.playerType, 'guest_user');

  assert.throws(() => {
    policy.resolveRegisteredParticipant({
      headers: {
        'x-guest-session-id': guest.guestSessionId,
        'x-player-role': 'guest_user'
      }
    });
  }, /Guest sessions cannot access match rating outcomes/i);
  assert.throws(() => {
    policy.assertSystemCaller({
      headers: {
        'x-player-role': 'registered_user'
      }
    });
  }, /Only system callers/i);
  const systemCaller = policy.assertSystemCaller({
    headers: {
      'x-player-role': 'backend_service'
    }
  });
  assert.equal(systemCaller.playerType, 'backend_service');
  assert.throws(() => {
    policy.resolveParticipantSession({
      headers: {}
    });
  }, /valid session is required/i);
  assert.throws(() => {
    policy.resolveParticipantSession({
      headers: {
        'x-player-role': 'guest_user'
      }
    });
  }, /Guest session is invalid or expired/i);

  assert.throws(() => {
    policy.resolveParticipantSession({
      headers: {
        'x-guest-session-id': 'missing',
        'x-player-role': 'guest_user'
      }
    });
  }, /Guest session is invalid or expired/i);
  assert.throws(() => {
    policy.resolveRegisteredParticipant({
      headers: {
        'x-session-id': 'missing'
      }
    });
  }, /registered session is invalid/i);

  const admin = await seedRegisteredAccount(context, {
    accountId: 'account-policy-admin',
    role: 'admin',
    suffix: 'policy-admin'
  });
  const adminSession = seedSession(context, {
    accountId: admin.accountId,
    role: 'admin',
    sessionId: 'session-policy-admin'
  });
  assert.throws(() => {
    policy.resolveRegisteredParticipant({
      headers: {
        'x-session-id': adminSession.sessionId
      }
    });
  }, /Only registered participants/i);
});

test('match rating repository failure helpers cover map, array, and object branches', () => {
  const mapLike = new Map([['account-map-branch', 1]]);
  assert.equal(readFailureCount(mapLike, 'account-map-branch'), 1);
  assert.equal(readFailureCount(mapLike, 'missing-map-branch'), 0);
  decrementFailureCount(mapLike, 'missing-map-branch');

  const arrayEntry = { key: 'account-array-branch', value: 2 };
  const arrayLike = [arrayEntry];
  assert.equal(readFailureCount(arrayLike, 'account-array-branch'), 2);
  decrementFailureCount(arrayLike, 'account-array-branch');
  assert.equal(arrayEntry.value, 1);

  const arrayNullEntry = { key: 'account-array-null' };
  const arrayNull = [arrayNullEntry];
  decrementFailureCount(arrayNull, 'account-array-null');
  assert.equal(arrayNull[0].value, -1);

  const objectLike = { 'account-object-branch': 3 };
  assert.equal(readFailureCount(objectLike, 'account-object-branch'), 3);
  decrementFailureCount(objectLike, 'account-object-branch');
  assert.equal(objectLike['account-object-branch'], 2);

  assert.equal(readFailureCount(null, 'missing'), 0);
  decrementFailureCount(null, 'missing');
});

test('match rating repository list helpers cover empty branches and missing duplicates', () => {
  const { db, repository } = createRepoFixture();
  try {
    const request = createMatchRatingProcessingRequest({
      processingRequestId: 'request-branch-list',
      matchId: 'match-branch-list',
      authoritativeResultId: 'result-branch-list',
      participantCount: 2,
      matchStatusAtStart: 'finalized_valid',
      processingStatus: 'pending_retrieval',
      triggeredAt: '2026-03-24T00:00:00.000Z'
    });
    repository.createProcessingRequest(request);
    repository.createProcessingRequest({
      ...request,
      processingRequestId: 'request-branch-list-2'
    });

    assert.equal(
      repository.updateProcessingRequest('missing-branch-list', (current) => current),
      null
    );

    repository.saveParticipantAccounts('request-branch-list', ['account-a']);
    repository.listParticipantAccounts('missing-branch-list');
    repository.listParticipantRatingStates('missing-branch-list');
    repository.listPersistenceAttempts('missing-comp-branch-list');
    repository.listRatingDeltaComputations('missing-branch-list');
  } finally {
    db.close();
  }
});

test('match rating repository exercises branch fallbacks for coverage', () => {
  const { db, repository } = createRepoFixture();
  try {
    const mapLike = new Map([
      ['map-null', null],
      ['map-value', 2]
    ]);
    assert.equal(readFailureCount(mapLike, 'map-null'), 0);
    assert.equal(readFailureCount(mapLike, 'map-value'), 2);
    decrementFailureCount(mapLike, 'map-null');

    const arrayNull = [{ key: 'array-null', value: null }];
    decrementFailureCount(arrayNull, 'array-null');

    const request = createMatchRatingProcessingRequest({
      processingRequestId: 'request-branch-coverage',
      matchId: 'match-branch-coverage',
      authoritativeResultId: 'result-branch-coverage',
      participantCount: 2,
      matchStatusAtStart: 'finalized_valid',
      processingStatus: 'pending_retrieval',
      triggeredAt: '2026-03-24T00:00:00.000Z'
    });
    repository.createProcessingRequest(request);
    const duplicate = repository.createProcessingRequest({
      ...request,
      processingRequestId: 'request-branch-coverage-2'
    });
    assert.equal(duplicate.processingRequestId, request.processingRequestId);

    repository.updateProcessingRequest(request.processingRequestId, (current) => ({
      ...current,
      processingStatus: 'pending_persistence'
    }));
    assert.equal(
      repository.updateProcessingRequest('missing-branch-coverage', (current) => current),
      null
    );

    repository.saveParticipantAccounts('request-branch-coverage', ['account-a', '', null, 0]);
    assert.deepEqual(repository.listParticipantAccounts('request-branch-coverage'), [
      'account-a',
      'null',
      '0'
    ]);
    assert.deepEqual(repository.listParticipantAccounts('missing-branch-coverage'), []);

    const state = createParticipantRatingState({
      participantRatingStateId: 'state-branch-coverage-1',
      processingRequestId: 'request-branch-coverage',
      participantAccountId: 'account-a',
      participantRole: 'registered_user',
      ratingPolicyType: 'standard',
      currentEloRating: 1200,
      stateAvailability: 'available',
      evaluatedAt: '2026-03-24T00:00:00.000Z'
    });
    repository.saveParticipantRatingState(state);
    assert.equal(repository.listParticipantRatingStates('request-branch-coverage').length, 1);
    assert.deepEqual(repository.listParticipantRatingStates('missing-branch-coverage'), []);

    const computation = createRatingDeltaComputation({
      ratingDeltaComputationId: 'comp-branch-coverage-1',
      processingRequestId: 'request-branch-coverage',
      participantAccountId: 'account-a',
      preMatchEloRating: 1200,
      expectedOutcomeProfile: 'standard_expected',
      actualOutcome: 'win',
      appliedPolicyType: 'standard',
      ratingDelta: 10,
      postMatchEloRating: 1210,
      computationStatus: 'calculated',
      computedAt: '2026-03-24T00:00:00.000Z'
    });
    repository.saveRatingDeltaComputation(computation);
    repository.saveRatingDeltaComputation({
      ...computation,
      ratingDeltaComputationId: 'comp-branch-coverage-2',
      participantAccountId: 'account-b',
      ratingDelta: 5,
      postMatchEloRating: 1205
    });
    assert.equal(repository.listRatingDeltaComputations('request-branch-coverage').length, 2);
    assert.deepEqual(repository.listRatingDeltaComputations('missing-branch-coverage'), []);

    const attempt = createMatchRatingPersistenceAttempt({
      persistenceAttemptId: 'attempt-branch-coverage-1',
      ratingDeltaComputationId: 'comp-branch-coverage-1',
      attemptNumber: 1,
      attemptStatus: 'persisted',
      attemptedAt: '2026-03-24T00:00:00.000Z',
      resolvedAt: '2026-03-24T00:00:00.000Z'
    });
    repository.savePersistenceAttempt(attempt);
    assert.equal(repository.listPersistenceAttempts('comp-branch-coverage-1').length, 1);
    assert.deepEqual(repository.listPersistenceAttempts('missing-comp-branch-coverage'), []);
  } finally {
    db.close();
  }
});

test('match rating repository covers remaining branch outcomes', () => {
  const { db, repository } = createRepoFixture();
  try {
    const request = createMatchRatingProcessingRequest({
      processingRequestId: 'request-branch-final',
      matchId: 'match-branch-final',
      authoritativeResultId: 'result-branch-final',
      participantCount: 2,
      matchStatusAtStart: 'finalized_valid',
      processingStatus: 'pending_retrieval',
      triggeredAt: '2026-03-24T00:00:00.000Z'
    });
    repository.createProcessingRequest(request);
    repository.createProcessingRequest({
      ...request,
      processingRequestId: 'request-branch-final-2'
    });
    const updatedRequest = repository.updateProcessingRequest('request-branch-final', (current) => ({
      ...current,
      processingStatus: 'pending_persistence'
    }));
    assert.equal(updatedRequest.processingStatus, 'pending_persistence');

    repository.saveParticipantAccounts('request-branch-final', [
      'account-a',
      '',
      null,
      'account-b'
    ]);

    const state = createParticipantRatingState({
      participantRatingStateId: 'state-branch-final-1',
      processingRequestId: 'request-branch-final',
      participantAccountId: 'account-a',
      participantRole: 'registered_user',
      ratingPolicyType: 'standard',
      currentEloRating: 1200,
      stateAvailability: 'available',
      evaluatedAt: '2026-03-24T00:00:00.000Z'
    });
    repository.saveParticipantRatingState(state);
    repository.saveParticipantRatingState({
      ...state,
      participantRatingStateId: 'state-branch-final-2',
      participantAccountId: 'account-b'
    });
    repository.listParticipantRatingStates('request-branch-final');
    repository.listParticipantRatingStates('missing-branch-final');

    const computation = createRatingDeltaComputation({
      ratingDeltaComputationId: 'comp-branch-final-1',
      processingRequestId: 'request-branch-final',
      participantAccountId: 'account-a',
      preMatchEloRating: 1200,
      expectedOutcomeProfile: 'standard_expected',
      actualOutcome: 'win',
      appliedPolicyType: 'standard',
      ratingDelta: 10,
      postMatchEloRating: 1210,
      computationStatus: 'calculated',
      computedAt: '2026-03-24T00:00:00.000Z'
    });
    repository.saveRatingDeltaComputation(computation);
    repository.saveRatingDeltaComputation({
      ...computation,
      ratingDeltaComputationId: 'comp-branch-final-2',
      participantAccountId: 'account-b',
      ratingDelta: 5,
      postMatchEloRating: 1205
    });

    const attempt = createMatchRatingPersistenceAttempt({
      persistenceAttemptId: 'attempt-branch-final-1',
      ratingDeltaComputationId: 'comp-branch-final-1',
      attemptNumber: 1,
      attemptStatus: 'persisted',
      attemptedAt: '2026-03-24T00:00:00.000Z',
      resolvedAt: '2026-03-24T00:00:00.000Z'
    });
    repository.listPersistenceAttempts('missing-comp-branch-final');
    repository.savePersistenceAttempt(attempt);
    repository.listPersistenceAttempts('comp-branch-final-1');
  } finally {
    db.close();
  }

  const mapFixture = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: new Map()
    }
  });
  try {
    mapFixture.createProfile('account-map-miss', 1500);
    const updated = mapFixture.repository.applyRatingUpdate({
      accountId: 'account-map-miss',
      matchId: 'match-map-miss',
      nextEloRating: 1501
    });
    assert.equal(updated.eloRating, 1501);
  } finally {
    mapFixture.db.close();
  }

  const arrayMissingFixture = createRepoFixture({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: []
    }
  });
  try {
    arrayMissingFixture.createProfile('account-array-miss', 1500);
    const updated = arrayMissingFixture.repository.applyRatingUpdate({
      accountId: 'account-array-miss',
      matchId: 'match-array-miss',
      nextEloRating: 1502
    });
    assert.equal(updated.eloRating, 1502);
  } finally {
    arrayMissingFixture.db.close();
  }

  let arrayReads = 0;
  const arrayGetterControls = {};
  Object.defineProperty(arrayGetterControls, 'matchRatingPersistenceFailuresRemainingByAccountId', {
    configurable: true,
    get() {
      arrayReads += 1;
      return arrayReads === 1
        ? [{ key: 'account-array-null', value: 1 }]
        : [{ key: 'account-array-null', value: null }];
    }
  });
  const arrayNullFixture = createRepoFixture({
    testControls: arrayGetterControls
  });
  try {
    arrayNullFixture.createProfile('account-array-null', 1500);
    assert.throws(() => {
      arrayNullFixture.repository.applyRatingUpdate({
        accountId: 'account-array-null',
        matchId: 'match-array-null',
        nextEloRating: 1503
      });
    }, /Match rating persistence failed/i);
  } finally {
    arrayNullFixture.db.close();
  }
});
