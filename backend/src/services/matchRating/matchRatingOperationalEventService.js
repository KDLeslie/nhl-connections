/* Purpose: Emit secret-safe operational events for UC-26 rating workflow holds and retries. */

const SECRET_FIELD_PATTERN = /(secret|token|password|hash|credential|cookie)/i;

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function sanitizeMetadata(value) {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeMetadata(item));
  }

  if (isObject(value)) {
    return Object.entries(value).reduce((clean, [key, entryValue]) => {
      if (SECRET_FIELD_PATTERN.test(key)) {
        return clean;
      }

      clean[key] = sanitizeMetadata(entryValue);
      return clean;
    }, {});
  }

  return value;
}

/**
 * Create the match rating operational event service.
 * @param {{
 *   clock: { now: () => Date },
 *   operationalEventModel: ReturnType<import('../../models/matchRating/matchRatingOperationalEventModel.js').createMatchRatingOperationalEventModel>
 * }} options
 */
export function createMatchRatingOperationalEventService({
  clock,
  operationalEventModel
}) {
  return {
    listEvents() {
      return operationalEventModel.list();
    },
    recordEvent({
      correlationProcessingRequestId,
      eventType,
      matchId,
      metadata = {},
      participantAccountId = null
    }) {
      return operationalEventModel.create({
        correlationProcessingRequestId,
        eventType,
        matchId,
        metadata: sanitizeMetadata(metadata),
        occurredAt: clock.now().toISOString(),
        participantAccountId
      });
    }
  };
}
