/* Purpose: Verify chain resync mismatch logic and request handling for success and error outcomes. */
import { describe, expect, it, vi } from 'vitest';
import {
  applyChainUpdate,
  createChainViewStateForMatch,
  hasVersionMismatch,
  requestChainResync
} from './chainResync';

describe('chainResync', () => {
  it('evaluates mismatch states and applies valid updates', () => {
    expect(hasVersionMismatch({ currentVersion: -1, incomingVersion: 1 })).toBe(false);
    expect(hasVersionMismatch({ currentVersion: 2, incomingVersion: -1 })).toBe(true);
    expect(hasVersionMismatch({ currentVersion: 2, incomingVersion: 2 })).toBe(true);
    expect(hasVersionMismatch({ currentVersion: 2, incomingVersion: 3 })).toBe(false);
    expect(hasVersionMismatch({ currentVersion: 2, incomingVersion: 5 })).toBe(true);

    const initial = createChainViewStateForMatch('match-1');
    const updated = applyChainUpdate(initial, {
      entries: [],
      lastUpdatedAt: '2026-03-20T18:00:00.000Z',
      matchId: 'match-1',
      version: 1
    });
    const mismatched = applyChainUpdate(updated, {
      entries: [],
      lastUpdatedAt: '2026-03-20T18:00:01.000Z',
      matchId: 'match-1',
      version: 3
    });

    expect(updated.resyncStatus).toBe('idle');
    expect(mismatched.resyncStatus).toBe('resyncing');
    expect(mismatched.errorMessage).toMatch(/mismatch detected/i);
  });

  it('maps request results into idle or error view state and handles thrown loader errors', async () => {
    const state = createChainViewStateForMatch('match-2');
    const sessionContext = {
      playerType: 'registered_user' as const,
      sessionId: 'session-2'
    };

    const successLoader = vi.fn().mockResolvedValue({
      chain: {
        entries: [],
        lastUpdatedAt: '2026-03-20T18:00:00.000Z',
        matchId: 'match-2',
        version: 4
      },
      kind: 'success' as const
    });
    const forbiddenLoader = vi.fn().mockResolvedValue({
      errorCode: 'match_submission_forbidden' as const,
      kind: 'forbidden' as const,
      message: 'Forbidden participant.'
    });
    const throwingLoader = vi.fn().mockRejectedValue(new Error('network failed'));

    const successState = await requestChainResync({
      currentState: state,
      matchId: 'match-2',
      participantId: 'participant-2',
      reason: 'stale',
      sessionContext,
      snapshotLoader: successLoader
    });
    const forbiddenState = await requestChainResync({
      currentState: state,
      matchId: 'match-2',
      participantId: 'participant-2',
      reason: 'mismatch',
      sessionContext,
      snapshotLoader: forbiddenLoader
    });
    const failedState = await requestChainResync({
      currentState: state,
      matchId: 'match-2',
      participantId: 'participant-2',
      reason: 'out_of_order',
      sessionContext,
      snapshotLoader: throwingLoader
    });

    expect(successState.resyncStatus).toBe('idle');
    expect(successState.chain.version).toBe(4);
    expect(forbiddenState.resyncStatus).toBe('error');
    expect(forbiddenState.errorMessage).toBe('Forbidden participant.');
    expect(failedState.resyncStatus).toBe('error');
    expect(failedState.errorMessage).toMatch(/unable to resync/i);

    expect(successLoader).toHaveBeenCalledWith(expect.objectContaining({
      requestContext: 'resync',
      reason: 'stale'
    }));
  });
});
