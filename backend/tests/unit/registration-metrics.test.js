/* Purpose: Verify minute-bucket observability counters aggregate registration events predictably. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRegistrationMetrics } from '../../src/observability/registration-metrics.js';

test('registration metrics group counts by minute and category', () => {
  const metrics = createRegistrationMetrics();
  const minute = new Date('2026-03-13T12:00:10.000Z');
  const nextMinute = new Date('2026-03-13T12:01:00.000Z');

  metrics.recordValidationFailure('missing_required_field', minute);
  metrics.recordValidationFailure('missing_required_field', new Date('2026-03-13T12:00:20.000Z'));
  metrics.recordThrottleActivation(minute);
  metrics.recordCreationFailure(nextMinute);

  assert.deepEqual(metrics.getBucket(minute), {
    'throttle_activation:all': 1,
    'validation_failure:missing_required_field': 2
  });
  assert.deepEqual(metrics.getBucket(nextMinute), {
    'creation_failed:all': 1
  });
});
