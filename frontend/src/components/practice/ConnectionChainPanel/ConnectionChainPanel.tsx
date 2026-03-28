/* Purpose: Render the accepted single-player practice chain in order while highlighting the current player. */
import React from 'react';
import type { PracticePlayer } from '../../../services/practice/singlePlayerPracticeClient';
import { buildPlayerImageUrl, handlePlayerImageError } from '../../../utils/playerHeadshots';

export interface ConnectionChainPanelProps {
  chain: PracticePlayer[];
  currentPlayerId?: string | null;
  title?: string;
}

/**
 * Render the accepted practice chain with a stable current-player marker.
 */
export function ConnectionChainPanel({
  chain,
  currentPlayerId = null,
  title = 'Accepted Chain'
}: ConnectionChainPanelProps) {
  return (
    <section className="practice-chain-panel" data-testid="practice-connection-chain">
      <h2>{title}</h2>
      {chain.length === 0 ? (
        <p>No accepted connections yet.</p>
      ) : (
        <ol className="practice-chain-list">
          {chain.map((player, index) => {
            const isCurrentPlayer = player.playerId === currentPlayerId;
            return (
              <li
                className={`practice-chain-item${isCurrentPlayer ? ' practice-chain-item--current' : ''}`}
                data-current={isCurrentPlayer}
                key={`${player.playerId}-${index}`}
              >
                <span className="practice-chain-order">{index + 1}</span>
                <article className="chain-entry-player-card practice-chain-player-card">
                  <div className="chain-entry-player-photo">
                    <img
                      alt={`${player.displayName} headshot`}
                      onError={handlePlayerImageError}
                      src={buildPlayerImageUrl(player.playerId)}
                    />
                  </div>
                  <div className="practice-chain-copy">
                    <strong>{player.displayName}</strong>
                    <span>{player.playerId}</span>
                  </div>
                </article>
                {isCurrentPlayer ? <span className="practice-chain-badge">Current</span> : null}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
