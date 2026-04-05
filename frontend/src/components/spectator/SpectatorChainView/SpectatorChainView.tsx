/* Purpose: Render the spectator chain by reusing the same multiplayer chain rows players see in matches. */
import React, { startTransition, useCallback, useEffect, useRef, useState } from 'react';
import {
  getSpectatorChainSnapshot,
  type SpectatorChainEntry as SpectatorChainEntryModel,
  type SpectatorChainRealtimeEvent,
  type SpectatorSessionContext
} from '../../../services/spectatorChain';
import type { ChainEntryView } from '../../../services/chain/chainViewState';
import { ChainEntryList } from '../../chain-panel/ChainEntryList';

export const SPECTATOR_CHAIN_VISIBLE_THRESHOLD = 50;
const MAX_AUTOMATIC_RETRIES = 3;

export interface SpectatorChainViewProps {
  loadChainSnapshot?: typeof getSpectatorChainSnapshot;
  matchId: string;
  pollIntervalMilliseconds?: number;
  realtimeClient?: {
    subscribe: (listener: (event: SpectatorChainRealtimeEvent) => void) => () => void;
  } | null;
  sessionContext: SpectatorSessionContext;
}

function normalizeOptionalText(value: string | null | undefined) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function toSharedChainEntry(
  entry: SpectatorChainEntryModel
): ChainEntryView {
  return {
    displayName: entry.playerName,
    entryId: normalizeOptionalText(entry.entryId) ?? `chain-entry-${entry.entryIndex}`,
    explanationDetail: entry.explanationDetail ?? null,
    orderIndex: entry.entryIndex,
    playerId: normalizeOptionalText(entry.playerId) ?? `spectator-chain-player-${entry.entryIndex}`,
    submittedAt:
      normalizeOptionalText(entry.submittedAt) ??
      normalizeOptionalText(entry.createdAt) ??
      new Date(0).toISOString(),
    submittedByParticipantId: normalizeOptionalText(entry.submittedByParticipantId),
    validationDetail: entry.validationDetail ?? null,
    validationDetailId: normalizeOptionalText(entry.validationDetailId)
  };
}

export function applySpectatorChainUpdate(
  currentEntries: SpectatorChainEntryModel[],
  entry: SpectatorChainEntryModel
) {
  const expectedEntryIndex = currentEntries.length;

  if (!entry || !Number.isInteger(entry.entryIndex) || entry.entryIndex < 0) {
    return {
      nextEntries: [...currentEntries],
      shouldResync: true
    };
  }

  if (entry.entryIndex < expectedEntryIndex) {
    const existingEntry = currentEntries[entry.entryIndex] ?? null;
    const isDuplicate =
      existingEntry?.entryIndex === entry.entryIndex &&
      existingEntry.playerId === entry.playerId &&
      existingEntry.playerName === entry.playerName;

    return {
      nextEntries: [...currentEntries],
      shouldResync: !isDuplicate
    };
  }

  if (entry.entryIndex > expectedEntryIndex) {
    return {
      nextEntries: [...currentEntries],
      shouldResync: true
    };
  }

  return {
    nextEntries: [...currentEntries, entry],
    shouldResync: false
  };
}

/**
 * Render the authoritative spectator chain and keep it synchronized safely.
 */
