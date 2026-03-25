/* Purpose: Expose the UC-40 operational-signals review endpoint with filter support. */

/**
 * Create the operational-signals controller.
 * @param {{
 *   operationalSignalRepository: ReturnType<import('../../services/realtime/operationalSignalRepository.js').createOperationalSignalRepository>
 * }} options
 */
export function createGetOperationalSignalsController({
  operationalSignalRepository
}) {
  return {
    get(request, response, next) {
      try {
        const signals = operationalSignalRepository.listByMatch(request.params.matchId, {
          from: typeof request.query.from === 'string' ? request.query.from : null,
          participantId:
            typeof request.query.participantId === 'string' ? request.query.participantId : null,
          signalType:
            typeof request.query.signalType === 'string' ? request.query.signalType : null,
          to: typeof request.query.to === 'string' ? request.query.to : null
        });

        response.status(200).json({
          availableForPostMatchReview: true,
          matchId: request.params.matchId,
          signals
        });
      } catch (error) {
        next(error);
      }
    }
  };
}
