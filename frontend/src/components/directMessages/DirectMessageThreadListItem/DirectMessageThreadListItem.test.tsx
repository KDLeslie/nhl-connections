/* Purpose: Verify the UC-24 thread list item renders open and reopen affordances. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DirectMessageThreadListItem } from './DirectMessageThreadListItem';

describe('DirectMessageThreadListItem', () => {
  it('renders the preview metadata and opens the selected thread', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();

    render(
      <DirectMessageThreadListItem
        friendName="Casey"
        isSelected
        lastMessagePreview="Meet in the lobby?"
        onOpen={onOpen}
        statusLabel="Online now."
      />
    );

    expect(screen.getByText('Casey')).toBeInTheDocument();
    expect(screen.getByText('Online now.')).toBeInTheDocument();
    expect(screen.getByText('Meet in the lobby?')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /open casey/i }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('renders the reopen affordance for hidden threads', () => {
    render(
      <DirectMessageThreadListItem
        friendName="Morgan"
        isHidden
      />
    );

    expect(screen.getByText(/hidden locally/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reopen morgan/i })).toBeInTheDocument();
  });

  it('falls back to the default ready state when no status label is provided', async () => {
    const user = userEvent.setup();

    render(<DirectMessageThreadListItem friendName="Riley" />);

    expect(screen.getByText(/ready to chat/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /open riley/i }));
  });
});
