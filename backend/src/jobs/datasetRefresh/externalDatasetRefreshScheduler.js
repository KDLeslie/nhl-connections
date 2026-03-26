/* Purpose: Run the external UC-38 daily scheduler that triggers dataset-refresh slots through the admin API. */

const FAILED_RUN_STATUSES = new Set(['failed_fetch', 'failed_integrity']);

function formatIso(date) {
  return date.toISOString();
}

function parseJsonSafely(rawValue) {
  if (typeof rawValue !== 'string' || rawValue.trim().length === 0) {
    return null;
  }

  try {
    return JSON.parse(rawValue);
  } catch {
    return null;
  }
}

async function parseResponseBody(response) {
  const text = await response.text();
  return {
    json: parseJsonSafely(text),
    text
  };
}

function asUtcSlot(now, triggerHourUtc) {
  const slot = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    triggerHourUtc,
    0,
    0,
    0
  ));

  if (slot.getTime() > now.getTime()) {
    slot.setUTCDate(slot.getUTCDate() - 1);
  }

  return slot;
}

function withUtcDays(date, days) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function createDefaultWaiter() {
  return (milliseconds) =>
    new Promise((resolve) => {
      setTimeout(resolve, milliseconds);
    });
}

export function formatSchedulerLogMessage(message, details = undefined) {
  if (details === undefined) {
    return message;
  }
  return `${message} ${JSON.stringify(details)}`;
}

/**
 * Return the most recent 09:00 UTC-style slot at or before the current time.
 * @param {{ now: Date, triggerHourUtc: number }} options
 */
export function computeMostRecentSlotAtOrBefore({ now, triggerHourUtc }) {
  return asUtcSlot(now, triggerHourUtc);
}

/**
 * Create the external scheduler that triggers daily dataset refresh runs through HTTP.
 * @param {{
 *   config: {
 *     baseUrl: string,
 *     internalCallerSecret: string,
 *     maxTriggerRetries: number,
 *     pollIntervalMs: number,
 *     retryBaseDelayMs: number,
 *     startupCatchupEnabled: boolean,
 *     triggerHourUtc: number
 *   },
 *   clock?: { now: () => Date },
 *   fetchImplementation?: typeof fetch,
 *   logger?: { info?: (...args: unknown[]) => void, warn?: (...args: unknown[]) => void, error?: (...args: unknown[]) => void },
 *   notifyAlert?: (payload: { eventType: string, subject: string, message: string }) => Promise<void> | void,
 *   snapshotPruningService?: import('../../services/datasetRefresh/snapshotPruningService.js').ReturnType,
 *   wait?: (milliseconds: number) => Promise<void>,
 *   setIntervalImplementation?: typeof setInterval,
 *   clearIntervalImplementation?: typeof clearInterval
 * }} options
 */
