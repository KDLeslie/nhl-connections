/* Purpose: Render UC-07 guess input controls that support repeated submissions within the active turn timer. */
import React, { useMemo, useState } from 'react';
import type { TurnGuessResult } from '../../services/turnGuessApi';
import { TurnRateLimitNotice } from '../TurnRateLimitNotice/TurnRateLimitNotice';
import { TurnValidationFeedback } from '../TurnValidationFeedback/TurnValidationFeedback';

export interface TurnGuessInputProps {
  cooldownMessage?: string;
  disabled?: boolean;
  onGuessResult?: (result: TurnGuessResult) => void;
  onSubmitGuess: (inputText: string) => Promise<TurnGuessResult>;
}

function isCooldownActive(cooldownUntil: string | null) {
  if (!cooldownUntil) {
    return false;
  }

  return Date.parse(cooldownUntil) > Date.now();
}

/**
 * Render one guess input form that allows repeated submissions during an active timer.
 */
export function TurnGuessInput(props: TurnGuessInputProps) {
  const [inputText, setInputText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<TurnGuessResult | null>(null);
  const [cooldownUntil, setCooldownUntil] = useState<string | null>(null);

  const cooldownActive = isCooldownActive(cooldownUntil);
  const isDisabled = Boolean(props.disabled || isSubmitting || cooldownActive);
  const feedbackStatus = useMemo(() => {
    if (isSubmitting) {
      return 'validating' as const;
    }

    if (!lastResult) {
      return 'idle' as const;
    }

    if (lastResult.kind === 'accepted') {
      return 'accepted' as const;
    }

    return 'rejected' as const;
  }, [isSubmitting, lastResult]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedInput = inputText.trim();
    if (trimmedInput.length === 0 || isDisabled) {
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await props.onSubmitGuess(trimmedInput);
      setLastResult(result);
      props.onGuessResult?.(result);

      if (result.kind === 'accepted') {
        setCooldownUntil(null);
        setInputText('');
        return;
      }

      if (result.kind === 'rate_limited') {
        setCooldownUntil(result.cooldownUntil);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section>
      <form onSubmit={handleSubmit}>
        <label htmlFor="turn-guess-input-text">Player Name</label>
        <input
          aria-label="Player Name"
          data-testid="turn-guess-input-text"
          disabled={isDisabled}
          id="turn-guess-input-text"
          onChange={(event) => setInputText(event.target.value)}
          type="text"
          value={inputText}
        />
        <button
          data-testid="turn-guess-submit"
          disabled={isDisabled}
          type="submit"
        >
          Submit Guess
        </button>
      </form>
      <TurnRateLimitNotice
        cooldownUntil={cooldownUntil}
        message={props.cooldownMessage ?? 'Too many guesses in a short time.'}
      />
      <TurnValidationFeedback
        message={lastResult && lastResult.kind === 'rejected' ? lastResult.reason : null}
        status={feedbackStatus}
        warningType={lastResult && lastResult.kind === 'rejected' ? lastResult.warningType : null}
      />
    </section>
  );
}
