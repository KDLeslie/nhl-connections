/* Purpose: Collect deterministic in-memory UC-20 delivery, queue-depth, and join-failure telemetry. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Create an in-memory metrics collector for spectate invites.
 */
export function createSpectateInviteMetrics() {
  const deliveries = [];
  const joinFailures = [];
  const queueDepthReadings = [];

  return {
    clear() {
      deliveries.length = 0;
      joinFailures.length = 0;
      queueDepthReadings.length = 0;
    },
    getSnapshot() {
      return {
        deliveries: deliveries.map(cloneValue),
        joinFailures: joinFailures.map(cloneValue),
        queueDepthReadings: queueDepthReadings.map(cloneValue)
      };
    },
    recordDelivery(metric) {
      deliveries.push(cloneValue(metric));
    },
    recordJoinFailure(metric) {
      joinFailures.push(cloneValue(metric));
    },
    recordQueueDepth(metric) {
      queueDepthReadings.push(cloneValue(metric));
    }
  };
}
