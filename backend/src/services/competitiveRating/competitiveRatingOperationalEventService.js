/* Purpose: Emit secret-safe operational events for UC-25 outage and duplicate-init evidence. */

const SECRET_FIELD_PATTERN = /(secret|token|password|hash|credential|cookie)/i;

/**
 * Return true when a value is a plain object.
 * @param {unknown} value
 */
function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Recursively scrub secret-like keys from event metadata.
 * @param {unknown} value
 */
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
 * Create the competitive-rating operational event service.
 * @param {{
 *   clock: { now: () => Date },
 *   operationalEventModel: ReturnType<import('../../models/competitiveRating/competitiveRatingOperationalEventModel.js').createCompetitiveRatingOperationalEventModel>
 * }} options
 */
export function createCompetitiveRatingOperationalEventService({
  clock,
  operationalEventModel
}) {
  return {
    listEvents() {
      return operationalEventModel.list();
    },
    recordEvent({
      accountId = null,
      correlationRequestId,
      eventType,
      metadata = {},
      sourceContext
    }) {
      return operationalEventModel.create({
        accountId,
        correlationRequestId,
        eventType,
        metadata: sanitizeMetadata(metadata),
        occurredAt: clock.now().toISOString(),
        sourceContext
      });
    }
  };
}
