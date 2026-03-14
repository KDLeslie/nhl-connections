/* Purpose: Assemble the registration feature application and expose a runnable HTTP server. */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { createSecurityEventLogger } from '../observability/security-events.js';
import { createRegistrationMetrics } from '../observability/registration-metrics.js';
import { createSqliteConnection } from '../db/sqlite.js';
import { errorHandler } from './error-handler.js';
import { createRegistrationRouter } from './routes/registration.routes.js';
import { createPlayerAccountModel } from '../models/player-account.js';
import { createPlayerCompetitiveProfileModel } from '../models/player-competitive-profile.js';
import { createRegistrationAttemptWindowModel } from '../models/registration-attempt-window.js';
import { createRegistrationIdempotencyModel } from '../models/registration-idempotency.js';
import { createRegistrationCreateService } from '../services/registration-create-service.js';
import { createRegistrationThrottleService } from '../services/registration-throttle-service.js';
import { createRegistrationTransactionService } from '../services/registration-transaction-service.js';
import { createRegistrationValidationService } from '../services/registration-validation-service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Return a stable clock abstraction for production or test injection.
 * @param {{ now?: () => Date }} options
 */
function createClock(options = {}) {
  return {
    now: options.now ?? (() => new Date())
  };
}

/**
 * Build the Express application with all registration dependencies wired together.
 * @param {{
 *   databasePath?: string,
 *   now?: () => Date,
 *   securityEventLogger?: ReturnType<typeof createSecurityEventLogger>,
 *   metricCollector?: ReturnType<typeof createRegistrationMetrics>,
 *   testControls?: { failNextCreation?: boolean }
 * }} options
 */
export function createApp(options = {}) {
  const app = express();
  const clock = createClock({ now: options.now });
  const db = createSqliteConnection({
    databasePath:
      options.databasePath ??
      process.env.SQLITE_DB_PATH ??
      path.resolve(__dirname, '../../.data/registration.sqlite')
  });

  const securityEventLogger = options.securityEventLogger ?? createSecurityEventLogger();
  const metricCollector = options.metricCollector ?? createRegistrationMetrics();

  const playerAccountModel = createPlayerAccountModel({ db });
  const playerCompetitiveProfileModel = createPlayerCompetitiveProfileModel({ db });
  const registrationAttemptWindowModel = createRegistrationAttemptWindowModel({ db });
  const registrationIdempotencyModel = createRegistrationIdempotencyModel({ db });
  const registrationTransactionService = createRegistrationTransactionService({
    clock,
    db,
    playerAccountModel,
    playerCompetitiveProfileModel,
    registrationIdempotencyModel,
    testControls: options.testControls
  });

  const registrationCreateService = createRegistrationCreateService({
    clock,
    hashPasswordImplementation: options.hashPasswordImplementation,
    metricCollector,
    playerAccountModel,
    playerCompetitiveProfileModel,
    registrationIdempotencyModel,
    registrationTransactionService,
    securityEventLogger
  });

  const registrationThrottleService = createRegistrationThrottleService({
    clock,
    metricCollector,
    registrationAttemptWindowModel,
    securityEventLogger
  });

  const registrationValidationService = createRegistrationValidationService({
    playerAccountModel
  });

  app.use(express.json());
  app.use('/api/players', createRegistrationRouter({
    clock,
    metricCollector,
    registrationCreateService,
    registrationThrottleService,
    registrationValidationService,
    securityEventLogger
  }));
  app.use(errorHandler);

  app.locals.registrationContext = {
    clock,
    db,
    metricCollector,
    models: {
      playerAccountModel,
      playerCompetitiveProfileModel,
      registrationAttemptWindowModel,
      registrationIdempotencyModel
    },
    securityEventLogger
  };

  return app;
}

/**
 * Start the feature server with environment-driven configuration.
 */
/* c8 ignore start */
export function startServer() {
  dotenv.config({
    path: path.resolve(__dirname, '../../.env')
  });

  const port = Number(process.env.PORT ?? 3100);
  const app = createApp();
  const server = app.listen(port, () => {
    console.log(`Registration API listening on port ${port}.`);
  });

  return server;
}
/* c8 ignore stop */

/**
 * Invoke the server only when the module is running as the CLI entry point.
 * @param {{
 *   argvPath?: string,
 *   filename?: string,
 *   starter?: typeof startServer
 * }} options
 */
export function runCliEntry(options = {}) {
  const argvPath = options.argvPath ?? process.argv[1];
  const filename = options.filename ?? __filename;
  const starter = options.starter ?? startServer;

  if (argvPath === filename) {
    return starter();
  }

  return null;
}

runCliEntry();
