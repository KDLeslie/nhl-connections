/* Purpose: Verify the runnable frontend app renders the registration shell and handoff copy. */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('renders the guest entry and registration demo shell', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { level: 1, name: /guest play and optional accounts/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/backend on port 3100/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /play as guest/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: /create optional account/i })
    ).toBeInTheDocument();
  });
});
