/* Purpose: Verify profile retry messaging renders the missing completeness groups. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProfileRetryNotice } from './ProfileRetryNotice';

describe('ProfileRetryNotice', () => {
  it('renders the retry message and missing profile groups', () => {
    render(
      <ProfileRetryNotice
        message="Profile data is incomplete."
        missingRequiredGroups={['progress', 'elo']}
      />
    );

    expect(screen.getByText(/profile access delayed/i)).toBeInTheDocument();
    expect(screen.getByText(/profile data is incomplete/i)).toBeInTheDocument();
    expect(screen.getByText(/progress, elo/i)).toBeInTheDocument();
  });

  it('renders the fallback label when no groups are missing', () => {
    render(<ProfileRetryNotice message="All groups are available." missingRequiredGroups={[]} />);

    expect(screen.getByText(/missing groups: none/i)).toBeInTheDocument();
  });
});
