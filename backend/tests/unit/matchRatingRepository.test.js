import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import {
  createMatchRatingRepository,
  decrementFailureCount,
  readFailureCount
} from '../../src/repositories/matchRating/matchRatingRepository.js';

const clock = { now: () => new Date('2025-01-01T00:00:00.000Z') };
const playerCompetitiveProfileModel = {
  findByAccountId: () => null,
  updateByAccountId: () => null
};

function createProfileModel(initialProfiles = {}) {
  const store = new Map(Object.entries(initialProfiles).map(([accountId, profile]) => [
    accountId,
    { ...profile }
  ]));

  return {
    findByAccountId: (accountId) => {
      const profile = store.get(accountId);
      return profile ? { ...profile } : null;
    },
    updateByAccountId: ({ accountId, ...updates }) => {
      const existing = store.get(accountId);
      if (!existing) {
        return null;
      }
      const next = { ...existing, ...updates };
      store.set(accountId, next);
      return { ...next };
    }
  };
}

describe('matchRatingRepository helpers', () => {
  it('returns zero when the map-like input is missing or unsupported', () => {
    assert.equal(readFailureCount(null, 'key'), 0);
    assert.equal(readFailureCount(12, 'key'), 0);
  });

  it('reads from Map entries and treats missing keys as zero', () => {
    const mapLike = new Map();
    assert.equal(readFailureCount(mapLike, 'missing'), 0);
    mapLike.set('leader', 5);
    assert.equal(readFailureCount(mapLike, 'leader'), 5);
  });

  it('reads from arrays and objects', () => {
    const arrayLike = [{ key: 'array-key', value: 3 }];
    assert.equal(readFailureCount(arrayLike, 'array-key'), 3);
    assert.equal(readFailureCount(arrayLike, 'unknown'), 0);

    const objectLike = { 'obj-key': 9 };
    assert.equal(readFailureCount(objectLike, 'obj-key'), 9);
    assert.equal(readFailureCount(objectLike, 'missing'), 0);
  });

  it('decrements map entries and map-reports missing keys', () => {
    const mapLike = new Map([['score', 4]]);
    decrementFailureCount(mapLike, 'score');
    assert.equal(mapLike.get('score'), 3);
    decrementFailureCount(mapLike, 'missing');
    assert.equal(mapLike.get('missing'), -1);
  });

  it('decrements array entries and normalizes undefined values', () => {
    const arrayLike = [{ key: 'home', value: 4 }];
    decrementFailureCount(arrayLike, 'home');
    assert.equal(arrayLike[0].value, 3);

    const arrayMissingValue = [{ key: 'away' }];
    decrementFailureCount(arrayMissingValue, 'away');
    assert.equal(arrayMissingValue[0].value, -1);

    const arrayNoEntry = [{ key: 'other', value: 2 }];
    decrementFailureCount(arrayNoEntry, 'missing');
    assert.equal(arrayNoEntry[0].value, 2);
  });

  it('decrements object entries and initializes missing keys', () => {
    const objectLike = { score: 4 };
    decrementFailureCount(objectLike, 'score');
    assert.equal(objectLike.score, 3);

    decrementFailureCount(objectLike, 'new-score');
    assert.equal(objectLike['new-score'], -1);
  });

  it('no-ops when decrementing a missing map-like structure', () => {
    assert.doesNotThrow(() => decrementFailureCount(undefined, 'score'));
    assert.doesNotThrow(() => decrementFailureCount(7, 'score'));
  });
});

