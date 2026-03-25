/* Purpose: Render the read-only spectator match shell by reusing the gameplay turn panel and UC-22 chain view. */
import React from 'react';
import type { ProfileSessionContext } from '../../../services/profileApiClient';
import {
  getSpectatorChainEvidence,
  getSpectatorChainSnapshot,
  getSpectatorTurnState,
  type SpectatorSessionContext
} from '../../../services/spectatorChain';
import type { SpectatorMatchState } from '../../../types/spectate';
import { TurnSubmissionPanel } from '../../TurnSubmissionPanel/TurnSubmissionPanel';
import { SpectatorModeBanner } from '../../spectateInvite/SpectatorModeBanner';
import { SpectatorChainView } from '../SpectatorChainView/SpectatorChainView';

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
  loadChainEvidence?: typeof getSpectatorChainEvidence;
  loadChainSnapshot?: typeof getSpectatorChainSnapshot;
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
  loadChainEvidence = getSpectatorChainEvidence,
  loadChainSnapshot = getSpectatorChainSnapshot,
  loadTurnState = getSpectatorTurnState,
  matchId,
  realtimeClient = null,
  spectatorState,
  sessionContext
}: SpectatorMatchShellProps) {
  const spectatorSessionContext = toSpectatorSessionContext(sessionContext);

  return (
    <section
      className="friends-card match-shell match-shell--performance"
      data-testid="active-spectator-view"
    >
      <section className="private-lobby-card" aria-label="Active spectator match">
        <p className="eyebrow">Gameplay</p>
        <h2>Active Spectator View</h2>
        <p>Watching {inviterDisplayName}&apos;s live private match.</p>
        <SpectatorModeBanner />
        <p>
          Match ID: <strong>{matchId}</strong>
        </p>
        {spectatorState ? (
          <>
            <p>Status: {spectatorState.status}</p>
            <p>Turn token: {spectatorState.turnId}</p>
            <p>Current player: {spectatorState.currentPlayerId}</p>
            <p>Visible participants: {spectatorState.participants.length}</p>
          </>
        ) : (
          <p>
            Read-only match sync is active. Live turn details will appear as soon as they are
            available.
          </p>
        )}
        {spectatorSessionContext ? (
          <TurnSubmissionPanel
            initialCurrentPlayerId={spectatorState?.currentPlayerId}
            initialTurnId={spectatorState?.turnId ?? 'turn-1'}
            loadTurnState={(activeMatchId) => loadTurnState(activeMatchId, spectatorSessionContext)}
            matchId={matchId}
            readOnly
          />
        ) : null}
        {spectatorSessionContext ? (
          <SpectatorChainView
            loadChainEvidence={loadChainEvidence}
            loadChainSnapshot={loadChainSnapshot}
            matchId={matchId}
            realtimeClient={realtimeClient}
            sessionContext={spectatorSessionContext}
          />
        ) : null}
      </section>
    </section>
  );
}
