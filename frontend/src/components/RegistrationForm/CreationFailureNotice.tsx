/* Purpose: Show retryable system-failure messaging when account creation could not complete. */
import React from 'react';

export interface CreationFailureNoticeProps {
  message?: string;
}

/**
 * Present a safe, retry-oriented failure notice for backend creation errors.
 */
export function CreationFailureNotice({ message }: CreationFailureNoticeProps) {
  return (
    <p role="alert">
      {message ?? 'Account creation failed. Please try again once the system recovers.'}
    </p>
  );
}
