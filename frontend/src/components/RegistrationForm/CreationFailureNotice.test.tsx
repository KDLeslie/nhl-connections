/* Purpose: Verify retryable creation-failure messaging supports custom and default content. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CreationFailureNotice } from './CreationFailureNotice';

describe('CreationFailureNotice', () => {
  it('renders a custom failure message when provided', () => {
    render(<CreationFailureNotice message="Please retry in a moment." />);

    expect(screen.getByText('Please retry in a moment.')).toBeInTheDocument();
  });

  it('renders the default retry guidance when no custom message is provided', () => {
    render(<CreationFailureNotice />);

    expect(
      screen.getByText(/Account creation failed\. Please try again once the system recovers\./u)
    ).toBeInTheDocument();
  });
});
