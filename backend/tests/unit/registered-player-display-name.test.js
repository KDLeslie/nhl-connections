/* Purpose: Cover resolveRegisteredPlayerDisplayName default and recovery branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveRegisteredPlayerDisplayName } from '../../src/services/registeredPlayerDisplayName.js';

test('registered player display name resolves username and defaults to account id', () => {
  assert.equal(
    resolveRegisteredPlayerDisplayName({
      accountId: 'account-1',
      playerAccountModel: {
        findById() {
          return {
            username: '  Player One  '
          };
        }
      }
    }),
    'Player One'
  );

  assert.equal(
    resolveRegisteredPlayerDisplayName({
      accountId: 'account-default-model'
    }),
    'account-default-model'
  );
});

test('registered player display name falls back when account lookups throw', () => {
  assert.equal(
    resolveRegisteredPlayerDisplayName({
      accountId: 'account-2',
      fallback: 'Registered player',
      playerAccountModel: {
        findById() {
          throw new Error('lookup unavailable');
        }
      }
    }),
    'Registered player'
  );
});

test('registered player display name returns Unknown player when account id and fallback are blank', () => {
  assert.equal(
    resolveRegisteredPlayerDisplayName({
      accountId: '   ',
      fallback: '   '
    }),
    'Unknown player'
  );
});
