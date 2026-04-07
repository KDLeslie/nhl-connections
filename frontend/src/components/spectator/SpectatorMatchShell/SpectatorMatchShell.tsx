/* Purpose: Render the read-only spectator match shell by reusing the gameplay turn panel and UC-22 chain view. */
import React from 'react';
import type { ProfileSessionContext } from '../../../services/profileApiClient';
import {
  getSpectatorChainSnapshot,
  getSpectatorPowerupFeed,
  getSpectatorTurnState,
  type SpectatorSessionContext
} from '../../../services/spectatorChain';
import type { SpectatorMatchState } from '../../../types/spectate';
import { TurnSubmissionPanel } from '../../TurnSubmissionPanel/TurnSubmissionPanel';
import { SpectatorModeBanner } from '../../spectateInvite/SpectatorModeBanner';
import { SpectatorChainView } from '../SpectatorChainView/SpectatorChainView';
import { SpectatorPowerupFeed } from '../SpectatorPowerupFeed/SpectatorPowerupFeed';

function toSpectatorSessionContext(
  sessionContext: ProfileSessionContext | null | undefined
): SpectatorSessionContext | null {
  if (!sessionContext) {
    return null;
  }

  if (sessionContext.playerType === 'registered_user') {
    return {
      playerType: 'registered_user',
      sessionId: sessionContext.sessionId
    };
  }

  return {
    guestSessionId: sessionContext.guestSessionId,
    playerType: 'guest_user'
  };
}

export interface SpectatorMatchShellProps {
  inviterDisplayName: string;
  loadChainSnapshot?: typeof getSpectatorChainSnapshot;
  loadPowerupFeed?: typeof getSpectatorPowerupFeed;
  loadTurnState?: typeof getSpectatorTurnState;
  matchId: string;
  realtimeClient?: React.ComponentProps<typeof SpectatorChainView>['realtimeClient'];
  spectatorState: SpectatorMatchState | null;
  sessionContext: ProfileSessionContext | null | undefined;
}

/**
 * Render the active spectator match shell using the same read models as participant gameplay.
 */
export function SpectatorMatchShell({
  inviterDisplayName,
  loadChainSnapshot = getSpectatorChainSnapshot,
  loadPowerupFeed = getSpectatorPowerupFeed,
  loadTurnState = getSpectatorTurnState,
  matchId,
  realtimeClient = null,
  spectatorState,
  sessionContext
}: SpectatorMatchShellProps) {
  const spectatorSessionContext = toSpectatorSessionContext(sessionContext);

  return (
    <section
      className="friends-card match-shell match-shell--performance match-shell--primary spectator-match-shell"
      data-testid="active-spectator-view"
    >
      <section
        className="private-lobby-card spectator-match-shell__card"
        aria-label="Active spectator match"
      >
        <div className="spectator-match-shell__hero">
          <div className="spectator-match-shell__intro">
            <p className="eyebrow">Gameplay</p>
            <h2>Active Spectator View</h2>
            <p className="spectator-match-shell__summary">
              Watching {inviterDisplayName}&apos;s live private match.
            </p>
          </div>
          <SpectatorModeBanner />
        </div>

        <div
          className={`match-gameplay-layout spectator-match-shell__layout${spectatorSessionContext ? '' : ' spectator-match-shell__layout--summary-only'}`}
          data-testid="spectator-match-layout"
        >
          {spectatorSessionContext ? (
            <TurnSubmissionPanel
              initialCurrentPlayerId={spectatorState?.currentPlayerId}
              initialTurnId={spectatorState?.turnId ?? 'turn-1'}
              loadTurnState={(activeMatchId) => loadTurnState(activeMatchId, spectatorSessionContext)}
              matchId={matchId}
              readOnly
            />
          ) : (
            <section className="spectator-match-shell__notice">
              <p className="spectator-match-shell__notice-title">Spectator session unavailable</p>
              <p>
                Match details are visible, but the live read-only gameplay panels need a spectator
                session to connect.
              </p>
            </section>
          )}

          <div className="spectator-match-shell__sidebar">
            <section className="spectator-match-shell__overview">
              <div className="spectator-match-shell__overview-header">
                <div>
                  <p className="eyebrow">Overview</p>
                  <h3>Live Match Details</h3>
                </div>
              </div>

              <div className="spectator-match-shell__stats">
                <article className="spectator-match-shell__stat">
                  <span className="spectator-match-shell__stat-label">Match ID</span>
                  <strong className="spectator-match-shell__stat-value">{matchId}</strong>
                </article>
                <article className="spectator-match-shell__stat">
                  <span className="spectator-match-shell__stat-label">Status</span>
                  <strong className="spectator-match-shell__stat-value">
                    {spectatorState?.status ?? 'Syncing'}
                  </strong>
                </article>
                <article className="spectator-match-shell__stat">
                  <span className="spectator-match-shell__stat-label">Turn token</span>
                  <strong className="spectator-match-shell__stat-value">
                    {spectatorState?.turnId ?? 'turn-1'}
                  </strong>
                </article>
                <article className="spectator-match-shell__stat">
                  <span className="spectator-match-shell__stat-label">Current player</span>
                  <strong className="spectator-match-shell__stat-value">
                    {spectatorState?.currentPlayerId ?? 'Waiting for live turn data'}
                  </strong>
                </article>
                <article className="spectator-match-shell__stat spectator-match-shell__stat--wide">
                  <span className="spectator-match-shell__stat-label">Visible participants</span>
                  <strong className="spectator-match-shell__stat-value">
                    {spectatorState?.participants.length ?? 0}
                  </strong>
                </article>
              </div>

              {!spectatorState ? (
                <p className="spectator-match-shell__sync-copy">
                  Read-only match sync is active. Live turn details will appear as soon as they are
                  available.
                </p>
              ) : null}
            </section>

            {spectatorSessionContext ? (
              <SpectatorPowerupFeed
                loadPowerupFeed={loadPowerupFeed}
                matchId={matchId}
                sessionContext={spectatorSessionContext}
              />
            ) : null}

            {spectatorSessionContext ? (
              <SpectatorChainView
                loadChainSnapshot={loadChainSnapshot}
                matchId={matchId}
                realtimeClient={realtimeClient}
                sessionContext={spectatorSessionContext}
              />
            ) : null}
          </div>
        </div>
      </section>
    </section>
  );
}
