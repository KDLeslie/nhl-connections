/* Purpose: Verify UC-46 reconnect status notice rendering. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ReconnectStatusNotice } from './ReconnectStatusNotice';
import type { ReconnectPhase } from '../../state/reconnectLifecycleState';

describe('ReconnectStatusNotice', () => {
  it('renders nothing when reconnect lifecycle is idle or in sync', () => {
    const { container, rerender } = render(
      <ReconnectStatusNotice phase="idle" message={null} />
    );
    expect(container).toBeEmptyDOMElement();

    rerender(<ReconnectStatusNotice phase="in_sync" message={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders reconnecting/resyncing notices and rejection message', () => {
    const { rerender } = render(<ReconnectStatusNotice phase="reconnecting" />);
    expect(screen.getByTestId('reconnect-status-notice')).toHaveTextContent(/reconnecting/i);

    rerender(<ReconnectStatusNotice phase="resyncing" />);
    expect(screen.getByTestId('reconnect-status-notice')).toHaveTextContent(/resynchronizing/i);

    rerender(<ReconnectStatusNotice phase="rejected_identity_mismatch" />);
    expect(screen.getByTestId('reconnect-status-notice')).toHaveTextContent(/identity mismatch/i);

    rerender(
      <ReconnectStatusNotice
        phase="rejected_identity_mismatch"
        message="Reconnect rejected: identity mismatch."
      />
    );
    expect(screen.getByTestId('reconnect-status-notice')).toHaveTextContent(/identity mismatch/i);

    rerender(<ReconnectStatusNotice phase="rejected_match_not_active" />);
    expect(screen.getByTestId('reconnect-status-notice')).toHaveTextContent(/no longer active/i);

    rerender(<ReconnectStatusNotice phase="rejected_timer_expired" />);
    expect(screen.getByTestId('reconnect-status-notice')).toHaveTextContent(/timer expired/i);

    rerender(<ReconnectStatusNotice phase={'unknown' as ReconnectPhase} message={null} />);
    expect(screen.queryByTestId('reconnect-status-notice')).not.toBeInTheDocument();
  });
});
