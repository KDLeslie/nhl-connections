/* Purpose: Expose the registration endpoint and coordinate validation, throttling, and persistence. */
import express from 'express';
import { ApiError } from '../error-handler.js';
import { ROLES } from '../../security/roles.js';
import { validateRegistrationInput } from '../../validation/registration-validator.js';

/**
 * Create the registration router.
 * @param {{
 *   registrationCreateService: ReturnType<import('../../services/registration-create-service.js').createRegistrationCreateService>,
 *   registrationThrottleService: ReturnType<import('../../services/registration-throttle-service.js').createRegistrationThrottleService>,
 *   registrationValidationService: ReturnType<import('../../services/registration-validation-service.js').createRegistrationValidationService>,
 *   securityEventLogger: ReturnType<import('../../observability/security-events.js').createSecurityEventLogger>
 * }} options
 */
export function createRegistrationRouter({
  clock,
  metricCollector,
  registrationCreateService,
  registrationThrottleService,
  registrationValidationService,
  securityEventLogger
}) {
  const router = express.Router();

  /**
   * Derive the categories that should count as failed attempts.
   * @param {ApiError} error
   */
  function getFailureCategories(error) {
    if (Array.isArray(error.fieldErrors) && error.fieldErrors.length > 0) {
      return [...new Set(error.fieldErrors.map((fieldError) => fieldError.reason))];
    }

    return [error.errorCode];
  }

  router.post('/register', async (request, response, next) => {
    const { fieldErrors, fingerprint, input, isValid } = validateRegistrationInput(request.body);
    const currentRole = request.headers['x-player-role'] || ROLES.GUEST_USER;

    try {
      registrationThrottleService.assertNotThrottled(input);

      if (!isValid) {
        throw new ApiError({
          status: 400,
          errorCode: fieldErrors.length === 1 ? fieldErrors[0].reason : 'validation_failed',
          fieldErrors,
          message: 'The registration request is invalid.'
        });
      }

      const replay = registrationCreateService.findReplay(fingerprint);
      if (replay) {
        response.status(200).json({
          accountId: replay.account.accountId,
          idempotentReplay: true,
          message: 'The existing registration result has been returned.',
          role: replay.account.role
        });
        return;
      }

      registrationValidationService.assertIdentityAvailable(input);

      const result = await registrationCreateService.register({
        currentRole,
        fingerprint,
        input
      });

      if (
        securityEventLogger
          .listEvents()
          .some(
            (event) =>
              event.eventType === 'creation_failed' &&
              event.identityKey === `${input.username}::${input.emailCanonical}`
          )
      ) {
        securityEventLogger.record({
          eventType: 'creation_recovered',
          identityKey: `${input.username}::${input.emailCanonical}`,
          metadata: {
            accountId: result.account.accountId
          },
          occurredAt: clock.now().toISOString()
        });
      }

      response.status(result.isReplay ? 200 : 201).json({
        accountId: result.account.accountId,
        eloTrackingEnabled: result.profile.eloRating >= 0,
        idempotentReplay: result.isReplay,
        matchHistoryEnabled: result.profile.matchHistoryEnabled,
        message: result.isReplay
          ? 'The existing registration result has been returned.'
          : 'Your player account has been created successfully.',
        role: result.account.role,
        status: result.account.status
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) {
        next(error);
        return;
      }

      if (error instanceof ApiError && error.status < 500) {
        const categories = getFailureCategories(error);
        securityEventLogger.record({
          eventType: 'validation_failed',
          identityKey: `${input.username}::${input.emailCanonical}`,
          metadata: {
            categories,
            requestBody: request.body
          },
          occurredAt: clock.now().toISOString()
        });

        const throttledError = registrationThrottleService.recordFailedAttempt(input, categories);
        if (throttledError) {
          next(throttledError);
          return;
        }
      }

      if (error instanceof ApiError && error.errorCode === 'ACCOUNT_CREATION_FAILED') {
        securityEventLogger.record({
          eventType: 'creation_failed',
          identityKey: `${input.username}::${input.emailCanonical}`,
          metadata: {
            requestBody: request.body
          },
          occurredAt: clock.now().toISOString()
        });
        metricCollector.recordCreationFailure(clock.now());
      }

      next(error);
    }
  });

  return router;
}
