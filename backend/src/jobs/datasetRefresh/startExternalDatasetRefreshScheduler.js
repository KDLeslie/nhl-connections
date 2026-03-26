/* Purpose: Start the external UC-38 daily scheduler process with SMTP alerting and production guardrails. */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import {
  getDatasetRefreshEnv,
  getDatasetRefreshSchedulerEnv
} from '../../config/env.js';
import { createExternalDatasetRefreshScheduler } from './externalDatasetRefreshScheduler.js';
import { createSqliteConnection } from '../../db/sqlite.js';
import { createSnapshotPruningService } from '../../services/datasetRefresh/snapshotPruningService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function createAlertNotifier({ logger, schedulerEnv }) {
  const hasSmtpConfig =
    schedulerEnv.smtp.host.length > 0 &&
    schedulerEnv.smtp.from.length > 0 &&
    schedulerEnv.smtp.user.length > 0 &&
    schedulerEnv.smtp.password.length > 0;

  if (!hasSmtpConfig) {
    logger.warn?.(
      'Dataset-refresh scheduler email alerts are disabled because SMTP configuration is incomplete.'
    );
    return {
      async close() {},
      async notifyAlert() {}
    };
  }

  const transporter = nodemailer.createTransport({
    auth: {
      pass: schedulerEnv.smtp.password,
      user: schedulerEnv.smtp.user
    },
    host: schedulerEnv.smtp.host,
    port: schedulerEnv.smtp.port,
    secure: schedulerEnv.smtp.secure
  });

  return {
    async close() {
      if (typeof transporter.close === 'function') {
        transporter.close();
      }
    },
    async notifyAlert({ message, subject }) {
      await transporter.sendMail({
        from: schedulerEnv.smtp.from,
        subject,
        text: message,
        to: schedulerEnv.alertEmailTo
      });
    }
  };
}

/**
 * Build and optionally start the external scheduler process.
 * @param {{
 *   clockNow?: () => Date,
 *   fetchImplementation?: typeof fetch,
 *   logger?: { info?: (...args: unknown[]) => void, warn?: (...args: unknown[]) => void, error?: (...args: unknown[]) => void }
 * }} options
 */
export function createExternalSchedulerProcess(options = {}) {
  const schedulerEnv = getDatasetRefreshSchedulerEnv();
  const datasetRefreshEnv = getDatasetRefreshEnv();
  const logger = options.logger ?? console;

  if (!schedulerEnv.enabled) {
    logger.info?.('Dataset-refresh scheduler is disabled (`DATASET_REFRESH_SCHEDULER_ENABLED=false`).');
    return {
      async start() {
        return null;
      },
      async stop() {}
    };
  }

  if (schedulerEnv.requireProductionMode && process.env.NODE_ENV !== 'production') {
    logger.warn?.('Dataset-refresh scheduler refused to start outside production mode.');
    return {
      async start() {
        return null;
      },
      async stop() {}
    };
  }

  if (schedulerEnv.triggerHourUtc < 0 || schedulerEnv.triggerHourUtc > 23) {
    throw new Error('DATASET_REFRESH_SCHEDULER_TRIGGER_HOUR_UTC must be between 0 and 23.');
  }

  const notifier = createAlertNotifier({
    logger,
    schedulerEnv
  });

  // Set up snapshot pruning service
  const databasePath = process.env.SQLITE_DB_PATH ?? 
    path.resolve(path.dirname(__dirname), '../../.data/registration.sqlite');
  const db = createSqliteConnection({
    databasePath
  });
  const snapshotPruningService = createSnapshotPruningService({
    db,
    clock: {
      now: options.clockNow ?? (() => new Date())
    },
    logger
  });

  const scheduler = createExternalDatasetRefreshScheduler({
    clock: {
      now: options.clockNow ?? (() => new Date())
    },
    config: {
      baseUrl: schedulerEnv.baseUrl,
      internalCallerSecret: datasetRefreshEnv.internalCallerSecret,
      maxTriggerRetries: schedulerEnv.maxTriggerRetries,
      pollIntervalMs: schedulerEnv.pollIntervalMs,
      retryBaseDelayMs: schedulerEnv.retryBaseDelayMs,
      startupCatchupEnabled: schedulerEnv.startupCatchupEnabled,
      triggerHourUtc: schedulerEnv.triggerHourUtc
    },
    fetchImplementation: options.fetchImplementation,
    logger,
    notifyAlert: ({ eventType, message, subject }) =>
      notifier.notifyAlert({
        message: `[${new Date().toISOString()}] ${eventType}\n\n${message}`,
        subject
      }),
    snapshotPruningService
  });

  return {
    async start() {
      scheduler.start();
      return scheduler;
    },
    async stop() {
      scheduler.stop();
      await notifier.close();
      db.close();
    }
  };
}

/**
 * Start the external scheduler when this module is run directly.
 */
export async function startExternalSchedulerCli() {
  dotenv.config({
    path: path.resolve(__dirname, '../../../.env')
  });

  const processController = createExternalSchedulerProcess();
  await processController.start();

  const shutdown = async () => {
    await processController.stop();
    process.exit(0);
  };

  process.on('SIGINT', () => {
    void shutdown();
  });
  process.on('SIGTERM', () => {
    void shutdown();
  });
}

export function runCliEntry(options = {}) {
  const argvPath = options.argvPath ?? process.argv[1];
  const filename = options.filename ?? __filename;
  const starter = options.starter ?? startExternalSchedulerCli;

  if (argvPath === filename) {
    return starter();
  }

  return null;
}

runCliEntry();
