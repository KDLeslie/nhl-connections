/* Purpose: Verify turnCopy exposes stable user-facing messages for key UC-06 rejection/status codes. */
import { describe, expect, it } from 'vitest';
import { TURN_REASON_COPY, TURN_STATUS_COPY } from './turnCopy';

describe('turnCopy', () => {
  it('contains reason and status copy entries for core turn outcomes', () => {
    expect(TURN_REASON_COPY.invalid_submitted_player_text).toMatch(/1-60 characters/i);
    expect(TURN_REASON_COPY.no_qualifying_teammate_overlap).toMatch(/verified teammate link/i);
    expect(TURN_STATUS_COPY.accepted).toMatch(/accepted/i);
    expect(TURN_STATUS_COPY.validation_unavailable).toMatch(/temporarily unavailable/i);
  });
});
