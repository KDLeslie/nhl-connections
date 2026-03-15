/* Purpose: Select the correct authoritative dataset version for new or active validation contexts. */

/**
 * Create the active-validation-dataset selection service.
 * @param {{
 *   datasetBindingService: ReturnType<import('./datasetBindingService.js').createDatasetBindingService>
 * }} options
 */
export function createGetActiveValidationDatasetService({ datasetBindingService }) {
  return {
    getActiveDataset(input) {
      return datasetBindingService.getDatasetForRequest(input);
    }
  };
}