export function createExternalDatasetRefreshScheduler({
  config,
  clock = { now: () => new Date() },
  fetchImplementation = fetch,
  logger = console,
  notifyAlert = null,
  snapshotPruningService = null,
  wait = createDefaultWaiter(),
  setIntervalImplementation = setInterval,
  clearIntervalImplementation = clearInterval
}) {
  let intervalHandle = null;
  let isTickRunning = false;
  let lastHandledSlotIso = null;
  let lastPrunedDateUtc = null;

  function logInfo(message, details = undefined) {
    logger.info?.(formatSchedulerLogMessage(message, details));
  }

  function logWarn(message, details = undefined) {
    logger.warn?.(formatSchedulerLogMessage(message, details));
  }

  function logError(message, details = undefined) {
    logger.error?.(formatSchedulerLogMessage(message, details));
  }

  async function emitAlert({ eventType, message, slotIso, subject = undefined }) {
    logError(message, {
      eventType,
      slotIso
    });
    if (!notifyAlert) {
      return;
    }

    try {
      await notifyAlert({
        eventType,
        message,
        subject: subject ?? `[UC-38 Scheduler] ${eventType} (${slotIso})`
      });
    } catch (error) {
      logError('Failed to deliver scheduler alert email.', {
        error: error instanceof Error ? error.message : String(error),
        eventType,
        slotIso
      });
    }
  }

  function buildHeaders({ includeJsonContentType }) {
    const headers = {
      'x-internal-caller-secret': config.internalCallerSecret,
      'x-player-role': 'backend_service'
    };

    if (includeJsonContentType) {
      headers['content-type'] = 'application/json';
    }

    return headers;
  }

  async function inspectRunOutcome({ refreshRunId, slotIso }) {
    const response = await fetchImplementation(
      `${config.baseUrl}/api/admin/dataset-refresh/runs/${refreshRunId}`,
      {
        headers: buildHeaders({ includeJsonContentType: false }),
        method: 'GET'
      }
    );
    const body = await parseResponseBody(response);

    if (!response.ok) {
      await emitAlert({
        eventType: 'refresh_status_read_failed',
        message: `Scheduler could not read refresh status for run ${refreshRunId} (HTTP ${response.status}).`,
        slotIso
      });
      return;
    }

    const runStatus = body.json?.runStatus;
    if (FAILED_RUN_STATUSES.has(runStatus)) {
      await emitAlert({
        eventType: 'refresh_run_failed',
        message: `Refresh run ${refreshRunId} completed with ${runStatus}.`,
        slotIso
      });
      return;
    }

    logInfo('Scheduler refresh slot completed without terminal failure.', {
      refreshRunId,
      runStatus,
      slotIso
    });
  }

  async function triggerSlotOnce(slotIso) {
    let response;
    try {
      response = await fetchImplementation(
        `${config.baseUrl}/api/admin/dataset-refresh/runs`,
        {
          body: JSON.stringify({
            scheduledStartAt: slotIso,
            sourceCutoffAt: slotIso,
            triggerType: 'scheduled'
          }),
          headers: buildHeaders({ includeJsonContentType: true }),
          method: 'POST'
        }
      );
    } catch (error) {
      return {
        kind: 'retryable_failure',
        message: error instanceof Error ? error.message : String(error)
      };
    }

    const body = await parseResponseBody(response);
    const errorCode = body.json?.errorCode;

    if (response.status === 202) {
      if (typeof body.json?.refreshRunId !== 'string') {
        return {
          kind: 'non_retryable_failure',
          message: 'Refresh start response was missing refreshRunId.'
        };
      }

      return {
        kind: 'started',
        refreshRunId: body.json.refreshRunId
      };
    }

    if (response.status === 409 && errorCode === 'dataset_refresh_run_in_progress') {
      return {
        kind: 'skipped_overlap'
      };
    }

    if (response.status === 409 && errorCode === 'dataset_refresh_slot_already_started') {
      return {
        kind: 'duplicate_slot'
      };
    }

    if (response.status >= 500) {
      return {
        kind: 'retryable_failure',
        message: `HTTP ${response.status}`
      };
    }

    return {
      kind: 'non_retryable_failure',
      message: body.json?.message ?? body.text ?? `HTTP ${response.status}`
    };
  }

  async function triggerSlotWithRetry(slotIso) {
    for (let attempt = 1; attempt <= config.maxTriggerRetries; attempt += 1) {
      const outcome = await triggerSlotOnce(slotIso);

      if (outcome.kind !== 'retryable_failure') {
        return {
          ...outcome,
          attempts: attempt
        };
      }

      if (attempt >= config.maxTriggerRetries) {
        return {
          kind: 'failed_after_retries',
          attempts: attempt,
          message: outcome.message
        };
      }

      const delayMs = config.retryBaseDelayMs * (2 ** (attempt - 1));
      logWarn('Retrying scheduled refresh trigger after transient failure.', {
        attempt,
        delayMs,
        slotIso
      });
      await wait(delayMs);
    }

    return {
      attempts: config.maxTriggerRetries,
      kind: 'failed_after_retries',
      message: 'Unknown retry failure.'
    };
  }

  async function handleSlot(slotIso, source) {
    logInfo('Processing scheduled refresh slot.', {
      slotIso,
      source
    });
    const outcome = await triggerSlotWithRetry(slotIso);

    if (outcome.kind === 'started') {
      await inspectRunOutcome({
        refreshRunId: outcome.refreshRunId,
        slotIso
      });
      return;
    }

    if (outcome.kind === 'duplicate_slot') {
      logInfo('Scheduled slot already started previously; skipping duplicate trigger.', {
        slotIso
      });
      return;
    }

    if (outcome.kind === 'skipped_overlap') {
      await emitAlert({
        eventType: 'refresh_slot_skipped_overlap',
        message: 'Skipped scheduled refresh slot because another refresh run is still in progress.',
        slotIso
      });
      return;
    }

    if (outcome.kind === 'failed_after_retries') {
      await emitAlert({
        eventType: 'refresh_trigger_failed_after_retries',
        message: `Failed to trigger scheduled refresh after ${outcome.attempts} attempts (${outcome.message}).`,
        slotIso
      });
      return;
    }

    await emitAlert({
      eventType: 'refresh_trigger_failed',
      message: `Failed to trigger scheduled refresh: ${outcome.message}`,
      slotIso
    });
  }

  async function runTick(source) {
    if (isTickRunning) {
      logWarn('Skipping scheduler tick because a previous tick is still running.');
      return;
    }

    isTickRunning = true;
    try {
      const now = clock.now();
      const currentSlot = computeMostRecentSlotAtOrBefore({
        now,
        triggerHourUtc: config.triggerHourUtc
      });
      const currentSlotIso = formatIso(currentSlot);

      if (lastHandledSlotIso && currentSlotIso <= lastHandledSlotIso) {
        // Even if we skip the refresh slot, still check if we need to prune
        await runPruningIfNeeded(now);
        return;
      }

      await handleSlot(currentSlotIso, source);
      lastHandledSlotIso = currentSlotIso;

      // Run pruning after successful refresh slot processing
      await runPruningIfNeeded(now);
    } finally {
      isTickRunning = false;
    }
  }

  async function runPruningIfNeeded(now) {
    if (!snapshotPruningService) {
      return;
    }

    // Check if we've already pruned today (UTC date)
    const todayUtc = new Date(Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    ));

    if (lastPrunedDateUtc && todayUtc.getTime() === lastPrunedDateUtc.getTime()) {
      // Already pruned today, skip
      return;
    }

    try {
      logInfo('Running daily snapshot pruning...');
      const result = await snapshotPruningService.prune();

      // Track that we've pruned today
      lastPrunedDateUtc = todayUtc;

      const totalDeleted = result.candidatesPruned + result.publishedPruned;
      const reclaimedMb = (result.reclaimedBytes / 1024 / 1024).toFixed(2);

      logInfo('Daily snapshot pruning completed', {
        candidatesDeleted: result.candidatesPruned,
        publishedDeleted: result.publishedPruned,
        totalDeleted,
        reclaimedMb: `${reclaimedMb} MB`
      });

      if (result.errorsDuringCleanup && result.errorsDuringCleanup.length > 0) {
        logWarn('Pruning completed with warnings', {
          errorCount: result.errorsDuringCleanup.length,
          errors: result.errorsDuringCleanup
        });
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      logError('Daily snapshot pruning failed', {
        error: errorMsg
      });

      if (notifyAlert) {
        await emitAlert({
          eventType: 'snapshot_pruning_failed',
          message: `Snapshot pruning failed: ${errorMsg}`,
          slotIso: now.toISOString(),
          subject: `[UC-38 Scheduler] Snapshot pruning failed at ${now.toISOString()}`
        });
      }

      // Don't mark today as pruned if there was an error, so we can retry tomorrow
    }
  }

  return {
    async runStartupCatchup() {
      if (!config.startupCatchupEnabled) {
        return;
      }
      await runTick('startup_catchup');
    },
    async runTickNow() {
      await runTick('manual_tick');
    },
    start() {
      if (intervalHandle) {
        return;
      }

      void this.runStartupCatchup();
      intervalHandle = setIntervalImplementation(() => {
        void runTick('interval_tick');
      }, config.pollIntervalMs);
      logInfo('Started external dataset-refresh scheduler.', {
        pollIntervalMs: config.pollIntervalMs,
        triggerHourUtc: config.triggerHourUtc
      });
    },
    stop() {
      if (!intervalHandle) {
        return;
      }
      clearIntervalImplementation(intervalHandle);
      intervalHandle = null;
      logInfo('Stopped external dataset-refresh scheduler.');
    },
    getLastHandledSlotIso() {
      return lastHandledSlotIso;
    },
    getNextScheduledSlotIso() {
      const reference = lastHandledSlotIso
        ? new Date(lastHandledSlotIso)
        : computeMostRecentSlotAtOrBefore({
            now: clock.now(),
            triggerHourUtc: config.triggerHourUtc
          });
      return formatIso(withUtcDays(reference, 1));
    }
  };
}
