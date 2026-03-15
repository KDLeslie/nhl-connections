/* Purpose: Record graph-maintenance events and alerts for tests and operator-facing diagnostics. */

/**
 * Create the graph-maintenance observability service.
 */
export function createGraphMaintenanceObservabilityService() {
  const events = [];
  const alerts = [];

  function recordEvent(eventType, metadata = {}) {
    events.push({
      eventType,
      metadata: { ...metadata }
    });
  }

  return {
    listAlerts() {
      return alerts.map((alert) => ({
        ...alert,
        metadata: { ...alert.metadata }
      }));
    },
    listEvents() {
      return events.map((event) => ({
        ...event,
        metadata: { ...event.metadata }
      }));
    },
    recordBatchAccepted(metadata) {
      recordEvent('graph_batch_accepted', metadata);
    },
    recordBatchCompleted(metadata) {
      recordEvent('graph_batch_completed', metadata);
    },
    recordBatchQueryReady(metadata) {
      recordEvent('graph_batch_query_ready', metadata);
    },
    recordFailedRecord(metadata) {
      recordEvent('graph_failed_record', metadata);
    },
    recordLagIncidentOpened(metadata) {
      alerts.push({
        alertType: 'graph_index_lag_open',
        metadata: { ...metadata }
      });
      recordEvent('graph_index_lag_open', metadata);
    },
    recordLagIncidentResolved(metadata) {
      recordEvent('graph_index_lag_resolved', metadata);
    },
    recordManualInterventionRequired(metadata) {
      alerts.push({
        alertType: 'graph_manual_intervention_required',
        metadata: { ...metadata }
      });
      recordEvent('graph_manual_intervention_required', metadata);
    },
    reset() {
      alerts.length = 0;
      events.length = 0;
    }
  };
}
