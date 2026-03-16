/* Purpose: Collect, validate, and submit pre-match lobby-chat messages with blocked-state guidance. */
import React, { useState } from 'react';

type LobbyChatComposerPermission = 'allowed' | 'banned' | 'muted';

function createClientMessageId() {
  return `chat-${Date.now()}`;
}

function getStatusMessage({
  cooldownEndsAt,
  isLocked,
  permissionState
}: {
  cooldownEndsAt?: string | null;
  isLocked: boolean;
  permissionState: LobbyChatComposerPermission;
}) {
  if (isLocked) {
    return 'Lobby chat is locked for this match.';
  }

  if (permissionState === 'banned') {
    return 'You are banned from lobby chat.';
  }

  if (permissionState === 'muted') {
    return 'You are muted and cannot send lobby messages.';
  }

  if (cooldownEndsAt) {
    return `Cooldown active until ${new Date(cooldownEndsAt).toLocaleTimeString()}.`;
  }

  return null;
}

export interface LobbyChatComposerProps {
  cooldownEndsAt?: string | null;
  errorMessage?: string | null;
  isLocked?: boolean;
  isSending?: boolean;
  onSend?: (payload: {
    clientMessageId: string;
    content: string;
  }) => Promise<{ clearComposer?: boolean } | void> | { clearComposer?: boolean } | void;
  permissionState?: LobbyChatComposerPermission;
}

/**
 * Render the lobby-chat composer and enforce the local validation rules documented in UC-23.
 */
export function LobbyChatComposer({
  cooldownEndsAt = null,
  errorMessage = null,
  isLocked = false,
  isSending = false,
  onSend,
  permissionState = 'allowed'
}: LobbyChatComposerProps) {
  const [draft, setDraft] = useState('');
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const statusMessage = getStatusMessage({
    cooldownEndsAt,
    isLocked,
    permissionState
  });
  const isBlocked = isLocked || permissionState !== 'allowed';

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedDraft = draft.trim();

    if (isBlocked || !onSend) {
      return;
    }

    if (normalizedDraft.length === 0) {
      setValidationMessage('Message cannot be empty.');
      return;
    }

    if (normalizedDraft.length > 500) {
      setValidationMessage('Message is too long. Maximum 500 characters.');
      return;
    }

    setValidationMessage(null);
    const result = await onSend({
      clientMessageId: createClientMessageId(),
      content: normalizedDraft
    });
    if (result?.clearComposer !== false) {
      setDraft('');
    }
  }

  return (
    <section className="lobby-chat-composer">
      <h3>Send a message</h3>
      {statusMessage ? <p role="status">{statusMessage}</p> : null}
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}
      {validationMessage ? <p role="alert">{validationMessage}</p> : null}
      <form className="lobby-chat-composer__form" onSubmit={(event) => void handleSubmit(event)}>
        <label htmlFor="lobby-chat-draft">Message</label>
        <textarea
          className="lobby-chat-composer__textarea"
          disabled={isBlocked || isSending}
          id="lobby-chat-draft"
          maxLength={500}
          onChange={(event) => {
            setDraft(event.target.value);
            if (validationMessage) {
              setValidationMessage(null);
            }
          }}
          placeholder="Say hello before the puck drops."
          value={draft}
        />
        <div className="lobby-chat-composer__meta">
          <span>{draft.trim().length}/500</span>
          <button disabled={isBlocked || isSending} type="submit">
            {isSending ? 'Sending...' : 'Send'}
          </button>
        </div>
      </form>
    </section>
  );
}
