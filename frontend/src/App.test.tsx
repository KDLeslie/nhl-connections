/* Purpose: Verify the runnable frontend app renders the guest, registration, and login shell. */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('renders the guest entry, registration, and login demo shell', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /guest play, optional accounts, and secure login/i
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/backend on port 3100/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /play as guest/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: /create optional account/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /^secure login$/i })).toBeInTheDocument();
  });
});
