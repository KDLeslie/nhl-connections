/* Purpose: Render the full spectator chain with retry, resync, pagination, and evidence expansion states. */
import React, { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getSpectatorChainEvidence,
  getSpectatorChainSnapshot,
  type SpectatorChainEntry as SpectatorChainEntryModel,
  type SpectatorChainRealtimeEvent,
  type SpectatorSessionContext
} from '../../../services/spectatorChain';
import { SpectatorChainEntry } from '../SpectatorChainEntry/SpectatorChainEntry';

export const SPECTATOR_CHAIN_VISIBLE_THRESHOLD = 50;
const MAX_AUTOMATIC_RETRIES = 3;

interface SpectatorChainEvidenceState {
  evidence: Awaited<ReturnType<typeof getSpectatorChainEvidence>> | null;
  errorMessage: string | null;
  status: 'error' | 'idle' | 'loading' | 'ready';
}

export interface SpectatorChainViewProps {
  loadChainEvidence?: typeof getSpectatorChainEvidence;
  loadChainSnapshot?: typeof getSpectatorChainSnapshot;
  matchId: string;
  pollIntervalMilliseconds?: number;
  realtimeClient?: {
    subscribe: (listener: (event: SpectatorChainRealtimeEvent) => void) => () => void;
  } | null;
  sessionContext: SpectatorSessionContext;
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
  loadChainEvidence = getSpectatorChainEvidence,
  loadChainSnapshot = getSpectatorChainSnapshot,
  matchId,
  pollIntervalMilliseconds = 1000,
  realtimeClient = null,
  sessionContext
}: SpectatorChainViewProps) {
  const [entries, setEntries] = useState<SpectatorChainEntryModel[]>([]);
  const [expandedEntryIndexes, setExpandedEntryIndexes] = useState<number[]>([]);
  const [evidenceByEntryIndex, setEvidenceByEntryIndex] = useState<
    Record<number, SpectatorChainEvidenceState>
  >({});
  const [message, setMessage] = useState<string | null>(null);
  const [showFullHistory, setShowFullHistory] = useState(false);
  const [status, setStatus] = useState<'error' | 'loading' | 'ready' | 'resyncing' | 'restricted'>(
    'loading'
  );
  const isMountedRef = useRef(true);

  const applySnapshotState = useCallback((
    snapshot: Awaited<ReturnType<typeof getSpectatorChainSnapshot>>
  ) => {
    startTransition(() => {
      setExpandedEntryIndexes([]);
      setEvidenceByEntryIndex({});

      if (snapshot.visibilityStatus !== 'available') {
        setEntries([]);
        setMessage(snapshot.message ?? 'Chain view unavailable in this match.');
        setStatus('restricted');
        return;
      }

      setEntries(Array.isArray(snapshot.entries) ? snapshot.entries : []);
      setMessage(null);
      setStatus('ready');
    });
  }, []);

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

        applySnapshotState(snapshot);
        return;
      } catch (error) {
        lastError = error;
      }
    }

    if (!isMountedRef.current) {
      return;
    }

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

      applySnapshotState(snapshot);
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
            applySnapshotState(event.payload);
            return;
          case 'chain.update':
            setEntries((currentEntries) => {
              const orderingResult = applySpectatorChainUpdate(currentEntries, event.payload.entry);
              if (orderingResult.shouldResync) {
                void loadSnapshotWithRetry('resyncing');
                setStatus('resyncing');
                return currentEntries;
              }

              setStatus('ready');
              return orderingResult.nextEntries;
            });
            return;
          case 'chain.restricted':
            startTransition(() => {
              setEntries([]);
              setExpandedEntryIndexes([]);
              setEvidenceByEntryIndex({});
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
  }, [
    applySnapshotState,
    loadSnapshotWithRetry,
    pollIntervalMilliseconds,
    realtimeClient,
    refreshSnapshotSilently
  ]);

  const collapsedEntryCount = Math.max(entries.length - SPECTATOR_CHAIN_VISIBLE_THRESHOLD, 0);
  const visibleEntries = useMemo(
    () =>
      collapsedEntryCount > 0 && !showFullHistory
        ? entries.slice(-SPECTATOR_CHAIN_VISIBLE_THRESHOLD)
        : entries,
    [collapsedEntryCount, entries, showFullHistory]
  );

  async function handleToggleEvidence(entryIndex: number) {
    const isExpanded = expandedEntryIndexes.includes(entryIndex);
    if (isExpanded) {
      setExpandedEntryIndexes((currentIndexes) =>
        currentIndexes.filter((currentEntryIndex) => currentEntryIndex !== entryIndex)
      );
      return;
    }

    setExpandedEntryIndexes((currentIndexes) => [...currentIndexes, entryIndex]);
    const currentEvidenceState = evidenceByEntryIndex[entryIndex];
    if (currentEvidenceState?.status === 'ready') {
      return;
    }

    setEvidenceByEntryIndex((currentState) => ({
      ...currentState,
      [entryIndex]: {
        evidence: null,
        errorMessage: null,
        status: 'loading'
      }
    }));

    try {
      const evidence = await loadChainEvidence(matchId, entryIndex, sessionContext);
      if (!isMountedRef.current) {
        return;
      }

      setEvidenceByEntryIndex((currentState) => ({
        ...currentState,
        [entryIndex]: {
          evidence,
          errorMessage: null,
          status: 'ready'
        }
      }));
    } catch (error) {
      if (!isMountedRef.current) {
        return;
      }

      setEvidenceByEntryIndex((currentState) => ({
        ...currentState,
        [entryIndex]: {
          evidence: null,
          errorMessage:
            error instanceof Error
              ? error.message
              : 'Unable to load spectator chain evidence.',
          status: 'error'
        }
      }));
    }
  }

  if (status === 'loading' || status === 'resyncing') {
    return (
      <section className="spectator-chain-view" data-testid="spectator-chain-loading">
        <h3>Full Connection Chain</h3>
        <p>{status === 'loading' ? 'Loading the authoritative chain...' : 'Resynchronizing the authoritative chain...'}</p>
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

      {collapsedEntryCount > 0 && !showFullHistory ? (
        <button
          className="spectator-chain-view__history-toggle"
          data-testid="spectator-chain-history-toggle"
          onClick={() => {
            setShowFullHistory(true);
          }}
          type="button"
        >
          Show {collapsedEntryCount} earlier connections
        </button>
      ) : null}

      {collapsedEntryCount > 0 && showFullHistory ? (
        <button
          className="spectator-chain-view__history-toggle"
          data-testid="spectator-chain-history-toggle"
          onClick={() => {
            setShowFullHistory(false);
          }}
          type="button"
        >
          Collapse earlier connections
        </button>
      ) : null}

      <ol className="spectator-chain-view__list">
        {visibleEntries.map((entry, index) => {
          const isExpanded = expandedEntryIndexes.includes(entry.entryIndex);
          const evidenceState = evidenceByEntryIndex[entry.entryIndex] ?? {
            evidence: null,
            errorMessage: null,
            status: 'idle'
          };

          return (
            <SpectatorChainEntry
              entry={entry}
              evidence={isExpanded ? evidenceState.evidence : null}
              evidenceErrorMessage={isExpanded ? evidenceState.errorMessage : null}
              evidenceStatus={isExpanded ? evidenceState.status : 'idle'}
              isExpanded={isExpanded}
              isMostRecent={index === visibleEntries.length - 1}
              key={`${entry.entryIndex}-${entry.playerName}`}
              onToggleEvidence={handleToggleEvidence}
            />
          );
        })}
      </ol>
    </section>
  );
}
