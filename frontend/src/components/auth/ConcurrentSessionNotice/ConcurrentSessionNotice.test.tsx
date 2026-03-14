/* Purpose: Verify concurrent-session replacement guidance renders the expected fields. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConcurrentSessionNotice } from './ConcurrentSessionNotice';

describe('ConcurrentSessionNotice', () => {
  it('renders the displacement time, next action, and support reference', () => {
    render(
      <ConcurrentSessionNotice
        displacedSessionAt="2026-03-14T12:00:00.000Z"
        recommendedNextAction="re_authenticate_displaced_device"
        supportReference="AUTH-SESSION-REPLACED"
      />
    );

    expect(screen.getByText(/previous session replaced/i)).toBeInTheDocument();
    expect(screen.getByText(/2026-03-14T12:00:00.000Z/i)).toBeInTheDocument();
    expect(screen.getByText(/re authenticate displaced device/i)).toBeInTheDocument();
    expect(screen.getByText(/AUTH-SESSION-REPLACED/i)).toBeInTheDocument();
  });
});
