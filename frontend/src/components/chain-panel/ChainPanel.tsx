/* Purpose: Coordinate chain snapshot loading, realtime updates, resync retry UX, and spectator read-only messaging. */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getChainSnapshot,
  type ChainSnapshotResult
} from '../../services/chain/chainApi';
import {
  applyChainUpdate,
  createChainViewStateForMatch,
  requestChainResync
} from '../../services/chain/chainResync';
import {
  createChainRealtimeClient,
  type ChainRealtimeEvent
} from '../../services/chain/chainRealtime';
import type { ProfileSessionContext } from '../../services/profileApiClient';
import {
  CHAIN_COLLAPSE_THRESHOLD,
  type ChainViewState
} from '../../services/chain/chainViewState';
import { ChainEntryList } from './ChainEntryList';

const CHAIN_STALE_REFRESH_INTERVAL_MS = 1500;

function areSnapshotsEquivalent(
  left: ChainViewState['chain'],
  right: ChainViewState['chain']
) {
  if (
    left.matchId !== right.matchId ||
    left.version !== right.version ||
    left.lastUpdatedAt !== right.lastUpdatedAt ||
    left.entries.length !== right.entries.length
  ) {
    return false;
  }

  for (let index = 0; index < left.entries.length; index += 1) {
    if (left.entries[index].entryId !== right.entries[index].entryId) {
      return false;
    }
  }

  return true;
}

export interface ChainPanelProps {
  collapseThreshold?: number;
  initialState?: ChainViewState;
  matchId: string;
  participantId: string;
  participantRole?: 'active' | 'spectator';
  refreshToken?: number | string;
  realtimeClient?: ReturnType<typeof createChainRealtimeClient>;
  sessionContext: ProfileSessionContext;
  showHeading?: boolean;
  snapshotLoader?: typeof getChainSnapshot;
}

/**
 * Render the chain panel with realtime updates and mismatch resynchronization.
 */
export function ChainPanel({
  collapseThreshold = CHAIN_COLLAPSE_THRESHOLD,
  initialState,
  matchId,
  participantId,
  participantRole = 'active',
  refreshToken = 'initial',
  realtimeClient,
  sessionContext,
  showHeading = true,
  snapshotLoader = getChainSnapshot
}: ChainPanelProps) {
  const [viewState, setViewState] = useState(() => initialState ?? createChainViewStateForMatch(matchId));
  const [isLoading, setIsLoading] = useState(true);
  const activeRealtimeClient = useMemo(
    () => realtimeClient ?? createChainRealtimeClient(),
    [realtimeClient]
  );
  const viewStateRef = useRef(viewState);

  useEffect(() => {
    viewStateRef.current = viewState;
  }, [viewState]);

  const runResync = useCallback(async (reason: 'mismatch' | 'out_of_order' | 'stale') => {
    const nextState = await requestChainResync({
      currentState: viewStateRef.current,
      matchId,
      participantId,
      reason,
      sessionContext,
      snapshotLoader
    });

    setViewState(nextState);
  }, [matchId, participantId, sessionContext, snapshotLoader]);

  useEffect(() => {
    let isCancelled = false;
    setIsLoading(true);

    async function loadInitialSnapshot() {
      let response: ChainSnapshotResult;
      try {
        response = await snapshotLoader({
          matchId,
          participantId,
          reason: 'mismatch',
          requestContext: 'snapshot',
          sessionContext
        });
      } catch {
        if (isCancelled) {
          return;
        }

        setViewState((current) => ({
          ...current,
          errorMessage: 'Unable to load chain history.',
          resyncStatus: 'error'
        }));
        setIsLoading(false);
        return;
      }

      if (isCancelled) {
        return;
      }

      if (response.kind === 'success') {
        setViewState((current) => ({
          ...current,
          chain: response.chain,
          errorMessage: null,
          resyncStatus: 'idle'
        }));
      } else {
        setViewState((current) => ({
          ...current,
          errorMessage: response.message,
          resyncStatus: 'error'
        }));
      }

      setIsLoading(false);
    }

    void loadInitialSnapshot();

    return () => {
      isCancelled = true;
    };
  }, [matchId, participantId, refreshToken, sessionContext, snapshotLoader]);

  useEffect(() => {
    let cancelled = false;
    let refreshInFlight = false;

    async function refreshSnapshot() {
      if (refreshInFlight) {
        return;
      }

      refreshInFlight = true;
      try {
        const response = await snapshotLoader({
          matchId,
          participantId,
          reason: 'stale',
          requestContext: 'snapshot',
          sessionContext
        });

        if (cancelled || response.kind !== 'success') {
          return;
        }

        setViewState((current) => {
          if (areSnapshotsEquivalent(current.chain, response.chain)) {
            return current;
          }

          return {
            ...current,
            chain: response.chain,
            errorMessage: null,
            resyncStatus: 'idle'
          };
        });
      } finally {
        refreshInFlight = false;
      }
    }

    const intervalId = window.setInterval(() => {
      void refreshSnapshot();
    }, CHAIN_STALE_REFRESH_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [matchId, participantId, sessionContext, snapshotLoader]);

  useEffect(() => {
    return activeRealtimeClient.subscribe((event: ChainRealtimeEvent) => {
      const eventMatchId = event.payload.matchId;
      if (eventMatchId !== matchId) {
        return;
      }

      if (event.eventType === 'chain.updated') {
        setViewState((current) => {
          const nextState = applyChainUpdate(current, event.payload);
          if (nextState.resyncStatus === 'resyncing') {
            void runResync('out_of_order');
          }

          return nextState;
        });
        return;
      }

      if (event.eventType === 'chain.resync_required') {
        void runResync(event.payload.reason);
        return;
      }

      setViewState((current) => ({
        ...current,
        errorMessage: event.payload.error,
        resyncStatus: 'error'
      }));
    });
  }, [activeRealtimeClient, matchId, runResync]);

  return (
    <section className="chain-panel" data-testid="chain-panel">
      {showHeading ? <h2>Chain History</h2> : null}
      {participantRole === 'spectator' ? (
        <p data-testid="chain-panel-read-only">Read-only spectator view</p>
      ) : null}

      {isLoading ? <p>Loading chain history...</p> : null}

      {viewState.resyncStatus === 'resyncing' ? (
        <p data-testid="chain-panel-resyncing">Resyncing chain history...</p>
      ) : null}

      {viewState.errorMessage ? (
        <section data-testid="chain-panel-error" role="alert">
          <p>{viewState.errorMessage}</p>
          <button
            onClick={() => {
              void runResync('mismatch');
            }}
            type="button"
          >
            Retry
          </button>
        </section>
      ) : null}

      {!isLoading && viewState.chain.entries.length === 0 ? (
        <p>No chain entries available.</p>
      ) : null}

      {viewState.chain.entries.length > 0 ? (
        <ChainEntryList
          collapseThreshold={collapseThreshold}
          entries={viewState.chain.entries}
        />
      ) : null}
    </section>
  );
}
