/* Purpose: Persist UC-38 candidate and published dataset versions plus the authoritative active version. */

import { ApiError } from '../../api/error-handler.js';
import {
  createCandidateDatasetVersion,
  createPublishedDatasetVersion,
  PUBLISHED_DATASET_STATUSES
} from '../../models/datasetRefresh/index.js';

function cloneRecord(record) {
  return record ? structuredClone(record) : null;
}

function createInitialDataset(clock, maxDatasetStalenessHours) {
  const publishedAt = new Date(clock.now().getTime() - (12 * 60 * 60 * 1000)).toISOString();
  const stalenessDeadlineAt = new Date(
    Date.parse(publishedAt) + (maxDatasetStalenessHours * 60 * 60 * 1000)
  ).toISOString();

  return {
    ...createPublishedDatasetVersion({
      datasetVersionId: 'dataset-bootstrap',
      publicationStatus: PUBLISHED_DATASET_STATUSES.ACTIVE,
      publishedAt,
      publishedFromRefreshRunId: 'bootstrap-refresh-run',
      sourceCutoffAt: publishedAt,
      stalenessDeadlineAt
    }),
    relationshipSnapshot: []
  };
}

/**
 * Create the dataset-version repository abstraction.
 * @param {{
 *   clock: { now: () => Date },
 *   maxDatasetStalenessHours: number
 * }} options
 */
export function createDatasetVersionRepository({ clock, maxDatasetStalenessHours }) {
  const candidateVersions = new Map();
  const publishedDatasets = new Map();
  let activeDatasetVersionId = null;

  function getPublishedDatasetOrThrow(datasetVersionId) {
    const publishedDataset = publishedDatasets.get(datasetVersionId);
    if (!publishedDataset) {
      throw new ApiError({
        errorCode: 'active_validation_dataset_not_found',
        message: `No published validation dataset exists for ${datasetVersionId}.`,
        status: 404
      });
    }

    return publishedDataset;
  }

  function markAllPublishedDatasets(status) {
    publishedDatasets.forEach((publishedDataset, datasetVersionId) => {
      publishedDatasets.set(datasetVersionId, {
        ...publishedDataset,
        publicationStatus:
          datasetVersionId === activeDatasetVersionId
            ? status
            : PUBLISHED_DATASET_STATUSES.SUPERSEDED
      });
    });
  }

  const initialDataset = createInitialDataset(clock, maxDatasetStalenessHours);
  publishedDatasets.set(initialDataset.datasetVersionId, initialDataset);
  activeDatasetVersionId = initialDataset.datasetVersionId;

  return {
    createCandidateVersion(input) {
      const candidateVersion = createCandidateDatasetVersion(input);
      candidateVersions.set(candidateVersion.candidateVersionId, {
        ...candidateVersion,
        relationshipSnapshot: structuredClone(input.relationshipSnapshot ?? [])
      });
      return cloneRecord(candidateVersions.get(candidateVersion.candidateVersionId));
    },
    getCandidateVersion(candidateVersionId) {
      const candidateVersion = candidateVersions.get(candidateVersionId);
      return cloneRecord(candidateVersion ?? null);
    },
    getCurrentDataset() {
      return cloneRecord(getPublishedDatasetOrThrow(activeDatasetVersionId));
    },
    getCurrentDatasetOrThrow() {
      return cloneRecord(getPublishedDatasetOrThrow(activeDatasetVersionId));
    },
    getDatasetById(datasetVersionId) {
      return cloneRecord(getPublishedDatasetOrThrow(datasetVersionId));
    },
    listPublishedDatasets() {
      return Array.from(publishedDatasets.values()).map(cloneRecord);
    },
    markCurrentDatasetAsLastKnownGood() {
      markAllPublishedDatasets(PUBLISHED_DATASET_STATUSES.LAST_KNOWN_GOOD);
      return this.getCurrentDatasetOrThrow();
    },
    publishCandidate({
      candidateVersionId,
      datasetVersionId,
      publishedAt,
      publishedFromRefreshRunId,
      sourceCutoffAt
    }) {
      const candidateVersion = candidateVersions.get(candidateVersionId);
      if (!candidateVersion) {
        throw new ApiError({
          errorCode: 'candidate_dataset_not_found',
          message: `No candidate dataset exists for ${candidateVersionId}.`,
          status: 404
        });
      }

      publishedDatasets.forEach((publishedDataset, storedDatasetVersionId) => {
        publishedDatasets.set(storedDatasetVersionId, {
          ...publishedDataset,
          publicationStatus: PUBLISHED_DATASET_STATUSES.SUPERSEDED
        });
      });

      const publishedDataset = {
        ...createPublishedDatasetVersion({
          datasetVersionId,
          publicationStatus: PUBLISHED_DATASET_STATUSES.ACTIVE,
          publishedAt,
          publishedFromRefreshRunId,
          sourceCutoffAt,
          stalenessDeadlineAt: new Date(
            Date.parse(publishedAt) + (maxDatasetStalenessHours * 60 * 60 * 1000)
          ).toISOString()
        }),
        relationshipSnapshot: structuredClone(candidateVersion.relationshipSnapshot)
      };

      publishedDatasets.set(datasetVersionId, publishedDataset);
      activeDatasetVersionId = datasetVersionId;

      return cloneRecord(publishedDataset);
    },
    seedPublishedDataset(input) {
      const publishedDataset = {
        ...createPublishedDatasetVersion({
          ...input,
          publicationStatus: input.publicationStatus ?? PUBLISHED_DATASET_STATUSES.ACTIVE
        }),
        relationshipSnapshot: structuredClone(input.relationshipSnapshot ?? [])
      };

      if (publishedDataset.publicationStatus === PUBLISHED_DATASET_STATUSES.ACTIVE) {
        publishedDatasets.forEach((existingDataset, datasetVersionId) => {
          publishedDatasets.set(datasetVersionId, {
            ...existingDataset,
            publicationStatus: PUBLISHED_DATASET_STATUSES.SUPERSEDED
          });
        });
        activeDatasetVersionId = publishedDataset.datasetVersionId;
      }

      publishedDatasets.set(publishedDataset.datasetVersionId, publishedDataset);
      return cloneRecord(publishedDataset);
    },
    updateCandidateVersion(candidateVersionId, changes) {
      const current = candidateVersions.get(candidateVersionId);
      if (!current) {
        throw new ApiError({
          errorCode: 'candidate_dataset_not_found',
          message: `No candidate dataset exists for ${candidateVersionId}.`,
          status: 404
        });
      }

      const next = createCandidateDatasetVersion({
        ...current,
        ...changes,
        candidateVersionId
      });
      candidateVersions.set(candidateVersionId, {
        ...next,
        relationshipSnapshot: structuredClone(changes.relationshipSnapshot ?? current.relationshipSnapshot)
      });
      return cloneRecord(candidateVersions.get(candidateVersionId));
    },
    updatePublishedDataset(datasetVersionId, changes) {
      const current = getPublishedDatasetOrThrow(datasetVersionId);
      const next = {
        ...createPublishedDatasetVersion({
          ...current,
          ...changes,
          datasetVersionId
        }),
        relationshipSnapshot: structuredClone(changes.relationshipSnapshot ?? current.relationshipSnapshot)
      };
      publishedDatasets.set(datasetVersionId, next);
      if (next.publicationStatus === PUBLISHED_DATASET_STATUSES.ACTIVE) {
        activeDatasetVersionId = datasetVersionId;
      }
      return cloneRecord(next);
    }
  };
}
