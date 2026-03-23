/* Purpose: Coordinate chain mismatch detection, resync requests, and retryable error state handling. */

import type { ProfileSessionContext } from '../profileApiClient';
import {
  createInitialChainViewState,
  normalizeChainSnapshot,
  type ChainStateSnapshot,
  type ChainViewState
} from './chainViewState';
import { getChainSnapshot, type ChainSnapshotResult } from './chainApi';

/**
 * Return true when a realtime update indicates a chain-version mismatch.
 */
export function hasVersionMismatch({
  currentVersion,
  incomingVersion
}: {
  currentVersion: number;
  incomingVersion: number;
}): boolean {
  if (!Number.isInteger(currentVersion) || currentVersion < 0) {
    return false;
  }

  if (!Number.isInteger(incomingVersion) || incomingVersion < 0) {
    return true;
  }

  return incomingVersion <= currentVersion || incomingVersion > currentVersion + 1;
}

/**
 * Apply an incoming chain update to the view state.
 */
export function applyChainUpdate(
  state: ChainViewState,
  incomingSnapshot: Partial<ChainStateSnapshot>
): ChainViewState {
  const nextSnapshot = normalizeChainSnapshot(incomingSnapshot);

  if (!hasVersionMismatch({
    currentVersion: state.chain.version,
    incomingVersion: nextSnapshot.version
  })) {
    return {
      ...state,
      chain: nextSnapshot,
      errorMessage: null,
      resyncStatus: 'idle'
    };
  }

  return {
    ...state,
    errorMessage: 'Chain mismatch detected. Resyncing with the server...',
    resyncStatus: 'resyncing'
  };
}

/**
 * Execute one resync request and return the next chain view state.
 */
export async function requestChainResync({
  currentState,
  matchId,
  participantId,
  reason,
  sessionContext,
  snapshotLoader = getChainSnapshot
}: {
  currentState: ChainViewState;
  matchId: string;
  participantId: string;
  reason: 'mismatch' | 'out_of_order' | 'stale';
  sessionContext: ProfileSessionContext;
  snapshotLoader?: typeof getChainSnapshot;
}): Promise<ChainViewState> {
  const loadingState = {
    ...currentState,
    errorMessage: null,
    resyncStatus: 'resyncing' as const
  };

  let response: ChainSnapshotResult;
  try {
    response = await snapshotLoader({
      matchId,
      participantId,
      reason,
      requestContext: 'resync',
      sessionContext
    });
  } catch {
    return {
      ...loadingState,
      errorMessage: 'Unable to resync chain history right now.',
      resyncStatus: 'error'
    };
  }

  if (response.kind === 'success') {
    return {
      ...loadingState,
      chain: response.chain,
      resyncStatus: 'idle'
    };
  }

  return {
    ...loadingState,
    errorMessage: response.message,
    resyncStatus: 'error'
  };
}

/**
 * Build one default chain state for initial render or test setup.
 */
export function createChainViewStateForMatch(matchId: string): ChainViewState {
  return createInitialChainViewState({
    chain: {
      entries: [],
      lastUpdatedAt: new Date(0).toISOString(),
      matchId,
      version: 0
    }
  });
}
