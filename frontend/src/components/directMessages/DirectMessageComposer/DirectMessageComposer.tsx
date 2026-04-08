/* Purpose: Collect, validate, and submit UC-24 direct-message drafts with retry-safe draft preservation. */
import React, { useState } from 'react';

function createClientMessageId() {
  return `dm-${Date.now()}`;
}

export interface DirectMessageComposerProps {
  disabled?: boolean;
  isSending?: boolean;
  onDraftChange?: (draft: string) => void;
  onSend: (payload: {
    clientMessageId: string;
    content: string;
  }) => Promise<{ clearComposer?: boolean } | void> | { clearComposer?: boolean } | void;
}

/**
 * Render the direct-message composer and enforce local draft validation.
 */
export function DirectMessageComposer({
  disabled = false,
  isSending = false,
  onDraftChange,
  onSend
}: DirectMessageComposerProps) {
  const [draft, setDraft] = useState('');
  const [validationMessage, setValidationMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedDraft = draft.trim();

    if (!normalizedDraft) {
      setValidationMessage('Message cannot be empty.');
      return;
    }

    if (normalizedDraft.length > 500) {
      setValidationMessage('Message is too long. Maximum 500 characters.');
      return;
    }

    try {
      const result = await onSend({
        clientMessageId: createClientMessageId(),
        content: normalizedDraft
      });
      setValidationMessage(null);
      if (result?.clearComposer !== false) {
        setDraft('');
        onDraftChange?.('');
      }
    } catch {
      setValidationMessage('Direct messages are unavailable right now.');
    }
  }

  return (
    <section className="direct-message-composer">
      <h4>Send message</h4>
      <form className="direct-message-composer__form" onSubmit={(event) => void handleSubmit(event)}>
        <label htmlFor="direct-message-draft">Message</label>
        <textarea
          className="direct-message-composer__textarea"
          disabled={disabled || isSending}
          id="direct-message-draft"
          onChange={(event) => {
            setDraft(event.target.value);
            onDraftChange?.(event.target.value);
          }}
          rows={4}
          value={draft}
        />
        <div className="direct-message-composer__meta">
          <span>{draft.length}/500</span>
          <button disabled={disabled || isSending} type="submit">
            {isSending ? 'Sending...' : 'Send'}
          </button>
        </div>
      </form>
      {validationMessage ? <p role="alert">{validationMessage}</p> : null}
    </section>
  );
}
