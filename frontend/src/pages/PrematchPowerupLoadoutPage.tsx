/* Purpose: Render the UC-12 pre-match powerup picker in a live app page with load/retry wiring. */
import React, { useCallback, useEffect, useState } from 'react';
import { PowerupLoadoutPicker } from '../components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker';
import {
  getPrematchPowerupSelectionState,
  savePrematchPowerupLoadout
} from '../services/prematchPowerupLoadoutService';
import type {
  PrematchAccessDeniedResult,
  PrematchLoadoutSaveResult,
  PrematchPowerupSelectionResult
} from '../services/prematchPowerupLoadoutTypes';
import type { MatchSessionContext } from '../services/connectionValidationApi';

export interface PrematchPowerupLoadoutPageProps {
  matchId: string;
  sessionContext?: MatchSessionContext | null;
}

function createSessionRequiredResult(): PrematchAccessDeniedResult {
  return {
    errorCode: 'PREMATCH_POWERUP_ACCESS_DENIED',
    kind: 'access_denied',
    message: 'Join as a match participant to configure pre-match powerups.'
  };
}

/**
 * Render the UC-12 pre-match powerup loadout page for one match participant.
 */
export function PrematchPowerupLoadoutPage({
  matchId,
  sessionContext = null
}: PrematchPowerupLoadoutPageProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [loadErrorMessage, setLoadErrorMessage] = useState<string | null>(null);
  const [selectionState, setSelectionState] = useState<PrematchPowerupSelectionResult | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  const sanitizedMatchId = matchId.trim();

  useEffect(() => {
    if (!sanitizedMatchId || !sessionContext) {
      setIsLoading(false);
      setLoadErrorMessage(null);
      setSelectionState(null);
      return;
    }

    let ignore = false;
    setIsLoading(true);
    setLoadErrorMessage(null);

    void getPrematchPowerupSelectionState({
      matchId: sanitizedMatchId,
      sessionContext
    })
      .then((result) => {
        if (!ignore) {
          setSelectionState(result);
        }
      })
      .catch(() => {
        if (!ignore) {
          setLoadErrorMessage('Unable to load pre-match powerups right now. Please retry.');
        }
      })
      .finally(() => {
        if (!ignore) {
          setIsLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [reloadCount, sanitizedMatchId, sessionContext]);

  const handleSaveLoadout = useCallback(
    async (selectedPowerupIds: string[]): Promise<PrematchLoadoutSaveResult> => {
      if (!sanitizedMatchId || !sessionContext) {
        return createSessionRequiredResult();
      }

      return savePrematchPowerupLoadout({
        matchId: sanitizedMatchId,
        selectedPowerupIds,
        sessionContext
      });
    },
    [sanitizedMatchId, sessionContext]
  );

  return (
    <section data-testid="prematch-powerup-loadout-page">
      <h3>Pre-Match Powerups</h3>
      <p data-testid="prematch-powerup-match-id">Match: {sanitizedMatchId || 'Unavailable'}</p>

      {!sessionContext ? (
        <p data-testid="prematch-powerup-session-required">
          Join as a match participant to configure pre-match powerups.
        </p>
      ) : null}

      {sessionContext && sanitizedMatchId ? (
        <button
          onClick={() => {
            setReloadCount((currentCount) => currentCount + 1);
          }}
          type="button"
        >
          Refresh Powerup Options
        </button>
      ) : null}

      {isLoading ? (
        <p data-testid="prematch-powerup-loading">Loading pre-match powerup options...</p>
      ) : null}

      {loadErrorMessage ? (
        <div data-testid="prematch-powerup-load-error" role="status">
          <p>{loadErrorMessage}</p>
          <button
            onClick={() => {
              setReloadCount((currentCount) => currentCount + 1);
            }}
            type="button"
          >
            Retry
          </button>
        </div>
      ) : null}

      {!isLoading && !loadErrorMessage && selectionState ? (
        <PowerupLoadoutPicker
          onSaveLoadout={handleSaveLoadout}
          selectionState={selectionState}
        />
      ) : null}
    </section>
  );
}
