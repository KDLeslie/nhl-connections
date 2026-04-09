/* Purpose: Close server demo-player selection branch coverage gaps (lines 480-486, 492-496). */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createDemoPlayerSelectionPolicy } from '../helpers/demo-selection.js';

test('demo player selection policy maps eligible usernames to account ids (lines 480-486)', () => {
  const policy = createDemoPlayerSelectionPolicy({
    demoPlayerSelectionEnv: {
      eligibleAccountIds: ['account-static-id'],
      eligibleUsernames: [' Demo-User ', 'admin', 'missing-account'],
      enabled: true,
      multiplayerStartPlayerId: '8478402',
      practiceEndPlayerId: '8471214',
      practiceStartPlayerId: '8478402'
    },
    playerAccountModel: {
      listAll() {
        return [
          { accountId: 'account-demo', username: 'demo-user' },
          { accountId: 'account-admin', username: 'admin' },
          { accountId: 'account-other', username: 'other-user' },
          { accountId: 'account-empty', username: '   ' },
          { accountId: 'account-null', username: null }
        ];
      }
    }
  });

  // Verify usernames were mapped to account IDs (line 480-486 loops and adds)
  assert.equal(policy.isEligibleAccountId('account-demo'), true, 'demo-user should be mapped');
  assert.equal(policy.isEligibleAccountId('account-admin'), true, 'admin should be mapped');
  assert.equal(policy.isEligibleAccountId('account-static-id'), true, 'static ID should remain');
  assert.equal(policy.isEligibleAccountId('account-other'), false, 'other-user should not match');
});

test('demo player selection policy rejects invalid account id inputs (lines 492-496)', () => {
  const policy = createDemoPlayerSelectionPolicy({
    demoPlayerSelectionEnv: {
      eligibleAccountIds: ['valid-account-id'],
      eligibleUsernames: [],
      enabled: true,
      multiplayerStartPlayerId: '8478402',
      practiceEndPlayerId: '8471214',
      practiceStartPlayerId: '8478402'
    },
    playerAccountModel: {
      listAll() {
        return [];
      }
    }
  });

  // Test line 492-496: guard branches
  assert.equal(policy.isEligibleAccountId('valid-account-id'), true, 'valid string ID should pass');
  assert.equal(policy.isEligibleAccountId(null), false, 'null should be rejected');
  assert.equal(policy.isEligibleAccountId(undefined), false, 'undefined should be rejected');
  assert.equal(policy.isEligibleAccountId(''), false, 'empty string should be rejected');
  assert.equal(policy.isEligibleAccountId('   '), false, 'whitespace should be rejected');
  assert.equal(policy.isEligibleAccountId(123), false, 'non-string should be rejected');
  assert.equal(policy.isEligibleAccountId(' valid-account-id '), true, 'trimmed string should pass');
});
