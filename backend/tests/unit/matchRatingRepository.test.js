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

describe('matchRatingRepository helpers', () => {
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

  it('listParticipantAccounts handles empty and populated states', () => {
    assert.deepEqual(repository.listParticipantAccounts('none'), []);
    repository.saveParticipantAccounts('id', ['alpha', '', 'alpha', 'beta']);
    assert.deepEqual(repository.listParticipantAccounts('id'), ['alpha', 'beta']);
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

  it('accumulates rating computations per request', () => {
    const computationBase = { processingRequestId: 'proc-one', ratingDeltaComputationId: 'comp-1' };
    repository.saveRatingDeltaComputation(computationBase);
    repository.saveRatingDeltaComputation({ ...computationBase, ratingDeltaComputationId: 'comp-2' });
    assert.equal(repository.listRatingDeltaComputations('proc-one').length, 2);
  });
});
