/* Purpose: Coordinate credential login, MFA follow-up, retry notices, and session-success messaging. */
import React, { startTransition, useState } from "react";
import {
  loginPlayer,
  logoutPlayer,
  verifyMfaChallenge,
  type LoginCredentialsPayload,
  type LoginResult,
} from "../../services/authClient";
import { ConcurrentSessionNotice } from "../../components/auth/ConcurrentSessionNotice/ConcurrentSessionNotice";
import { LoginForm } from "../../components/auth/LoginForm/LoginForm";
import { MfaChallengeForm } from "../../components/auth/MfaChallengeForm/MfaChallengeForm";
import { ProfileRetryNotice } from "../../components/auth/ProfileRetryNotice/ProfileRetryNotice";

export interface LoginPageProps {
  login?: (
    payload: LoginCredentialsPayload | { rememberMeToken: string },
  ) => Promise<LoginResult>;
  logout?: (sessionId: string) => Promise<void>;
  onSessionActivated?: (session: {
    accountId: string;
    playerType: "registered_user";
    sessionId: string;
    rememberMeToken?: string;
    username: string;
  }) => void;
  onSessionCleared?: () => void;
  onStatusNotice?: (message: string) => void;
  verifyMfa?: (payload: { mfaChallengeId: string; oneTimeCode: string }) => Promise<LoginResult>;
}

/**
 * Render the secure-login page and map auth outcomes into player-facing UI states.
 */
export function LoginPage({
  login = loginPlayer,
  logout = logoutPlayer,
  onStatusNotice,
  onSessionActivated,
  onSessionCleared,
  verifyMfa = verifyMfaChallenge,
}: LoginPageProps) {
  const [concurrentNotice, setConcurrentNotice] = useState<{
    displacedSessionAt: string;
    recommendedNextAction: string;
    supportReference: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mfaChallengeId, setMfaChallengeId] = useState<string | null>(null);
  const [mfaError, setMfaError] = useState<string | null>(null);
  const [profileNotice, setProfileNotice] = useState<{
    message: string;
    missingRequiredGroups: string[];
  } | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [successState, setSuccessState] = useState<{
    accountId: string;
    username: string;
    sessionId: string;
  } | null>(null);

  function applySuccess(result: Extract<LoginResult, { kind: "success" }>) {
    setConcurrentNotice(
      result.previousSessionTerminated && result.displacedSessionAt
        ? {
            displacedSessionAt: result.displacedSessionAt,
            recommendedNextAction:
              result.recommendedNextAction ??
              "re_authenticate_displaced_device",
            supportReference:
              result.supportReference ?? "AUTH-SESSION-REPLACED",
          }
        : null,
    );
    setProfileNotice(null);
    setSubmissionError(null);
    setMfaChallengeId(null);
    setMfaError(null);
    setSuccessState({
      accountId: result.accountId,
      username: result.username,
      sessionId: result.sessionId,
    });
    onSessionActivated?.({
      accountId: result.accountId,
      playerType: "registered_user",
      sessionId: result.sessionId,
      ...(result.rememberMeToken
        ? { rememberMeToken: result.rememberMeToken }
        : {}),
      username: result.username,
    });
  }

  async function handleLogin(payload: LoginCredentialsPayload) {
    setIsSubmitting(true);
    setSubmissionError(null);
    setProfileNotice(null);

    try {
      const result = await login(payload);

      startTransition(() => {
        if (result.kind === "success") {
          applySuccess(result);
          return;
        }

        if (result.kind === "mfa_required") {
          setMfaChallengeId(result.mfaChallengeId);
          setMfaError(null);
          return;
        }

        if (result.kind === "profile_unavailable") {
          onStatusNotice?.(result.message);
          setProfileNotice({
            message: result.message,
            missingRequiredGroups: result.missingRequiredGroups ?? [],
          });
          return;
        }

        setSubmissionError(result.message);
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleMfaSubmit(
    activeChallengeId: string,
    oneTimeCode: string,
  ) {
    setIsSubmitting(true);
    setMfaError(null);

    try {
      const result = await verifyMfa({
        mfaChallengeId: activeChallengeId,
        oneTimeCode,
      });

      startTransition(() => {
        if (result.kind === "success") {
          applySuccess(result);
          return;
        }

        if (result.kind === "profile_unavailable") {
          onStatusNotice?.(result.message);
          setMfaChallengeId(null);
          setProfileNotice({
            message: result.message,
            missingRequiredGroups: result.missingRequiredGroups ?? [],
          });
          return;
        }

        if (result.kind === "mfa_invalid") {
          setMfaError(result.message);
          return;
        }

        if (result.kind === "mfa_required") {
          setMfaChallengeId(result.mfaChallengeId);
          setMfaError(null);
          return;
        }

        setMfaChallengeId(null);
        setSubmissionError(result.message);
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleLogout(sessionId: string) {
    await logout(sessionId);
    startTransition(() => {
      setSuccessState(null);
      setConcurrentNotice(null);
      setSubmissionError("You have been logged out.");
    });
    onSessionCleared?.();
  }

  return (
    <section>
      <h1>Secure Login</h1>
      <p>
        Sign in to restore your saved progress, rating, and registered-player
        access.
      </p>

      {successState ? (
        <div>
          <h2>Session Active</h2>
          <p>Signed in as: {successState.username}</p>
          <button
            onClick={() => void handleLogout(successState.sessionId)}
            type="button"
          >
            Log Out
          </button>
        </div>
      ) : mfaChallengeId ? (
        <MfaChallengeForm
          errorMessage={mfaError}
          isSubmitting={isSubmitting}
          onSubmit={(oneTimeCode) =>
            handleMfaSubmit(mfaChallengeId, oneTimeCode)
          }
        />
      ) : (
        <LoginForm
          isSubmitting={isSubmitting}
          onSubmit={handleLogin}
          submissionError={submissionError}
        />
      )}

      {concurrentNotice ? (
        <ConcurrentSessionNotice
          displacedSessionAt={concurrentNotice.displacedSessionAt}
          recommendedNextAction={concurrentNotice.recommendedNextAction}
          supportReference={concurrentNotice.supportReference}
        />
      ) : null}
      {profileNotice ? (
        <ProfileRetryNotice
          message={profileNotice.message}
          missingRequiredGroups={profileNotice.missingRequiredGroups}
        />
      ) : null}
    </section>
  );
}
