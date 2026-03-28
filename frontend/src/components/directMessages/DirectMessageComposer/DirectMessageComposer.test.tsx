/* Purpose: Verify the UC-24 composer validates draft input and preserves drafts on retry-safe failures. */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DirectMessageComposer } from './DirectMessageComposer';

describe('DirectMessageComposer', () => {
  it('blocks empty drafts and clears the composer after a successful send', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn().mockResolvedValue({
      clearComposer: true
    });

    render(<DirectMessageComposer onSend={onSend} />);

    await user.click(screen.getByRole('button', { name: /^send$/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/cannot be empty/i);

    await user.type(screen.getByLabelText(/message/i), 'hello there');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => {
      expect(onSend).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByLabelText(/message/i)).toHaveValue('');
  });

  it('rejects drafts that exceed the message-length cap before sending', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();

    render(<DirectMessageComposer onSend={onSend} />);

    fireEvent.change(screen.getByLabelText(/message/i), {
      target: {
        value: 'x'.repeat(501)
      }
    });
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/maximum 500 characters/i);
    expect(onSend).not.toHaveBeenCalled();
  });

  it('preserves the draft after a retry-safe failure result and thrown send error', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn()
      .mockResolvedValueOnce({
        clearComposer: false
      })
      .mockRejectedValueOnce(new Error('offline'));

    render(<DirectMessageComposer onSend={onSend} />);

    await user.type(screen.getByLabelText(/message/i), 'keep me');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => {
      expect(onSend).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByLabelText(/message/i)).toHaveValue('keep me');

    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/unavailable right now/i);
    });
    expect(screen.getByLabelText(/message/i)).toHaveValue('keep me');
  });
});
