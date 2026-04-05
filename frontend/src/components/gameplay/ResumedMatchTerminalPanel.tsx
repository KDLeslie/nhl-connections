/* Purpose: Show resumed terminal match context with timeout outcome and post-match results. */
import React, { useEffect, useState } from 'react';
import { MatchResultsPage } from '../../pages/MatchResultsPage';
import type { MatchSessionContext } from '../../services/connectionValidationApi';
import type { ProfileSessionContext } from '../../services/profileApiClient';
import { getMatchTimeoutResult } from '../../services/timeout/timeoutApi';
import type { TimeoutResultViewState } from '../../services/timeout/timeoutViewState';
import { TimeoutResultBanner } from '../timeout/TimeoutResultBanner';

export interface ResumedMatchTerminalPanelProps {
  matchId: string;
  matchMode: 'non_ranked' | 'private_lobby' | 'ranked';
  onLeave: () => void | Promise<void>;
  onRequestRematch?: () => void | Promise<void>;
  participantId: string;
  profileSessionContext?: ProfileSessionContext | null;
  sessionContext: MatchSessionContext;
}

export function ResumedMatchTerminalPanel({
  matchId,
  matchMode,
  onLeave,
  onRequestRematch,
  participantId,
  profileSessionContext = null,
  sessionContext
}: ResumedMatchTerminalPanelProps) {
  const [timeoutResult, setTimeoutResult] = useState<TimeoutResultViewState | null>(null);
  const [timeoutMessage, setTimeoutMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setTimeoutResult(null);
    setTimeoutMessage(null);

    void getMatchTimeoutResult(matchId, sessionContext)
      .then((result) => {
        if (!cancelled) {
          setTimeoutResult(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTimeoutMessage('This match has already ended. Final outcome details are loading or unavailable.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [matchId, sessionContext]);

  return (
    <section className="panel-card match-shell match-shell--performance" data-testid="resumed-terminal-match-shell">
      <section className="private-lobby-card" aria-label="Resumed completed match">
        <p className="eyebrow">Gameplay</p>
        <h2>{matchMode === 'private_lobby' ? 'Completed Private Match' : 'Completed Match'}</h2>
        <p>
          Match ID: <strong>{matchId}</strong>
        </p>
        <p>Status: completed</p>
        <p>Participant slot: {participantId}</p>
        <TimeoutResultBanner currentParticipantId={participantId} timeoutResult={timeoutResult} />
        {timeoutMessage ? <p role="status">{timeoutMessage}</p> : null}
        <MatchResultsPage matchId={matchId} sessionContext={profileSessionContext} />
        <div className="turn-timeout-modal__actions">
          {matchMode === 'private_lobby' && onRequestRematch ? (
            <button
              onClick={() => {
                void onRequestRematch();
              }}
              type="button"
            >
              Request Rematch
            </button>
          ) : null}
          <button
            className="turn-timeout-modal__leave-button"
            onClick={() => {
              void onLeave();
            }}
            type="button"
          >
            Leave to Home
          </button>
        </div>
      </section>
    </section>
  );
}
