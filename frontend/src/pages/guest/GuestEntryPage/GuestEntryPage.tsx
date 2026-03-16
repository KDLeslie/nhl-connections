/* Purpose: Render the guest-play entry flow, safe retry state, cooldown guidance, and exit behavior. */
import React, { startTransition, useState } from 'react';
import {
  endGuestSession,
  retryGuestSessionStart,
  startGuestSession,
  type GuestMode,
  type GuestSessionSafeRetryResult,
  type GuestSessionSuccessResult
} from '../../../services/guest/guestSessionApiClient';

export interface GuestEntryPageProps {
  endSession?: (guestSessionId: string) => Promise<{ kind: 'ended' }>;
  initialMode?: GuestMode;
  onSessionActivated?: (session: { guestSessionId: string; playerType: 'guest_user' }) => void;
  onSessionCleared?: () => void;
  retrySession?: (
    guestSessionId: string
  ) => Promise<
    | GuestSessionSuccessResult
    | {
        errorCode: 'GAME_START_FAILED';
        kind: 'retry_failure';
        message: string;
        retryable: false;
      }
    | {
        errorCode: 'GUEST_SESSION_TERMINATED';
        kind: 'terminated';
        message: string;
        requiresNewGuestStart: true;
      }
  >;
  startSession?: (
    payload: { mode: GuestMode }
  ) => Promise<
    | GuestSessionSuccessResult
    | GuestSessionSafeRetryResult
    | {
        errorCode: 'GUEST_SESSION_THROTTLED';
        kind: 'throttled';
        message: string;
        retryAfterSeconds: number;
      }
    | {
        errorCode: 'GUEST_SESSION_UNAVAILABLE';
        kind: 'creation_failure';
        message: string;
        retryable: true;
      }
  >;
}

/**
 * Render the guest entry page and keep the player in a recoverable state across backend outcomes.
 */
export function GuestEntryPage({
  endSession = endGuestSession,
  initialMode = 'ranked',
  onSessionActivated,
  onSessionCleared,
  retrySession = retryGuestSessionStart,
  startSession = startGuestSession
}: GuestEntryPageProps) {
  const [activeSession, setActiveSession] = useState<GuestSessionSuccessResult | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState<number | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [safeRetryState, setSafeRetryState] = useState<GuestSessionSafeRetryResult | null>(null);
  const [selectedMode, setSelectedMode] = useState<GuestMode>(initialMode);

  async function handleStartGuestSession() {
    setIsBusy(true);
    setCooldownSeconds(null);
    setFeedbackMessage(null);
    setActiveSession(null);
    setSafeRetryState(null);

    try {
      const result = await startSession({
        mode: selectedMode
      });

      startTransition(() => {
        if (result.kind === 'success') {
          setActiveSession(result);
          onSessionActivated?.({
            guestSessionId: result.guestSessionId,
            playerType: 'guest_user'
          });
          return;
        }

        if (result.kind === 'safe_retry') {
          setSafeRetryState(result);
          setFeedbackMessage(result.message);
          return;
        }

        if (result.kind === 'throttled') {
          setCooldownSeconds(result.retryAfterSeconds);
          setFeedbackMessage(result.message);
          return;
        }

        setFeedbackMessage(result.message);
      });
    } catch {
      startTransition(() => {
        setFeedbackMessage('Guest play is temporarily unavailable. Please try again.');
      });
    } finally {
      setIsBusy(false);
    }
  }

  async function handleRetryStart(guestSessionId: string) {
    setIsBusy(true);
    setFeedbackMessage(null);

    try {
      const result = await retrySession(guestSessionId);

      startTransition(() => {
        if (result.kind === 'success') {
          setActiveSession(result);
          setSafeRetryState(null);
          onSessionActivated?.({
            guestSessionId: result.guestSessionId,
            playerType: 'guest_user'
          });
          return;
        }

        setSafeRetryState(null);
        setFeedbackMessage(result.message);
      });
    } catch {
      startTransition(() => {
        setSafeRetryState(null);
        setFeedbackMessage('The guest retry could not be completed. Start a new guest session.');
      });
    } finally {
      setIsBusy(false);
    }
  }

  async function handleEndGuestSession(guestSessionId: string) {
    setIsBusy(true);

    try {
      await endSession(guestSessionId);
      startTransition(() => {
        setActiveSession(null);
        setCooldownSeconds(null);
        setFeedbackMessage('Guest session ended. Start a new guest session whenever you are ready.');
        setSafeRetryState(null);
      });
      onSessionCleared?.();
    } catch {
      startTransition(() => {
        setFeedbackMessage('The guest session could not be ended cleanly. Please try again.');
      });
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <section className="guest-entry">
      <p className="eyebrow">Main Menu</p>
      <h1>Play as Guest</h1>
      <p>
        Jump straight into NHL Connections with a temporary guest identity. Ranked and
        non-ranked modes are available without account creation.
      </p>

      {activeSession ? (
        <article className="guest-state-card" data-testid="guest-active-state">
          <h2>Guest Session Active</h2>
          <p>Your guest session is live and the game is running.</p>
          <p>Game session: {activeSession.gameSessionId}</p>
          <p>Role: {activeSession.role}</p>
          <p>Mode access: {activeSession.modeAccess.join(', ')}</p>
          <p>Validation: server authoritative with deterministic disconnect resync.</p>
          <button
            disabled={isBusy}
            onClick={() => {
              void handleEndGuestSession(activeSession.guestSessionId);
            }}
            type="button"
          >
            {isBusy ? 'Ending Guest Session...' : 'Exit Guest Session'}
          </button>
        </article>
      ) : (
        <div className="guest-entry-controls">
          <label htmlFor="guest-mode">Gameplay Mode</label>
          <select
            id="guest-mode"
            onChange={(event) => {
              setSelectedMode(event.target.value as GuestMode);
            }}
            value={selectedMode}
          >
            <option value="ranked">Ranked Competitive</option>
            <option value="casual">Casual Match</option>
            <option value="practice">Solo Practice</option>
            <option value="private_lobby">Private Lobby</option>
          </select>

          <button disabled={isBusy} onClick={handleStartGuestSession} type="button">
            {isBusy ? 'Starting Guest Session...' : 'Play as Guest'}
          </button>
        </div>
      )}

      {safeRetryState ? (
        <article className="guest-state-card" data-testid="guest-safe-retry-state">
          <h2>Retry Guest Start</h2>
          <p>{safeRetryState.message}</p>
          <p>Retry attempts remaining: {safeRetryState.retryWindow.remainingAttempts}</p>
          <p>Retry window expires in {safeRetryState.retryWindow.expiresInSeconds} seconds.</p>
          <div className="guest-action-row">
            <button
              disabled={isBusy}
              onClick={() => {
                void handleRetryStart(safeRetryState.guestSessionId);
              }}
              type="button"
            >
              {isBusy ? 'Retrying Guest Start...' : 'Retry Game Start'}
            </button>
            <button
              disabled={isBusy}
              onClick={() => {
                void handleEndGuestSession(safeRetryState.guestSessionId);
              }}
              type="button"
            >
              End Guest Session
            </button>
          </div>
        </article>
      ) : null}

      {feedbackMessage ? <p role="alert">{feedbackMessage}</p> : null}
      {cooldownSeconds !== null ? (
        <p role="status">Guest play cooldown active. Retry after {cooldownSeconds} seconds.</p>
      ) : null}
    </section>
  );
}
