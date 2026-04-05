/* Purpose: Provide UC-46 disconnect diagnostics summaries for review access. */

/**
 * Create disconnect diagnostics controller.
 * @param {{
 *   disconnectDiagnosticsRecorder: ReturnType<import('../services/telemetry/disconnectDiagnosticsRecorder.js').createDisconnectDiagnosticsRecorder>
 * }} options
 */
export function createDisconnectDiagnosticsController({ disconnectDiagnosticsRecorder }) {
  return {
    get(request, response, next) {
      try {
        const summary = disconnectDiagnosticsRecorder.summarize(request.params.matchId);
        response.status(200).json(summary);
      } catch (error) {
        next(error);
      }
    }
  };
}
