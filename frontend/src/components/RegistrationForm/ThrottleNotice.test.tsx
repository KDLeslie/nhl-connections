/* Purpose: Verify throttle messaging prefers human text and falls back to machine timing when needed. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ThrottleNotice } from './ThrottleNotice';

describe('ThrottleNotice', () => {
  it('renders the provided human-readable retry message', () => {
    render(
      <ThrottleNotice
        retryAfterHuman="Try again in 15 minutes 0 seconds."
        retryAfterSeconds={900}
      />
    );

    expect(screen.getByText(/15 minutes 0 seconds/u)).toBeInTheDocument();
  });

  it('falls back to seconds when no human-readable message is present', () => {
    render(<ThrottleNotice retryAfterSeconds={30} />);

    expect(screen.getByText(/Try again in 30 seconds/u)).toBeInTheDocument();
  });

  it('falls back to a generic retry message when no timing details are available', () => {
    render(<ThrottleNotice />);

    expect(screen.getByText(/Try again later/u)).toBeInTheDocument();
  });
});
