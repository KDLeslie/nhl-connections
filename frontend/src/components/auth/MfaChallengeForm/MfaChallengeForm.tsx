/* Purpose: Collect one-time codes for pending MFA challenges while preserving retry state. */
import React, { FormEvent, useState } from 'react';

export interface MfaChallengeFormProps {
  errorMessage?: string | null;
  isSubmitting?: boolean;
  onSubmit: (oneTimeCode: string) => Promise<void> | void;
}

/**
 * Render the MFA challenge form.
 */
export function MfaChallengeForm({
  errorMessage = null,
  isSubmitting = false,
  onSubmit
}: MfaChallengeFormProps) {
  const [oneTimeCode, setOneTimeCode] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSubmit(oneTimeCode);
  }

  return (
    <form onSubmit={handleSubmit}>
      <div>
        <label htmlFor="mfa-one-time-code">Authenticator Code</label>
        <input
          id="mfa-one-time-code"
          onChange={(event) => {
            setOneTimeCode(event.target.value);
          }}
          value={oneTimeCode}
        />
      </div>
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}
      <button disabled={isSubmitting} type="submit">
        {isSubmitting ? 'Verifying...' : 'Verify Code'}
      </button>
    </form>
  );
}
