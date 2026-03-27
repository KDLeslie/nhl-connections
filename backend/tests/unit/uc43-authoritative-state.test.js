/* Purpose: Cover UC-43 authoritative-state helpers, policies, middleware, and service branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createAuthoritativeAuthz } from '../../src/api/middleware/authoritativeAuthz.js';
import { createAuthoritativeStateGuard } from '../../src/api/middleware/authoritativeStateGuard.js';
import { createActionFingerprint } from '../../src/validation/authoritative-state/actionFingerprint.js';
import { createApplyAcceptedAction } from '../../src/services/authoritative-state/applyAcceptedAction.js';
import { createBuildResyncSnapshot } from '../../src/services/authoritative-state/buildResyncSnapshot.js';
import { createClassifyRejection } from '../../src/services/authoritative-state/classifyRejection.js';
import { createConcurrentOrderingPolicy } from '../../src/services/authoritative-state/concurrentOrderingPolicy.js';
import { createDisconnectTimeoutPolicy } from '../../src/services/authoritative-state/disconnectTimeoutPolicy.js';
import { createNextActionGuidanceResolver } from '../../src/services/authoritative-state/nextActionGuidanceResolver.js';
import { createProcessSubmissionQueue } from '../../src/services/authoritative-state/processSubmissionQueue.js';
import { createReplayDetectionService } from '../../src/services/authoritative-state/replayDetectionService.js';
import { sanitizeAuditLogFields } from '../../src/services/authoritative-state/sanitizeAuditLogFields.js';
import { createSuspiciousAuditService } from '../../src/services/authoritative-state/suspiciousAuditService.js';
import { createValidationOutcomeSchema } from '../../src/services/authoritative-state/validationOutcomeSchema.js';
import { createValidateAction } from '../../src/validation/authoritative-state/validateAction.js';
import { createValidateCanonicalRelationship } from '../../src/validation/authoritative-state/validateCanonicalRelationship.js';
import { createMatchStateOrderingService } from '../../src/services/realtime/matchStateOrderingService.js';
import { createFakeClock } from '../helpers/test-app.js';

test('UC-43 helper utilities provide deterministic fingerprints, ordering, and outcome mapping', () => {
  const left = createActionFingerprint({
    matchId: 'match-1',
    participantId: 'participant-1',
    payload: {
      a: 1,
      nested: {
        b: 2
      }
    },
    sessionId: 'session-1'
  });
  const right = createActionFingerprint({
    matchId: 'match-1',
    participantId: 'participant-1',
    payload: {
      nested: {
        b: 2
      },
      a: 1
    },
    sessionId: 'session-1'
  });
  assert.equal(left, right);
  assert.equal(
    createActionFingerprint({
      matchId: 'match-1',
      participantId: 'participant-1',
      payload: {
        sequence: [
          {
            z: 2,
            a: 1
          },
          null,
          ['step', 3]
        ]
      },
      sessionId: 'session-1'
    }),
    createActionFingerprint({
      matchId: 'match-1',
      participantId: 'participant-1',
      payload: {
        sequence: [
          {
            a: 1,
            z: 2
          },
          null,
          ['step', 3]
        ]
      },
      sessionId: 'session-1'
    })
  );

  const ordered = createProcessSubmissionQueue().next([
    {
      ingressSequence: 2,
      serverReceivedAt: '2026-03-27T12:00:00.000Z'
    },
    {
      ingressSequence: 1,
      serverReceivedAt: '2026-03-27T12:00:00.000Z'
    },
    {
      ingressSequence: 3,
      serverReceivedAt: '2026-03-27T11:59:59.000Z'
    }
  ]);
  assert.deepEqual(ordered.map((entry) => entry.ingressSequence), [3, 1, 2]);
  assert.equal(
    createConcurrentOrderingPolicy().compare(
      ordered[1],
      ordered[2]
    ) < 0,
    true
  );

  const outcomeSchema = createValidationOutcomeSchema();
  assert.deepEqual(outcomeSchema.accepted({
    actionId: 'action-1',
    stateVersion: 2
  }), {
    actionId: 'action-1',
    authoritativeStateBroadcasted: true,
    stateVersion: 2,
    validationStatus: 'accepted'
  });
  assert.equal(
    createNextActionGuidanceResolver().resolve('participant_spoof_detected'),
    'blocked_for_security_review'
  );
  assert.equal(
    createNextActionGuidanceResolver().resolve('unknown_reason_code'),
    'refresh_state'
  );
  assert.equal(
    createClassifyRejection().fromValidation({
      reasonCode: 'turn_not_owned_by_participant',
      validationStatus: 'rejected_out_of_turn'
    }).validationStatus,
    'rejected_out_of_turn'
  );
});

test('UC-43 validators, audit helpers, and policies cover suspicious, invalid, and replay branches', () => {
  const fakeClock = createFakeClock('2026-03-27T12:00:00.000Z');
  assert.equal(
    createValidateCanonicalRelationship().validate({
      action: {},
      match: {
        state: {}
      }
    }),
    true
  );

  let queryCalls = 0;
  const canonicalValidator = createValidateCanonicalRelationship({
    playerRelationshipQueryService: {
      queryRelationship() {
        queryCalls += 1;
        return {
          relationshipFound: false
        };
      }
    }
  });
  const validator = createValidateAction({
    canonicalRelationshipValidator: canonicalValidator
  });
  const match = {
    state: {
      turnOwnerParticipantId: 'participant-host'
    }
  };

  assert.equal(
    validator.validate({
      action: {
        actorParticipantId: 'spoofed'
      },
      match,
      participantId: 'participant-host'
    }).validationStatus,
    'rejected_suspicious'
  );
  assert.equal(
    validator.validate({
      action: {
        payload: 'invalid'
      },
      match,
      participantId: 'participant-host'
    }).validationStatus,
    'rejected_invalid'
  );
  assert.equal(
    validator.validate({
      action: {
        payload: {
          forceSuspicious: true
        }
      },
      match,
      participantId: 'participant-host'
    }).reasonCode,
    'suspicious_payload_detected'
  );
  assert.equal(
    validator.validate({
      action: {},
      match,
      participantId: 'participant-guest'
    }).validationStatus,
    'rejected_out_of_turn'
  );
  assert.equal(
    validator.validate({
      action: {
        gameplayRuleValid: false
      },
      match,
      participantId: 'participant-host'
    }).reasonCode,
    'gameplay_rule_invalid'
  );
  assert.equal(
    validator.validate({
      action: {
        canonicalRelationshipValid: false
      },
      match,
      participantId: 'participant-host'
    }).reasonCode,
    'canonical_relationship_invalid'
  );
  assert.equal(queryCalls, 0);
  assert.equal(
    canonicalValidator.validate({
      action: {
        payload: {
          toPlayerId: 'player-2'
        }
      },
      match: {
        state: {}
      }
    }),
    true
  );
  assert.equal(queryCalls, 0);
  assert.equal(
    canonicalValidator.validate({
      action: {
        payload: {
          fromPlayerId: 'player-1',
          toPlayerId: 'player-2'
        }
      },
      match: {
        state: {}
      }
    }),
    false
  );
  assert.equal(queryCalls, 1);

  const replayDetectionService = createReplayDetectionService({
    clock: {
      now: () => fakeClock.now()
    }
  });
  replayDetectionService.rememberAccepted('fp-1');
  assert.equal(replayDetectionService.wasReplay('fp-1'), true);
  fakeClock.advanceByMilliseconds(101);
  assert.equal(replayDetectionService.wasReplay('fp-1'), false);

  const sanitized = sanitizeAuditLogFields({
    attempts: [
      {
        authToken: 'abc'
      },
      'keep-me'
    ],
    nested: {
      secretToken: 'hidden'
    },
    password: 'pw',
    safe: 'value'
  });
  assert.equal(sanitized.password, '[REDACTED]');
  assert.equal(sanitized.nested.secretToken, '[REDACTED]');
  assert.equal(sanitized.attempts[0].authToken, '[REDACTED]');
  assert.equal(sanitized.attempts[1], 'keep-me');
  assert.equal(sanitized.safe, 'value');

  const auditService = createSuspiciousAuditService({
    clock: {
      now: () => fakeClock.now()
    }
  });
  assert.deepEqual(auditService.summarize('empty-match'), {
    highSeverityCountThreshold: 5,
    highSeverityEvents: 0,
    highSeverityWindowMinutes: 10,
    lastRecordedAt: null,
    matchId: 'empty-match',
    suspiciousRejectionCount: 0
  });
  for (let index = 0; index < 5; index += 1) {
    const record = auditService.record({
      actionId: `action-${index}`,
      actionPayload: {
        password: 'pw'
      },
      matchId: 'match-1',
      participantId: 'participant-host',
      reasonCode: 'suspicious_payload_detected',
      sessionId: 'session-1'
    });
    if (index === 4) {
      assert.equal(record.severity, 'high');
      assert.equal(record.payload.password, '[REDACTED]');
    }
    fakeClock.advanceByMilliseconds(1000);
  }
  assert.equal(auditService.summarize('match-1').highSeverityEvents, 1);
  assert.equal(auditService.list('match-1', {
    participantId: 'participant-host'
  }).length, 5);
  assert.equal(auditService.list('match-1', {
    participantId: 'participant-other'
  }).length, 0);
  assert.equal(auditService.list('match-1', {
    sessionId: 'missing-session'
  }).length, 0);
  assert.equal(auditService.list('match-1', {
    from: '2026-03-27T12:00:02.500Z'
  }).length, 2);
  assert.equal(auditService.list('match-1', {
    to: '2026-03-27T12:00:00.500Z'
  }).length, 1);

  const timeoutPolicy = createDisconnectTimeoutPolicy({
    clock: {
      now: () => fakeClock.now()
    }
  });
  assert.equal(timeoutPolicy.resolve({
    matchId: 'match-1',
    participantId: 'participant-host'
  }).outcome, 'awaiting_reconnect');
  const timeoutForfeit = timeoutPolicy.resolve({
    matchId: 'match-1',
    participantId: 'participant-host',
    withinTimeoutWindow: false
  });
  assert.equal(timeoutForfeit.outcome, 'player_timeout_forfeit');
  assert.equal(timeoutForfeit.stateProgressed, true);
});

test('UC-43 middleware, accepted action apply, and resync snapshot cover remaining branches', () => {
  const fakeClock = createFakeClock('2026-03-27T12:00:00.000Z');
  const orderingService = createMatchStateOrderingService({
    clock: {
      now: () => fakeClock.now()
    }
  });
  const orderedState = createApplyAcceptedAction({
    orderingService
  }).apply({
    action: {
      nextTurnOwnerParticipantId: 'participant-guest',
      payload: {
        toPlayerId: 'player-2'
      },
      scores: {
        host: 1
      },
      summary: 'host acted',
      timerRemainingMs: 25000
    },
    actionId: 'action-1',
    currentState: {
      lastCanonicalPlayerId: 'player-1',
      matchId: 'match-1',
      phase: 'active_play',
      scores: {},
      stateVersion: 0,
      timerRemainingMs: 30000,
      turnOwnerParticipantId: 'participant-host',
      updatedAt: fakeClock.now().toISOString()
    }
  });
  assert.equal(orderedState.state.stateVersion, 1);
  assert.equal(orderedState.state.lastCanonicalPlayerId, 'player-2');

  assert.deepEqual(createBuildResyncSnapshot().build({
    matchId: 'match-1',
    state: {
      stateVersion: 2,
      timerRemainingMs: 20000
    }
  }), {
    authoritativeStateSnapshot: {
      stateVersion: 2,
      timerRemainingMs: 20000
    },
    clientSyncState: 'in_sync',
    matchId: 'match-1',
    resyncRequired: true,
    stateVersion: 2
  });

  let nextCalled = false;
  createAuthoritativeStateGuard()({
    body: 'invalid'
  }, {}, (error) => {
    assert.equal(error.errorCode, 'invalid_connection_submission');
  });
  createAuthoritativeStateGuard()({
    body: {}
  }, {}, (error) => {
    assert.equal(error, undefined);
    nextCalled = true;
  });
  assert.equal(nextCalled, true);

  const authz = createAuthoritativeAuthz();
  authz.requireActionRole()({
    matchActor: {
      role: 'guest_user'
    }
  }, {}, (error) => {
    assert.equal(error, undefined);
  });
  authz.requireAdminAuditRole()({
    matchActor: {
      role: 'registered_user'
    }
  }, {}, (error) => {
    assert.equal(error.errorCode, 'authoritative_audit_forbidden');
  });
});
