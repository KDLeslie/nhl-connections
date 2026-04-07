/* Purpose: Compose the UC-29 leaderboard tabs, rows, own-rank context, and recovery notices into one feature surface. */
import React, { useEffect, useMemo, useState } from 'react';
import { LeaderboardEntryRow } from '../LeaderboardEntryRow/LeaderboardEntryRow';
import { LeaderboardFilterTabs } from '../LeaderboardFilterTabs/LeaderboardFilterTabs';
import { LeaderboardStatusNotice } from '../LeaderboardStatusNotice/LeaderboardStatusNotice';
import { OwnRankSummary } from '../OwnRankSummary/OwnRankSummary';
import type { ProfileSessionContext } from '../../../services/profileApiClient';
import {
  createCompetitiveLeaderboardStore,
  type CompetitiveLeaderboardState,
  type CompetitiveLeaderboardViewSelection
} from '../../../state/competitiveLeaderboardState';

export interface CompetitiveLeaderboardProps {
  defaultRegionalQualifier?: string;
  defaultSeasonalQualifier?: string;
  sessionContext?: ProfileSessionContext | null;
  store?: ReturnType<typeof createCompetitiveLeaderboardStore>;
}

/**
 * Render the competitive leaderboard feature surface for populated, empty, and retryable-failure states.
 */
export function CompetitiveLeaderboard({
  defaultRegionalQualifier = 'na',
  defaultSeasonalQualifier = String(new Date().getUTCFullYear()),
  sessionContext = null,
  store
}: CompetitiveLeaderboardProps) {
  const leaderboardStore = useMemo(
    () => store ?? createCompetitiveLeaderboardStore(),
    [store]
  );
  const [leaderboardState, setLeaderboardState] = useState<CompetitiveLeaderboardState>(
    leaderboardStore.getState()
  );

  useEffect(() => leaderboardStore.subscribe(setLeaderboardState), [leaderboardStore]);

  useEffect(() => {
    void leaderboardStore.loadLeaderboard(
      {
        qualifier: null,
        scope: 'global'
      },
      sessionContext,
      'page_open'
    );
  }, [leaderboardStore, sessionContext]);

  useEffect(
    () => () => {
      leaderboardStore.dispose();
    },
    [leaderboardStore]
  );

  function selectView(view: CompetitiveLeaderboardViewSelection) {
    void leaderboardStore.selectView(view, sessionContext);
  }

  return (
    <section className="competitive-leaderboard" data-testid="competitive-leaderboard">
      <header className="competitive-leaderboard__header">
        <h2>Competitive Leaderboard</h2>
        <p>Compare top-ranked competitors across global, regional, and seasonal views.</p>
      </header>

      <LeaderboardFilterTabs
        activeScope={leaderboardState.activeView.scope}
        disabled={leaderboardState.panelState === 'loading'}
        onViewSelected={selectView}
        regionalQualifier={defaultRegionalQualifier}
        seasonalQualifier={defaultSeasonalQualifier}
      />

      <div className="competitive-leaderboard__status-area">
        <LeaderboardStatusNotice
          availableFallbackViews={leaderboardState.availableFallbackViews}
          manualRetryAvailable={leaderboardState.manualRetryAvailable}
          message={leaderboardState.message}
          nextAutoRetrySeconds={leaderboardState.nextAutoRetrySeconds}
          onManualRetry={() => {
            void leaderboardStore.retry(sessionContext);
          }}
          onSelectFallbackView={selectView}
          panelState={leaderboardState.panelState}
          stateMessageKey={leaderboardState.stateMessageKey}
        />
      </div>

      {leaderboardState.panelState === 'loaded' ? (
        <section className="competitive-leaderboard__table" aria-label="Competitive leaderboard results">
          <header className="competitive-leaderboard__labels" aria-hidden="true">
            <span>Rank</span>
            <span>Player</span>
            <span>ELO</span>
            <span>Record</span>
          </header>
          <ol className="competitive-leaderboard__rows" data-testid="competitive-leaderboard-rows">
            {leaderboardState.entries.map((entry) => (
              <LeaderboardEntryRow entry={entry} key={entry.playerId} />
            ))}
          </ol>
        </section>
      ) : null}

      {(leaderboardState.panelState === 'loaded' || leaderboardState.panelState === 'empty') &&
      leaderboardState.ownRankContext ? (
        <OwnRankSummary ownRankContext={leaderboardState.ownRankContext} />
      ) : null}

      {leaderboardState.panelState === 'access_denied' ? (
        <article
          className="competitive-leaderboard__access-denied"
          data-testid="competitive-leaderboard-access-denied"
        >
          <p>{leaderboardState.message}</p>
        </article>
      ) : null}
    </section>
  );
}
