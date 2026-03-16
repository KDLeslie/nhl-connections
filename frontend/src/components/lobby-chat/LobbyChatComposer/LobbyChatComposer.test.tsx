/* Purpose: Verify the lobby-chat composer validates draft input and reflects blocked states. */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LobbyChatComposer } from './LobbyChatComposer';

describe('LobbyChatComposer', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates blank drafts and clears the composer after a successful send', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const user = userEvent.setup();
    const onSend = vi.fn().mockResolvedValue(undefined);

    render(<LobbyChatComposer onSend={onSend} />);

    await user.click(screen.getByRole('button', { name: /^send$/i }));
    expect(screen.getByRole('alert')).toHaveTextContent('Message cannot be empty.');

    await user.type(screen.getByLabelText(/message/i), '  hello lobby  ');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => {
      expect(onSend).toHaveBeenCalledWith({
        clientMessageId: 'chat-1234',
        content: 'hello lobby'
      });
    });
    expect(screen.getByLabelText(/message/i)).toHaveValue('');
  });

  it('keeps the draft when the send handler requests it and enforces the max-length branch', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn().mockResolvedValue({
      clearComposer: false
    });

    render(<LobbyChatComposer onSend={onSend} />);
    fireEvent.change(screen.getByLabelText(/message/i), {
      target: {
        value: 'x'.repeat(501)
      }
    });
    await user.click(screen.getByRole('button', { name: /^send$/i }));
    expect(screen.getByRole('alert')).toHaveTextContent('Message is too long. Maximum 500 characters.');

    fireEvent.change(screen.getByLabelText(/message/i), {
      target: {
        value: 'queued draft'
      }
    });
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => {
      expect(onSend).toHaveBeenCalled();
    });
    expect(screen.getByLabelText(/message/i)).toHaveValue('queued draft');
  });

  it('renders cooldown, muted, banned, locked, and sending states', () => {
    const { rerender } = render(
      <LobbyChatComposer cooldownEndsAt="2026-03-16T18:00:15.000Z" />
    );

    expect(screen.getByRole('status')).toHaveTextContent(/cooldown active/i);

    rerender(<LobbyChatComposer permissionState="muted" />);
    expect(screen.getByRole('status')).toHaveTextContent(/muted/i);
    expect(screen.getByRole('button', { name: /^send$/i })).toBeDisabled();

    rerender(<LobbyChatComposer permissionState="banned" />);
    expect(screen.getByRole('status')).toHaveTextContent(/banned/i);

    rerender(<LobbyChatComposer isLocked />);
    expect(screen.getByRole('status')).toHaveTextContent(/locked/i);

    rerender(<LobbyChatComposer isSending />);
    expect(screen.getByRole('button', { name: /sending/i })).toBeDisabled();
  });

  it('returns early when no send handler is available', async () => {
    const user = userEvent.setup();

    render(<LobbyChatComposer />);
    await user.type(screen.getByLabelText(/message/i), 'no handler');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    expect(screen.getByLabelText(/message/i)).toHaveValue('no handler');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