export function SpectatorChainView({
  loadChainSnapshot = getSpectatorChainSnapshot,
  matchId,
  pollIntervalMilliseconds = 1000,
  realtimeClient = null,
  sessionContext
}: SpectatorChainViewProps) {
  const [entries, setEntries] = useState<ChainEntryView[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [status, setStatus] = useState<'error' | 'loading' | 'ready' | 'resyncing' | 'restricted'>(
    'loading'
  );
  const isMountedRef = useRef(true);
  const hydrateRequestIdRef = useRef(0);
  const spectatorEntriesRef = useRef<SpectatorChainEntryModel[]>([]);

  const hydrateEntries = useCallback((spectatorEntries: SpectatorChainEntryModel[]) => {
    const requestId = hydrateRequestIdRef.current + 1;
    hydrateRequestIdRef.current = requestId;
    const hydratedEntries = spectatorEntries.map((entry) => toSharedChainEntry(entry));

    spectatorEntriesRef.current = spectatorEntries;
    startTransition(() => {
      setEntries(hydratedEntries);
      setMessage(null);
      setStatus('ready');
    });
  }, []);

  const applySnapshotState = useCallback(async (
    snapshot: Awaited<ReturnType<typeof getSpectatorChainSnapshot>>
  ) => {
    if (snapshot.visibilityStatus !== 'available') {
      spectatorEntriesRef.current = [];
      hydrateRequestIdRef.current += 1;
      startTransition(() => {
        setEntries([]);
        setMessage(snapshot.message ?? 'Chain view unavailable in this match.');
        setStatus('restricted');
      });
      return;
    }

    hydrateEntries(Array.isArray(snapshot.entries) ? snapshot.entries : []);
  }, [hydrateEntries]);

  const loadSnapshotWithRetry = useCallback(async (
    nextStatus: 'loading' | 'resyncing' = 'loading'
  ) => {
    setStatus(nextStatus);
    let lastError: unknown = null;

    for (let attempt = 0; attempt <= MAX_AUTOMATIC_RETRIES; attempt += 1) {
      try {
        const snapshot = await loadChainSnapshot(matchId, sessionContext);
        if (!isMountedRef.current) {
          return;
        }

        await applySnapshotState(snapshot);
        return;
      } catch (error) {
        lastError = error;
      }
    }

    if (!isMountedRef.current) {
      return;
    }

    spectatorEntriesRef.current = [];
    hydrateRequestIdRef.current += 1;
    startTransition(() => {
      setEntries([]);
      setMessage(
        lastError instanceof Error ? lastError.message : 'Unable to load the spectator chain.'
      );
      setStatus('error');
    });
  }, [applySnapshotState, loadChainSnapshot, matchId, sessionContext]);

  const refreshSnapshotSilently = useCallback(async () => {
    try {
      const snapshot = await loadChainSnapshot(matchId, sessionContext);
      if (!isMountedRef.current) {
        return;
      }

      await applySnapshotState(snapshot);
    } catch {
      // Keep the last known spectator-safe view until the next refresh succeeds or a manual retry runs.
    }
  }, [applySnapshotState, loadChainSnapshot, matchId, sessionContext]);

  useEffect(() => {
    isMountedRef.current = true;
    void loadSnapshotWithRetry('loading');

    return () => {
      isMountedRef.current = false;
    };
  }, [loadSnapshotWithRetry]);

  useEffect(() => {
    if (realtimeClient) {
      return realtimeClient.subscribe((event) => {
        if (!isMountedRef.current) {
          return;
        }

        switch (event.eventType) {
          case 'chain.snapshot':
            void applySnapshotState(event.payload);
            return;
          case 'chain.update': {
            const orderingResult = applySpectatorChainUpdate(
              spectatorEntriesRef.current,
              event.payload.entry
            );
            if (orderingResult.shouldResync) {
              setStatus('resyncing');
              void loadSnapshotWithRetry('resyncing');
              return;
            }

            hydrateEntries(orderingResult.nextEntries);
            return;
          }
          case 'chain.restricted':
            spectatorEntriesRef.current = [];
            hydrateRequestIdRef.current += 1;
            startTransition(() => {
              setEntries([]);
              setMessage(event.payload.message);
              setStatus('restricted');
            });
            return;
          case 'chain.resync_required':
            setStatus('resyncing');
            void loadSnapshotWithRetry('resyncing');
            return;
          case 'chain.error':
            if (event.payload.retryable) {
              void loadSnapshotWithRetry('resyncing');
              return;
            }

            spectatorEntriesRef.current = [];
            hydrateRequestIdRef.current += 1;
            startTransition(() => {
              setEntries([]);
              setMessage(event.payload.message);
              setStatus('error');
            });
        }
      });
    }

    const intervalId = window.setInterval(() => {
      void refreshSnapshotSilently();
    }, pollIntervalMilliseconds);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [applySnapshotState, hydrateEntries, loadSnapshotWithRetry, pollIntervalMilliseconds, realtimeClient, refreshSnapshotSilently]);

  if (status === 'loading' || status === 'resyncing') {
    return (
      <section className="spectator-chain-view" data-testid="spectator-chain-loading">
        <h3>Full Connection Chain</h3>
        <p>
          {status === 'loading'
            ? 'Loading the authoritative chain...'
            : 'Resynchronizing the authoritative chain...'}
        </p>
      </section>
    );
  }

  if (status === 'restricted') {
    return (
      <section className="spectator-chain-view" data-testid="spectator-chain-restricted">
        <h3>Full Connection Chain</h3>
        <p>{message}</p>
      </section>
    );
  }

  if (status === 'error') {
    return (
      <section className="spectator-chain-view" data-testid="spectator-chain-error">
        <h3>Full Connection Chain</h3>
        <p role="alert">{message}</p>
        <button
          data-testid="spectator-chain-retry-button"
          onClick={() => {
            void loadSnapshotWithRetry('resyncing');
          }}
          type="button"
        >
          Retry chain
        </button>
      </section>
    );
  }

  return (
    <section className="spectator-chain-view" data-testid="spectator-chain-view">
      <div className="spectator-chain-view__header">
        <div>
          <p className="eyebrow">Spectator</p>
          <h3>Full Connection Chain</h3>
        </div>
        {entries.length === 1 ? (
          <p data-testid="spectator-chain-single-entry">Starting player only.</p>
        ) : null}
      </div>

      <p data-testid="chain-panel-read-only">Read-only spectator view</p>

      {entries.length > 0 ? (
        <ChainEntryList
          collapseThreshold={SPECTATOR_CHAIN_VISIBLE_THRESHOLD}
          entries={entries}
        />
      ) : (
        <p>No chain entries available.</p>
      )}
    </section>
  );
}
