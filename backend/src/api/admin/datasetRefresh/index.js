/* Purpose: Compose the UC-38 admin dataset-refresh routes for start and status inspection. */

import express from 'express';
import { createGetDailyRefreshRunStatusHandler } from './getDailyRefreshRunStatusController.js';
import { createStartDailyRefreshRunHandler } from './startDailyRefreshRunController.js';

/**
 * Create the dataset-refresh admin router.
 * @param {{
 *   getDailyRefreshRunStatusHandlerOptions: Parameters<typeof createGetDailyRefreshRunStatusHandler>[0],
 *   startDailyRefreshRunHandlerOptions: Parameters<typeof createStartDailyRefreshRunHandler>[0]
 * }} options
 */
export function createDatasetRefreshAdminRouter({
  getDailyRefreshRunStatusHandlerOptions,
  startDailyRefreshRunHandlerOptions
}) {
  const router = express.Router();

  router.post('/runs', createStartDailyRefreshRunHandler(startDailyRefreshRunHandlerOptions));
  router.get('/runs/:refreshRunId', createGetDailyRefreshRunStatusHandler(
    getDailyRefreshRunStatusHandlerOptions
  ));

  return router;
}