describe('matchRatingRepository storage helpers', () => {
  let repository;

  beforeEach(() => {
    repository = createMatchRatingRepository({ clock, playerCompetitiveProfileModel });
  });

  it('returns the first processing request for duplicate matches', () => {
    const firstRecord = { processingRequestId: 'request-1', matchId: 'match-1' };
    const duplicateMatch = { processingRequestId: 'request-2', matchId: 'match-1' };

    const stored = repository.createProcessingRequest(firstRecord);
    assert.deepEqual(stored, firstRecord);
    const reused = repository.createProcessingRequest(duplicateMatch);
    assert.equal(reused.processingRequestId, 'request-1');
  });

  it('findProcessingRequestByMatchId returns null when missing and returns stored records', () => {
    assert.equal(repository.findProcessingRequestByMatchId('match-0'), null);
    const record = { processingRequestId: 'request-10', matchId: 'match-10' };
    repository.createProcessingRequest(record);
    assert.deepEqual(repository.findProcessingRequestByMatchId('match-10'), record);
  });

  it('getProcessingRequest returns null when missing and clones stored records', () => {
    assert.equal(repository.getProcessingRequest('request-11'), null);
    const record = { processingRequestId: 'request-11', matchId: 'match-11' };
    repository.createProcessingRequest(record);
    const stored = repository.getProcessingRequest('request-11');
    assert.deepEqual(stored, record);
  });

  it('returns the first processing request when the id is duplicated', () => {
    const record = { processingRequestId: 'request-3', matchId: 'match-2' };
    repository.createProcessingRequest(record);
    const duplicateId = { processingRequestId: 'request-3', matchId: 'match-3' };
    const reused = repository.createProcessingRequest(duplicateId);
    assert.equal(reused.processingRequestId, 'request-3');
  });

  it('updateProcessingRequest returns null when the request is missing', () => {
    assert.strictEqual(
      repository.updateProcessingRequest('missing', (item) => item),
      null
    );

    repository.createProcessingRequest({ processingRequestId: 'exists', matchId: 'match-4' });
    const updated = repository.updateProcessingRequest('exists', (item) => ({ ...item, updated: true }));
    assert.ok(updated);
    assert.equal(updated.updated, true);
  });

  it('lists processing requests and creates repository ids', () => {
    assert.deepEqual(repository.listProcessingRequests(), []);

    const first = { processingRequestId: 'request-12', matchId: 'match-12' };
    const second = { processingRequestId: 'request-13', matchId: 'match-13' };
    repository.createProcessingRequest(first);
    repository.createProcessingRequest(second);

    assert.deepEqual(repository.listProcessingRequests(), [first, second]);

    const createdId = repository.createId();
    assert.match(createdId, /^rating-/);
  });

  it('listParticipantAccounts handles empty and populated states', () => {
    assert.deepEqual(repository.listParticipantAccounts('none'), []);
    repository.saveParticipantAccounts('id', ['alpha', '', 'alpha', 'beta']);
    assert.deepEqual(repository.listParticipantAccounts('id'), ['alpha', 'beta']);
  });

  it('saveParticipantRatingState accumulates multiple states for a request', () => {
    const first = { processingRequestId: 'state', phase: 'ready' };
    const second = { processingRequestId: 'state', phase: 'done' };
    repository.saveParticipantRatingState(first);
    repository.saveParticipantRatingState(second);
    assert.equal(repository.listParticipantRatingStates('state').length, 2);
  });

  it('listParticipantRatingStates returns empty when no states exist and clones stored values', () => {
    assert.deepEqual(repository.listParticipantRatingStates('empty'), []);
    const state = { processingRequestId: 'state', phase: 'ready' };
    repository.saveParticipantRatingState(state);
    assert.deepEqual(repository.listParticipantRatingStates('state'), [state]);
  });

  it('listPersistenceAttempts returns the saved attempts', () => {
    assert.deepEqual(repository.listPersistenceAttempts('computation'), []);
    repository.savePersistenceAttempt({ ratingDeltaComputationId: 'computation', attemptId: 'attempt-1' });
    assert.equal(repository.listPersistenceAttempts('computation').length, 1);
  });

  it('listRatingDeltaComputations returns empty when no computations exist', () => {
    assert.deepEqual(repository.listRatingDeltaComputations('missing'), []);
  });

  it('accumulates persistence attempts per computation', () => {
    repository.savePersistenceAttempt({ ratingDeltaComputationId: 'comp-2', attemptId: 'attempt-1' });
    repository.savePersistenceAttempt({ ratingDeltaComputationId: 'comp-2', attemptId: 'attempt-2' });
    assert.equal(repository.listPersistenceAttempts('comp-2').length, 2);
  });

  it('accumulates rating computations per request', () => {
    const computationBase = { processingRequestId: 'proc-one', ratingDeltaComputationId: 'comp-1' };
    repository.saveRatingDeltaComputation(computationBase);
    repository.saveRatingDeltaComputation({ ...computationBase, ratingDeltaComputationId: 'comp-2' });
    assert.equal(repository.listRatingDeltaComputations('proc-one').length, 2);
  });

  it('manages reconciliation items and pending lists', () => {
    const baseItem = {
      reconciliationItemId: 'recon-1',
      processingRequestId: 'request-20',
      participantAccountId: 'account-1',
      reconciliationStatus: 'pending_retry'
    };
    const otherItem = {
      reconciliationItemId: 'recon-2',
      processingRequestId: 'request-20',
      participantAccountId: 'account-2',
      reconciliationStatus: 'pending_retry'
    };

    assert.deepEqual(repository.listReconciliationItems('missing'), []);
    assert.equal(repository.findReconciliationItem('request-20', 'missing'), null);
    assert.equal(repository.updateReconciliationItem('missing', (item) => item), null);
    assert.deepEqual(repository.listPendingReconciliationItems('missing'), []);

    repository.saveReconciliationItem(baseItem);
    repository.saveReconciliationItem(otherItem);
    assert.deepEqual(repository.listReconciliationItems('request-20'), [baseItem, otherItem]);
    assert.deepEqual(repository.findReconciliationItem('request-20', 'account-1'), baseItem);
    assert.equal(repository.listPendingReconciliationItems('request-20').length, 2);

    const updated = repository.updateReconciliationItem('recon-1', (current) => ({
      ...current,
      reconciliationStatus: 'resolved'
    }));
    assert.equal(updated.reconciliationStatus, 'resolved');
    assert.equal(repository.listPendingReconciliationItems('request-20').length, 1);
    assert.deepEqual(repository.findReconciliationItem('request-20', 'account-2'), otherItem);

    repository.updateReconciliationItem('recon-2', (current) => ({
      ...current,
      reconciliationStatus: 'resolved'
    }));
    assert.equal(repository.listPendingReconciliationItems('request-20').length, 0);

    const moved = repository.updateReconciliationItem('recon-1', (current) => ({
      ...current,
      processingRequestId: 'request-21'
    }));
    assert.equal(moved.processingRequestId, 'request-21');
    assert.deepEqual(repository.listReconciliationItems('request-21'), []);
  });

  it('tracks post-match rating outcomes and applied updates', () => {
    const model = createProfileModel({
      'account-1': {
        accountId: 'account-1',
        eloRating: 1000,
        initializedAt: '2024-01-01T00:00:00.000Z',
        matchHistoryEnabled: true
      }
    });
    const ratingRepository = createMatchRatingRepository({ clock, playerCompetitiveProfileModel: model });

    assert.equal(ratingRepository.getPostMatchRatingOutcome('match-1', 'account-1'), null);

    const outcome = {
      postMatchRatingOutcomeId: 'outcome-1',
      matchId: 'match-1',
      requestingAccountId: 'account-1'
    };
    ratingRepository.savePostMatchRatingOutcome(outcome);
    assert.deepEqual(ratingRepository.getPostMatchRatingOutcome('match-1', 'account-1'), outcome);
    assert.equal(ratingRepository.listPostMatchRatingOutcomes('match-1').length, 1);

    const updated = ratingRepository.applyRatingUpdate({
      accountId: 'account-1',
      matchId: 'match-1',
      nextEloRating: 1100
    });
    assert.equal(updated.eloRating, 1100);
    assert.equal(ratingRepository.hasAppliedRating('match-1', 'account-1'), true);

    const reversed = ratingRepository.reverseRatingUpdate({
      accountId: 'account-1',
      matchId: 'match-1',
      previousEloRating: 1000
    });
    assert.equal(reversed.eloRating, 1000);
    assert.equal(ratingRepository.hasAppliedRating('match-1', 'account-1'), false);
  });

  it('handles rating read/update failure paths', () => {
    const model = createProfileModel({
      'account-2': {
        accountId: 'account-2',
        eloRating: 950,
        initializedAt: '2024-01-02T00:00:00.000Z',
        matchHistoryEnabled: false
      }
    });
    const ratingRepository = createMatchRatingRepository({
      clock,
      playerCompetitiveProfileModel: model,
      testControls: {
        matchRatingPersistenceFailuresRemainingByAccountId: new Map([['account-2', 1]])
      }
    });

    assert.throws(
      () => ratingRepository.applyRatingUpdate({ accountId: 'account-2', matchId: 'match-2', nextEloRating: 975 }),
      (error) => error?.code === 'MATCH_RATING_STORAGE_UNAVAILABLE'
    );

    const updated = ratingRepository.applyRatingUpdate({
      accountId: 'account-2',
      matchId: 'match-2',
      nextEloRating: 975
    });
    assert.equal(updated.eloRating, 975);

    assert.equal(ratingRepository.readCurrentRating('missing'), null);
    assert.deepEqual(ratingRepository.readCurrentRating('account-2'), {
      accountId: 'account-2',
      eloRating: 975,
      initializedAt: '2024-01-02T00:00:00.000Z'
    });

    const missingProfileRepo = createMatchRatingRepository({ clock, playerCompetitiveProfileModel });
    assert.throws(
      () => missingProfileRepo.applyRatingUpdate({ accountId: 'account-3', matchId: 'match-3', nextEloRating: 1000 }),
      (error) => error?.code === 'MATCH_RATING_STORAGE_UNAVAILABLE'
    );
    assert.throws(
      () => missingProfileRepo.reverseRatingUpdate({
        accountId: 'account-3',
        matchId: 'match-3',
        previousEloRating: 900
      }),
      (error) => error?.code === 'MATCH_RATING_STORAGE_UNAVAILABLE'
    );
  });
});
