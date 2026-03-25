/* Purpose: Emit secret-safe UC-027 operational events for temporary failures and participant-alignment suppression. */

const SECRET_FIELD_PATTERN = /(cookie|credential|hash|password|secret|token)/i;
const HIDDEN_VALUE_PATTERN = /(exactEloRating|hiddenExactValue|maskedRating)/i;

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function sanitizeMetadata(value) {
  if (Array.isArray(value)) {
    return value.map((entry) => sanitizeMetadata(entry));
  }

  if (isObject(value)) {
    return Object.entries(value).reduce((clean, [key, entryValue]) => {
      if (SECRET_FIELD_PATTERN.test(key) || HIDDEN_VALUE_PATTERN.test(key)) {
        return clean;
      }

      clean[key] = sanitizeMetadata(entryValue);
      return clean;
    }, {});
  }

  return value;
}

/**
 * Create one operational-event service for participant-rating routes.
 * @param {{
 *   clock: { now: () => Date },
 *   operationalEventModel: ReturnType<import('../../models/matchParticipantRatings/matchParticipantRatingOperationalEventModel.js').createMatchParticipantRatingOperationalEventModel>
 * }} options
 */
export function createMatchParticipantRatingsOperationalEventService({
  clock,
  operationalEventModel
}) {
  return {
    listEvents() {
      return operationalEventModel.list();
    },
    recordEvent({
      affectedParticipantId = null,
      eventType,
      matchId,
      metadata = {},
      requestId
    }) {
      return operationalEventModel.create({
        affectedParticipantId,
        eventType,
        matchId,
        metadata: sanitizeMetadata(metadata),
        occurredAt: clock.now().toISOString(),
        requestId
      });
    }
  };
}
