/* Purpose: Verify ValidationRetryStatus renders retrying, manual-retry, and recovered guidance. */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ValidationRetryStatus } from './ValidationRetryStatus';

describe('ValidationRetryStatus', () => {
  it('renders automatic retry copy while recovery is still in progress', () => {
    render(
      <ValidationRetryStatus
        retryStatus={{
          boundaryInclusiveMs: 30_000,
          manualRetryRequired: false,
          manualRetryStartsWhenElapsedMsGt: 30_000,
          retryWindowRemainingMs: 5_000,
          retryWindowRemainingSeconds: 5,
          submissionId: 'submission-1',
          validationStatus: 'retrying'
        }}
      />
    );

    expect(screen.getByTestId('validation-retry-status')).toHaveTextContent(/automatic retry/i);
  });

  it('renders a retry button for manual retry and invokes the handler', () => {
    const onRetryNow = vi.fn();

    render(
      <ValidationRetryStatus
        onRetryNow={onRetryNow}
        retryStatus={{
          boundaryInclusiveMs: 30_000,
          manualRetryRequired: true,
          manualRetryStartsWhenElapsedMsGt: 30_000,
          retryWindowRemainingMs: null,
          retryWindowRemainingSeconds: null,
          submissionId: 'submission-1',
          validationStatus: 'ready_for_manual_retry'
        }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /retry now/i }));
    expect(onRetryNow).toHaveBeenCalledTimes(1);
  });

  it('renders recovery copy once validation is available again', () => {
    render(
      <ValidationRetryStatus
        retryStatus={{
          boundaryInclusiveMs: 30_000,
          manualRetryRequired: false,
          manualRetryStartsWhenElapsedMsGt: 30_000,
          retryWindowRemainingMs: null,
          retryWindowRemainingSeconds: null,
          submissionId: 'submission-1',
          validationStatus: 'recovered'
        }}
      />
    );

    expect(screen.getByTestId('validation-retry-status')).toHaveTextContent(/validation recovered/i);
  });
});
