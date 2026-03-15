/* Purpose: Evaluate UC-38 freshness and publication-timing metrics against the documented thresholds. */

/**
 * Create the dataset-refresh metrics service.
 * @param {{
 *   maxDatasetStalenessHours: number,
 *   publicationTargetMinutes: number
 * }} options
 */
export function createDatasetRefreshMetricsService({
  maxDatasetStalenessHours,
  publicationTargetMinutes
}) {
  return {
    evaluate({ activeDataset, refreshRun }) {
      const publicationLatencyMinutes = refreshRun.completedAt
        ? Math.round(
          (Date.parse(refreshRun.completedAt) - Date.parse(refreshRun.actualStartAt)) /
            (60 * 1000)
        )
        : null;
      const freshnessWindowHours = Math.round(
        (Date.parse(activeDataset.stalenessDeadlineAt) - Date.parse(activeDataset.publishedAt)) /
          (60 * 60 * 1000)
      );

      return {
        freshnessWindowHours,
        maxDatasetStalenessHours,
        metPublicationTarget:
          publicationLatencyMinutes === null
            ? false
            : publicationLatencyMinutes <= publicationTargetMinutes,
        publicationLatencyMinutes,
        publicationTargetMinutes,
        withinFreshnessWindow:
          freshnessWindowHours <= maxDatasetStalenessHours &&
          Date.parse(activeDataset.stalenessDeadlineAt) >= Date.parse(activeDataset.publishedAt)
      };
    }
  };
}

