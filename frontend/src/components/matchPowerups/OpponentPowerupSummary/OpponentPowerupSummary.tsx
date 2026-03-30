/* Purpose: Render UC-16 reconnect-time opponent usage summaries and non-live review-log entries. */

import React from 'react';
import type {
  OpponentPowerupReconnectSummaryItem,
  OpponentPowerupUsageReviewRecord
} from '../../../services/opponentPowerupUsageTypes';

export interface OpponentPowerupSummaryProps {
  reviewRecords?: OpponentPowerupUsageReviewRecord[];
  summaries?: OpponentPowerupReconnectSummaryItem[];
}

/**
 * Render reconnect-time summaries and non-live review records in authoritative sequence order.
 */
export function OpponentPowerupSummary({
  reviewRecords = [],
  summaries = []
}: OpponentPowerupSummaryProps) {
  if (summaries.length === 0 && reviewRecords.length === 0) {
    return null;
  }

  const orderedSummaries = [...summaries].sort(
    (left, right) => left.sequenceNumber - right.sequenceNumber
  );
  const orderedReviewRecords = [...reviewRecords].sort(
    (left, right) => left.sequenceNumber - right.sequenceNumber
  );

  return (
    <section data-testid="opponent-powerup-summary">
      {orderedSummaries.length > 0 ? (
        <>
          <h3>Reconnect Opponent Updates</h3>
          <ol>
            {orderedSummaries.map((summary) => (
              <li
                data-testid={`opponent-powerup-summary-item-${summary.usageOutcomeId}`}
                key={summary.reconnectSummaryId}
              >
                {summary.summaryMessage}
              </li>
            ))}
          </ol>
        </>
      ) : null}

      {orderedReviewRecords.length > 0 ? (
        <>
          <h3>Opponent Usage Review Log</h3>
          <ol data-testid="opponent-powerup-review-records">
            {orderedReviewRecords.map((record) => (
              <li
                data-testid={`opponent-powerup-review-record-${record.reviewRecordId}`}
                key={record.reviewRecordId}
              >
                {record.reviewSummary}
              </li>
            ))}
          </ol>
        </>
      ) : null}
    </section>
  );
}
