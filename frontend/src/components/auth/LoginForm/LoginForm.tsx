/* Purpose: Collect credential login input while preserving values across retries and validation states. */
import React, { FormEvent, useState } from 'react';
import type { LoginCredentialsPayload } from '../../../services/authClient';

export interface LoginFormProps {
  isSubmitting?: boolean;
  onSubmit: (payload: LoginCredentialsPayload) => Promise<void> | void;
  submissionError?: string | null;
}

/**
 * Render the login form with local field state and a remember-me option.
 */
export function LoginForm({
  isSubmitting = false,
  onSubmit,
  submissionError = null
}: LoginFormProps) {
  const [values, setValues] = useState<LoginCredentialsPayload>({
    email: '',
    password: '',
    rememberMe: false
  });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSubmit(values);
  }

  return (
    <form onSubmit={handleSubmit}>
      <div>
        <label htmlFor="login-email">Email</label>
        <input
          id="login-email"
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
      </div>

      <div>
        <label htmlFor="login-password">Password</label>
        <input
          id="login-password"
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
      </div>

      <label htmlFor="remember-me">
        <input
          checked={values.rememberMe}
          id="remember-me"
          onChange={(event) => {
            setValues((currentValues) => ({
              ...currentValues,
              rememberMe: event.target.checked
            }));
          }}
          type="checkbox"
        />
        Remember Me
      </label>

      {submissionError ? <p role="alert">{submissionError}</p> : null}

      <button disabled={isSubmitting} type="submit">
        {isSubmitting ? 'Signing In...' : 'Log In'}
      </button>
    </form>
  );
}
