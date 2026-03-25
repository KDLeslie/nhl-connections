/* Purpose: Render one spectator-chain row with recency highlighting and optional evidence details. */
import React from 'react';
import type {
  SpectatorChainEntry as SpectatorChainEntryModel,
  SpectatorChainEvidence
} from '../../../services/spectatorChain';

export interface SpectatorChainEntryProps {
  entry: SpectatorChainEntryModel;
  evidence?: SpectatorChainEvidence | null;
  evidenceErrorMessage?: string | null;
  evidenceStatus?: 'error' | 'idle' | 'loading' | 'ready';
  isExpanded?: boolean;
  isMostRecent?: boolean;
  onToggleEvidence?: (entryIndex: number) => void;
}

/**
 * Render one spectator-chain entry and its on-demand evidence state.
 */
export function SpectatorChainEntry({
  entry,
  evidence = null,
  evidenceErrorMessage = null,
  evidenceStatus = 'idle',
  isExpanded = false,
  isMostRecent = false,
  onToggleEvidence
}: SpectatorChainEntryProps) {
  const canToggleEvidence = entry.entryIndex > 0 && typeof onToggleEvidence === 'function';

  return (
    <li
      className={`spectator-chain-entry${isMostRecent ? ' spectator-chain-entry--most-recent' : ''}`}
      data-testid={`spectator-chain-entry-${entry.entryIndex}`}
    >
      <div className="spectator-chain-entry__header">
        <div>
          <p className="spectator-chain-entry__eyebrow">Link {entry.entryIndex + 1}</p>
          <strong>{entry.playerName}</strong>
          {entry.createdAt ? (
            <time className="spectator-chain-entry__time" dateTime={entry.createdAt}>
              {entry.createdAt}
            </time>
          ) : null}
        </div>
        {isMostRecent ? <span className="spectator-chain-entry__badge">Most recent</span> : null}
      </div>

      {canToggleEvidence ? (
        <button
          className="spectator-chain-entry__toggle"
          onClick={() => {
            onToggleEvidence(entry.entryIndex);
          }}
          type="button"
        >
          {isExpanded ? 'Hide evidence' : 'Show evidence'}
        </button>
      ) : (
        <p className="spectator-chain-entry__note">Starting player</p>
      )}

      {isExpanded && evidenceStatus === 'loading' ? (
        <p data-testid={`spectator-chain-entry-${entry.entryIndex}-loading`}>Loading evidence...</p>
      ) : null}
      {isExpanded && evidenceStatus === 'error' && evidenceErrorMessage ? (
        <p
          data-testid={`spectator-chain-entry-${entry.entryIndex}-error`}
          role="alert"
        >
          {evidenceErrorMessage}
        </p>
      ) : null}
      {isExpanded && evidenceStatus === 'ready' && evidence ? (
        <dl
          className="spectator-chain-entry__evidence"
          data-testid={`spectator-chain-entry-${entry.entryIndex}-evidence`}
        >
          <div>
            <dt>Team</dt>
            <dd>{evidence.teamName}</dd>
          </div>
          <div>
            <dt>Season</dt>
            <dd>{evidence.season}</dd>
          </div>
        </dl>
      ) : null}
    </li>
  );
}

