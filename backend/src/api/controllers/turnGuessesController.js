/* Purpose: Handle UC-07 unlimited turn-guess requests with session-authenticated participant context. */
import { ApiError } from '../error-handler.js';

function validateTurnGuessInput(body) {
  const trimmedInputText =
    typeof body?.inputText === 'string' ? body.inputText.trim() : '';

  if (trimmedInputText.length === 0) {
    return {
      inputText: '',
      isValid: false
    };
  }

  return {
    inputText: trimmedInputText,
    isValid: true
  };
}

/**
 * Create the turn-guesses controller.
 * @param {{
 *   turnGuessService: ReturnType<import('../../services/turnGuessService.js').createTurnGuessService>
 * }} options
 */
export function createTurnGuessesController({ turnGuessService }) {
  return {
    async submit(request, response, next) {
      try {
        const validation = validateTurnGuessInput(request.body);
        if (!validation.isValid) {
          throw new ApiError({
            errorCode: 'invalid_turn_guess_input',
            message: 'Turn guess inputText is required.',
            status: 400
          });
        }

        const result = await turnGuessService.submitGuess({
          inputText: validation.inputText,
          matchId: request.params.matchId,
          playerId: request.matchParticipant.participantId,
          turnId: request.params.turnId
        });

        response.status(result.status).json(result.body);
      } catch (error) {
        next(error);
      }
    }
  };
}
