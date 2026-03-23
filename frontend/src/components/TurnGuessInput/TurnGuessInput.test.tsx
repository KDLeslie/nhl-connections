/* Purpose: Verify TurnGuessInput supports repeated submissions, accepted clears, and cooldown blocking behavior. */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { TurnGuessResult } from '../../services/turnGuessApi';
import { TurnGuessInput } from './TurnGuessInput';

describe('TurnGuessInput', () => {
  it('submits repeated invalid guesses and keeps input available for retries', async () => {
    const submitSpy = vi.fn()
      .mockResolvedValueOnce({
        attemptId: 'attempt-1',
        kind: 'rejected',
        reason: 'Invalid teammate.',
        serverTimestamp: '2026-03-20T18:00:00.000Z',
        status: 'rejected',
        warningType: null
      })
      .mockResolvedValueOnce({
        attemptId: 'attempt-2',
        kind: 'rejected',
        reason: 'Invalid teammate.',
        serverTimestamp: '2026-03-20T18:00:01.000Z',
        status: 'rejected',
        warningType: 'repeat_invalid_guess'
      });

    render(
      <TurnGuessInput onSubmitGuess={submitSpy} />
    );

    const input = screen.getByTestId('turn-guess-input-text');
    fireEvent.change(input, {
      target: {
        value: 'Matt Savoie'
      }
    });
    fireEvent.click(screen.getByTestId('turn-guess-submit'));
    await waitFor(() => {
      expect(screen.getByTestId('turn-validation-feedback')).toHaveTextContent(/invalid teammate/i);
    });

    fireEvent.click(screen.getByTestId('turn-guess-submit'));
    await waitFor(() => {
      expect(screen.getByTestId('turn-validation-feedback')).toHaveTextContent(/still invalid/i);
    });

    expect(submitSpy).toHaveBeenCalledTimes(2);
    expect(input).toHaveValue('Matt Savoie');
  });

  it('clears the input when a guess is accepted', async () => {
    const submitSpy = vi.fn().mockResolvedValue({
      attemptId: 'attempt-3',
      kind: 'accepted',
      reason: null,
      serverTimestamp: '2026-03-20T18:00:02.000Z',
      status: 'accepted',
      warningType: null
    });

    render(
      <TurnGuessInput onSubmitGuess={submitSpy} />
    );

    const input = screen.getByTestId('turn-guess-input-text');
    fireEvent.change(input, {
      target: {
        value: 'Leon Draisaitl'
      }
    });
    fireEvent.submit(screen.getByTestId('turn-guess-submit').closest('form') as HTMLFormElement);

    await waitFor(() => {
      expect(screen.getByTestId('turn-validation-feedback')).toHaveTextContent(/accepted/i);
    });
    expect(input).toHaveValue('');
  });

  it('shows validating state while pending and blocks resubmission during active cooldown', async () => {
    let resolveSubmission: (value: TurnGuessResult) => void = () => {};
    const submitSpy = vi.fn().mockImplementation(
      () =>
        new Promise<TurnGuessResult>((resolve) => {
          resolveSubmission = resolve;
        })
    );

    render(
      <TurnGuessInput
        onSubmitGuess={submitSpy}
      />
    );

    fireEvent.change(screen.getByTestId('turn-guess-input-text'), {
      target: {
        value: 'Spam'
      }
    });
    fireEvent.click(screen.getByTestId('turn-guess-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('turn-validation-feedback')).toHaveTextContent(/validating/i);
    });

    resolveSubmission({
      attemptId: 'attempt-4',
      cooldownUntil: '2999-01-01T00:00:00.000Z',
      kind: 'rate_limited',
      message: 'Too many guesses.',
      serverTimestamp: '2026-03-20T18:00:03.000Z',
      status: 'rate_limited'
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-rate-limit-notice')).toHaveTextContent(/cooldown:/i);
    });

    fireEvent.click(screen.getByTestId('turn-guess-submit'));
    expect(submitSpy).toHaveBeenCalledTimes(1);
  });

  it('does not submit for empty input and respects external disabled state', async () => {
    const submitSpy = vi.fn();
    const { rerender } = render(
      <TurnGuessInput onSubmitGuess={submitSpy} />
    );

    fireEvent.click(screen.getByTestId('turn-guess-submit'));
    expect(submitSpy).not.toHaveBeenCalled();

    rerender(
      <TurnGuessInput
        disabled
        onSubmitGuess={submitSpy}
      />
    );
    fireEvent.change(screen.getByTestId('turn-guess-input-text'), {
      target: {
        value: 'Leon Draisaitl'
      }
    });
    fireEvent.click(screen.getByTestId('turn-guess-submit'));
    expect(submitSpy).not.toHaveBeenCalled();
  });

  it('invokes onGuessResult when provided', async () => {
    const result = {
      attemptId: 'attempt-5',
      kind: 'accepted' as const,
      reason: null,
      serverTimestamp: '2026-03-20T18:00:04.000Z',
      status: 'accepted' as const,
      warningType: null
    };
    const submitSpy = vi.fn().mockResolvedValue(result);
    const onGuessResult = vi.fn();

    render(
      <TurnGuessInput
        onGuessResult={onGuessResult}
        onSubmitGuess={submitSpy}
      />
    );

    fireEvent.change(screen.getByTestId('turn-guess-input-text'), {
      target: {
        value: 'Connor McDavid'
      }
    });
    fireEvent.click(screen.getByTestId('turn-guess-submit'));

    await waitFor(() => {
      expect(onGuessResult).toHaveBeenCalledWith(result);
    });
  });
});
