/* Purpose: Verify the UC-42 desync warning panel renders hidden and visible branches with threshold messaging. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DesyncWarningPanel } from './desync-warning-panel';

describe('DesyncWarningPanel', () => {
  it('renders nothing when no warning is present', () => {
    const { container } = render(<DesyncWarningPanel warning={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders warning and threshold policy copy when a warning is present', () => {
    render(
      <DesyncWarningPanel
        persistentDesyncThresholdMs={3000}
        warning="Stale synchronization update ignored."
      />
    );

    expect(screen.getByTestId('desync-warning-panel')).toHaveTextContent(/stale synchronization update ignored/i);
    expect(screen.getByTestId('desync-warning-panel')).toHaveTextContent(/3000 ms/i);
  });
});
