/* Purpose: Verify ResyncBanner renders idle/resyncing/failed states and optional retry behavior. */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ResyncBanner } from './ResyncBanner';

describe('ResyncBanner', () => {
  it('renders nothing when resync state is idle', () => {
    const { container } = render(<ResyncBanner resyncState="idle" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders progress copy while resyncing is in progress', () => {
    render(<ResyncBanner resyncState="resyncing" />);

    expect(screen.getByTestId('resync-banner')).toHaveTextContent(/resyncing turn state/i);
  });

  it('renders failure copy and invokes retry when a callback exists', () => {
    const onRetry = vi.fn();
    render(
      <ResyncBanner
        errorMessage="Snapshot request failed."
        onRetry={onRetry}
        resyncState="failed"
      />
    );

    expect(screen.getByTestId('resync-banner')).toHaveTextContent(/snapshot request failed/i);
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('falls back to default failure copy and omits retry when no callback is provided', () => {
    render(<ResyncBanner resyncState="failed" />);

    expect(screen.getByTestId('resync-banner')).toHaveTextContent(/turn state sync failed/i);
    expect(screen.queryByRole('button', { name: /retry/i })).not.toBeInTheDocument();
  });
});
