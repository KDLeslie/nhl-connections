/* Purpose: Verify locally derived countdown values tick down from authoritative turn-state timestamps without going negative. */
import { describe, expect, it } from 'vitest';
import { deriveDisplayedRemainingMs } from './turnCountdown';

describe('turnCountdown', () => {
  it('subtracts elapsed time from the authoritative remaining time', () => {
    expect(
      deriveDisplayedRemainingMs({
        authoritativeRemainingMs: 20_000,
        now: Date.parse('2026-03-25T18:00:05.000Z'),
        snapshotReceivedAtMs: Date.parse('2026-03-25T18:00:00.000Z')
      })
    ).toBe(15_000);
  });

  it('never goes negative when elapsed time exceeds the authoritative remaining time', () => {
    expect(
      deriveDisplayedRemainingMs({
        authoritativeRemainingMs: 1_000,
        now: Date.parse('2026-03-25T18:00:05.000Z'),
        snapshotReceivedAtMs: Date.parse('2026-03-25T18:00:00.000Z')
      })
    ).toBe(0);
  });
});
