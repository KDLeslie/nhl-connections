/* Purpose: Verify turnGuessApi maps accepted, rejected, and rate-limited server responses. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { submitTurnGuess } from './turnGuessApi';

describe('turnGuessApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps accepted, rejected, and rate-limited responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            attemptId: 'attempt-1',
            reason: null,
            serverTimestamp: '2026-03-20T18:00:00.000Z',
            status: 'accepted',
            warningType: null
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            attemptId: 'attempt-2',
            reason: 'Invalid teammate.',
            serverTimestamp: '2026-03-20T18:00:01.000Z',
            status: 'rejected',
            warningType: 'repeat_invalid_guess'
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            attemptId: 'attempt-3',
            cooldownUntil: '2026-03-20T18:00:04.000Z',
            message: 'Too many guesses.',
            serverTimestamp: '2026-03-20T18:00:02.000Z',
            status: 'rate_limited'
          }),
          { status: 429 }
        )
      );

    await expect(
      submitTurnGuess(
        'match-1',
        'turn-1',
        {
          inputText: 'Leon Draisaitl'
        },
        {
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      )
    ).resolves.toMatchObject({
      kind: 'accepted',
      status: 'accepted'
    });

    await expect(
      submitTurnGuess(
        'match-1',
        'turn-1',
        {
          inputText: 'Invalid Name'
        },
        {
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      )
    ).resolves.toMatchObject({
      kind: 'rejected',
      warningType: 'repeat_invalid_guess'
    });

    await expect(
      submitTurnGuess(
        'match-1',
        'turn-1',
        {
          inputText: 'Spam'
        },
        {
          guestSessionId: 'guest-1',
          participantId: 'participant-guest',
          playerType: 'guest_user'
        }
      )
    ).resolves.toMatchObject({
      cooldownUntil: '2026-03-20T18:00:04.000Z',
      kind: 'rate_limited'
    });
  });

  it('falls back to default rejected and rate-limit values when fields are missing', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 409 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 429 }));

    await expect(
      submitTurnGuess(
        'match-1',
        'turn-1',
        {
          inputText: 'Unknown'
        },
        {
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      )
    ).resolves.toEqual({
      attemptId: 'turn-attempt-unknown',
      kind: 'rejected',
      reason: 'Submission rejected.',
      serverTimestamp: '1970-01-01T00:00:00.000Z',
      status: 'rejected',
      warningType: null
    });

    await expect(
      submitTurnGuess(
        'match-1',
        'turn-1',
        {
          inputText: 'Spam'
        },
        {
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      )
    ).resolves.toEqual({
      attemptId: 'turn-attempt-unknown',
      cooldownUntil: '1970-01-01T00:00:00.000Z',
      kind: 'rate_limited',
      message: 'Too many guesses in a short time. Please wait for cooldown before retrying.',
      serverTimestamp: '1970-01-01T00:00:00.000Z',
      status: 'rate_limited'
    });
  });
});
