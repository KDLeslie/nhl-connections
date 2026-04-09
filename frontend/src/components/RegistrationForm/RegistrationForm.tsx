/* Purpose: Collect registration input and render field, throttle, and system-failure feedback. */
import React, { FormEvent, useState } from 'react';
import type { FieldError, RegistrationPayload } from '../../services/registrationService';
import {
  createMfaTotpSetup,
  type MfaTotpSetup
} from '../../services/mfaSetupService';
import { CreationFailureNotice } from './CreationFailureNotice';
import { ThrottleNotice } from './ThrottleNotice';

export interface RegistrationFormProps {
  creationFailureMessage?: string | null;
  fieldErrors?: FieldError[];
  isSubmitting?: boolean;
  onSubmit: (payload: RegistrationPayload) => Promise<void> | void;
  requestMfaSetup?: (payload: {
    email?: string;
    username?: string;
  }) => Promise<MfaTotpSetup>;
  submissionError?: string | null;
  throttleState?: {
    retryAfterHuman?: string;
    retryAfterSeconds?: number;
  } | null;
}

type RegistrationFormValues = Omit<
  RegistrationPayload,
  'mfaCode' | 'mfaEnabled' | 'mfaSetupId'
> & {
  mfaCode: string;
  mfaEnabled: boolean;
};

/**
 * Render the registration form while preserving player-entered values across retries.
 */
export function RegistrationForm({
  creationFailureMessage = null,
  fieldErrors = [],
  isSubmitting = false,
  onSubmit,
  requestMfaSetup = createMfaTotpSetup,
  submissionError = null,
  throttleState = null
}: RegistrationFormProps) {
  const [isPreparingMfa, setIsPreparingMfa] = useState(false);
  const [mfaSetup, setMfaSetup] = useState<MfaTotpSetup | null>(null);
  const [mfaSetupError, setMfaSetupError] = useState<string | null>(null);
  const [values, setValues] = useState<RegistrationFormValues>({
    email: '',
    mfaCode: '',
    mfaEnabled: false,
    password: '',
    username: ''
  });

  const fieldErrorMap = new Map(fieldErrors.map((fieldError) => [fieldError.field, fieldError.message]));

  async function handleMfaSetupRequest() {
    setIsPreparingMfa(true);
    setMfaSetupError(null);

    try {
      const nextSetup = await requestMfaSetup({
        email: values.email,
        username: values.username
      });
      setMfaSetup(nextSetup);
    } catch {
      setMfaSetup(null);
      setMfaSetupError('We could not prepare MFA setup right now. Please try again.');
    } finally {
      setIsPreparingMfa(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSubmit({
      ...values,
      mfaSetupId: mfaSetup?.setupId ?? ''
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <div>
        <label htmlFor="username">Username</label>
        <input
          id="username"
          name="username"
          onChange={(event) => {
            setValues((currentValues) => ({
              ...currentValues,
              username: event.target.value
            }));
          }}
          value={values.username}
        />
        {fieldErrorMap.has('username') ? <p role="alert">{fieldErrorMap.get('username')}</p> : null}
      </div>

      <div>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          onChange={(event) => {
            setValues((currentValues) => ({
              ...currentValues,
              email: event.target.value
            }));
          }}
          type="email"
          value={values.email}
        />
        {fieldErrorMap.has('email') ? <p role="alert">{fieldErrorMap.get('email')}</p> : null}
      </div>

      <div>
        <label htmlFor="mfa-enabled">Enable MFA on this account</label>
        <input
          checked={values.mfaEnabled === true}
          id="mfa-enabled"
          name="mfaEnabled"
          onChange={async (event) => {
            const nextEnabled = event.target.checked;
            setValues((currentValues) => ({
              ...currentValues,
              mfaCode: nextEnabled ? currentValues.mfaCode : '',
              mfaEnabled: nextEnabled
            }));
            if (!nextEnabled) {
              setMfaSetup(null);
              setMfaSetupError(null);
              return;
            }

            await handleMfaSetupRequest();
          }}
          type="checkbox"
        />
      </div>

      {values.mfaEnabled ? (
        <div>
          <p>
            Scan the authenticator setup below, then enter the current 6-digit code to confirm
            MFA during registration.
          </p>
          {isPreparingMfa ? <p>Preparing authenticator setup...</p> : null}
          {mfaSetup ? (
            <div>
              {mfaSetup.qrCodeSvg ? (
                <div
                  aria-label="Authenticator QR code"
                  dangerouslySetInnerHTML={{ __html: mfaSetup.qrCodeSvg }}
                />
              ) : (
                <p>QR code preview is unavailable, but manual entry is ready below.</p>
              )}
              <p>Issuer: {mfaSetup.issuer}</p>
              <p>Account label: {mfaSetup.accountName}</p>
              <p>Manual entry key: {mfaSetup.manualEntryKey}</p>
              <button
                onClick={() => {
                  void handleMfaSetupRequest();
                }}
                type="button"
              >
                Refresh MFA Setup
              </button>
            </div>
          ) : null}
          {mfaSetupError ? <p role="alert">{mfaSetupError}</p> : null}
          {fieldErrorMap.has('mfaSetupId') ? (
            <p role="alert">{fieldErrorMap.get('mfaSetupId')}</p>
          ) : null}

          <label htmlFor="mfa-code">Authenticator Code (6 digits)</label>
          <input
            id="mfa-code"
            inputMode="numeric"
            maxLength={6}
            name="mfaCode"
            onChange={(event) => {
              setValues((currentValues) => ({
                ...currentValues,
                mfaCode: event.target.value
              }));
            }}
            value={values.mfaCode}
          />
          {fieldErrorMap.has('mfaCode') ? <p role="alert">{fieldErrorMap.get('mfaCode')}</p> : null}
        </div>
      ) : null}

      <div>
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          onChange={(event) => {
            setValues((currentValues) => ({
              ...currentValues,
              password: event.target.value
            }));
          }}
          type="password"
          value={values.password}
        />
        {fieldErrorMap.has('password') ? <p role="alert">{fieldErrorMap.get('password')}</p> : null}
      </div>

      {submissionError ? <p role="alert">{submissionError}</p> : null}
      {throttleState ? (
        <ThrottleNotice
          retryAfterHuman={throttleState.retryAfterHuman}
          retryAfterSeconds={throttleState.retryAfterSeconds}
        />
      ) : null}
      {creationFailureMessage ? <CreationFailureNotice message={creationFailureMessage} /> : null}

      <button disabled={isSubmitting} type="submit">
        {isSubmitting ? 'Creating Account...' : 'Create Account'}
      </button>
    </form>
  );
}
