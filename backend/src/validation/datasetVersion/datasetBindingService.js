/* Purpose: Bind active matches to one authoritative dataset version while allowing safe new-match adoption. */

import { randomUUID } from 'node:crypto';
import { ApiError } from '../../api/error-handler.js';

/**
 * Create the dataset-binding service.
 * @param {{
 *   clock: { now: () => Date },
 *   datasetVersionRepository: ReturnType<import('../../services/datasetRefresh/datasetVersionRepository.js').createDatasetVersionRepository>,
 *   matchValidationBindingRepository: ReturnType<import('./matchValidationBindingRepository.js').createMatchValidationBindingRepository>
 * }} options
 */
export function createDatasetBindingService({
  clock,
  datasetVersionRepository,
  matchValidationBindingRepository
}) {
  function getCurrentDatasetMetadata() {
    if (typeof datasetVersionRepository.getCurrentDatasetMetadataOrThrow === 'function') {
      return datasetVersionRepository.getCurrentDatasetMetadataOrThrow();
    }

    return datasetVersionRepository.getCurrentDatasetOrThrow();
  }

  function getDatasetMetadataById(datasetVersionId) {
    if (typeof datasetVersionRepository.getDatasetMetadataById === 'function') {
      return datasetVersionRepository.getDatasetMetadataById(datasetVersionId);
    }

    return datasetVersionRepository.getDatasetById(datasetVersionId);
  }

  return {
    getDatasetForRequest({ matchId = null, requestContext }) {
      const activeDataset = getCurrentDatasetMetadata();

      if (requestContext === 'new_match') {
        if (!matchId) {
          return {
            bindingPreserved: false,
            boundMatchId: null,
            ...activeDataset
          };
        }

        const existingBinding = matchValidationBindingRepository.findActiveBinding(matchId);
        if (existingBinding) {
          return {
            bindingPreserved: true,
            boundMatchId: existingBinding.matchId,
            ...getDatasetMetadataById(existingBinding.datasetVersionId)
          };
        }

        const createdBinding = matchValidationBindingRepository.createBinding({
          boundAt: clock.now().toISOString(),
          datasetVersionId: activeDataset.datasetVersionId,
          matchId,
          matchValidationBindingId: randomUUID()
        });

        return {
          bindingPreserved: false,
          boundMatchId: createdBinding.matchId,
          ...activeDataset
        };
      }

      if (requestContext !== 'active_match') {
        throw new ApiError({
          errorCode: 'invalid_dataset_request_context',
          message: 'requestContext must be new_match or active_match.',
          status: 400
        });
      }

      if (!matchId) {
        throw new ApiError({
          errorCode: 'missing_match_id',
          message: 'matchId is required when requestContext=active_match.',
          status: 400
        });
      }

      const existingBinding = matchValidationBindingRepository.findActiveBinding(matchId);
      if (existingBinding) {
        return {
          bindingPreserved: true,
          boundMatchId: existingBinding.matchId,
          ...getDatasetMetadataById(existingBinding.datasetVersionId)
        };
      }

      const createdBinding = matchValidationBindingRepository.createBinding({
        boundAt: clock.now().toISOString(),
        datasetVersionId: activeDataset.datasetVersionId,
        matchId,
        matchValidationBindingId: randomUUID()
      });

      return {
        bindingPreserved: false,
        boundMatchId: createdBinding.matchId,
        ...activeDataset
      };
    },
    releaseBinding(matchId) {
      return matchValidationBindingRepository.releaseBinding(matchId, clock.now().toISOString());
    }
  };
}
