/* Purpose: Create isolated test applications and a controllable clock for backend registration tests. */
import { createApp } from '../../src/api/server.js';

/**
 * Create a simple controllable clock for deterministic throttle and replay tests.
 * @param {string} isoTimestamp
 */
export function createFakeClock(isoTimestamp = '2026-03-13T12:00:00.000Z') {
  let currentTime = new Date(isoTimestamp);

  return {
    advanceByMilliseconds(milliseconds) {
      currentTime = new Date(currentTime.getTime() + milliseconds);
      return currentTime;
    },
    now() {
      return new Date(currentTime);
    }
  };
}

/**
 * Spin up an isolated app instance with in-memory SQLite storage.
 * @param {{
 *   hashPasswordImplementation?: (password: string) => Promise<string>,
 *   now?: () => Date,
 *   testControls?: {
 *     afterGuestStartFailure?: () => void,
 *     failNextCreation?: boolean,
 *     guestCreationFailuresRemaining?: number,
 *     initialGameStartFailuresRemaining?: number,
 *     retryGameStartFailuresRemaining?: number
 *   }
 * }} options
 */
export function createTestApp(options = {}) {
  const app = createApp({
    databasePath: ':memory:',
    hashPasswordImplementation: options.hashPasswordImplementation,
    now: options.now,
    testControls: options.testControls
  });
  const registrationContext = app.locals.registrationContext;
  const guestContext = app.locals.guestContext;

  return {
    app,
    context: {
      ...registrationContext,
      guest: guestContext,
      models: {
        ...registrationContext.models,
        ...guestContext.models
      },
      services: guestContext.services
    }
  };
}
