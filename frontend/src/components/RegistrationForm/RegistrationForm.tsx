/* Purpose: Collect registration input and render field, throttle, and system-failure feedback. */
import React, { FormEvent, useState } from 'react';
import type { FieldError, RegistrationPayload } from '../../services/registrationService';
import { CreationFailureNotice } from './CreationFailureNotice';
import { ThrottleNotice } from './ThrottleNotice';

export interface RegistrationFormProps {
  creationFailureMessage?: string | null;
  fieldErrors?: FieldError[];
  isSubmitting?: boolean;
  onSubmit: (payload: RegistrationPayload) => Promise<void> | void;
  submissionError?: string | null;
  throttleState?: {
    retryAfterHuman?: string;
    retryAfterSeconds?: number;
  } | null;
}

type RegistrationFormValues = Omit<RegistrationPayload, 'mfaCode' | 'mfaEnabled'> & {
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
  submissionError = null,
  throttleState = null
}: RegistrationFormProps) {
  const [values, setValues] = useState<RegistrationFormValues>({
    email: '',
    mfaCode: '',
    mfaEnabled: false,
    password: '',
    username: ''
  });

  const fieldErrorMap = new Map(fieldErrors.map((fieldError) => [fieldError.field, fieldError.message]));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSubmit(values);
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
          onChange={(event) => {
            const nextEnabled = event.target.checked;
            setValues((currentValues) => ({
              ...currentValues,
              mfaCode: nextEnabled ? currentValues.mfaCode : '',
              mfaEnabled: nextEnabled
            }));
          }}
          type="checkbox"
        />
      </div>

      {values.mfaEnabled ? (
        <div>
          <label htmlFor="mfa-code">MFA One-Time Code (6 digits)</label>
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
