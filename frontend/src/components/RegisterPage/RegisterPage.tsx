/* Purpose: Coordinate the registration UI flow and transition the player into an active account state. */
import React, { startTransition, useState } from 'react';
import {
  registerPlayer,
  type FieldError,
  type RegistrationPayload,
  type RegistrationResult,
  type RegistrationSuccessResult
} from '../../services/registrationService';
import { RegistrationForm } from '../RegistrationForm/RegistrationForm';

export interface RegisterPageProps {
  onRegistered?: (result: RegistrationSuccessResult) => void;
  submitRegistration?: (payload: RegistrationPayload) => Promise<RegistrationResult>;
}

/**
 * Render the registration page and map backend outcomes into player-facing UI states.
 */
export function RegisterPage({
  onRegistered,
  submitRegistration = registerPlayer
}: RegisterPageProps) {
  const [creationFailureMessage, setCreationFailureMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldError[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [successState, setSuccessState] = useState<RegistrationSuccessResult | null>(null);
  const [throttleState, setThrottleState] = useState<{
    retryAfterHuman?: string;
    retryAfterSeconds?: number;
  } | null>(null);

  async function handleSubmit(payload: RegistrationPayload) {
    setIsSubmitting(true);
    setCreationFailureMessage(null);
    setFieldErrors([]);
    setSubmissionError(null);
    setThrottleState(null);

    try {
      const result = await submitRegistration(payload);

      startTransition(() => {
        if (result.kind === 'success') {
          setSuccessState(result);
          onRegistered?.(result);
          return;
        }

        if (result.kind === 'validation_error') {
          setFieldErrors(result.fieldErrors);
          setSubmissionError(result.message);
          return;
        }

        if (result.kind === 'throttled') {
          setThrottleState({
            retryAfterHuman: result.retryAfterHuman,
            retryAfterSeconds: result.retryAfterSeconds
          });
          setSubmissionError(result.message);
          return;
        }

        setCreationFailureMessage(result.message);
      });
    } catch {
      startTransition(() => {
        setCreationFailureMessage('We could not complete registration. Please try again.');
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (successState) {
    return (
      <section>
        <h1>Account Ready</h1>
        <p>{successState.message}</p>
        <p>Role: {successState.role}</p>
        <p>Status: {successState.status}</p>
        <p>Match history tracking is active.</p>
      </section>
    );
  }

  return (
    <section>
      <h1>Create Optional Account</h1>
      <p>Register to keep your ELO rating and match history over time.</p>
      <RegistrationForm
        creationFailureMessage={creationFailureMessage}
        fieldErrors={fieldErrors}
        isSubmitting={isSubmitting}
        onSubmit={handleSubmit}
        submissionError={submissionError}
        throttleState={throttleState}
      />
    </section>
  );
}
