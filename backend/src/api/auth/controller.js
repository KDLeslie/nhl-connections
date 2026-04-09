/* Purpose: Translate HTTP auth requests into secure-login service calls and stable response payloads. */
import { ApiError } from '../error-handler.js';
import {
  validateLoginRequest,
  validateMfaSetupRequest,
  validateMfaVerifyRequest
} from './schemas.js';

/**
 * Create the auth controller.
 * @param {{
 *   loginService: ReturnType<import('../../services/auth/LoginService.js').createLoginService>,
 *   mfaTotpSetupService: ReturnType<import('../../services/auth/MfaTotpSetupService.js').createMfaTotpSetupService>,
 *   mfaVerificationService: ReturnType<import('../../services/auth/MfaVerificationService.js').createMfaVerificationService>
 * }} options
 */
export function createAuthController({
  loginService,
  mfaTotpSetupService,
  mfaVerificationService
}) {
  return {
    async login(request, response, next) {
      const validation = validateLoginRequest(request.body);
      if (!validation.isValid) {
        next(
          new ApiError({
            errorCode: 'AUTH_REQUEST_INVALID',
            fieldErrors: validation.fieldErrors,
            message: 'The login request is invalid.',
            status: 400
          })
        );
        return;
      }

      try {
        const result =
          validation.mode === 'remember_me'
            ? await loginService.loginWithRememberMeToken(validation.input)
            : await loginService.login(validation.input);

        if (result.mfaRequired) {
          response.status(202).json(result);
          return;
        }

        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },
    gameplayAccess(request, response) {
      response.status(200).json({
        access: 'granted',
        role: request.authenticatedSession.role,
        sessionId: request.authenticatedSession.sessionId
      });
    },
    logout(request, response, next) {
      try {
        const sessionId = request.headers['x-session-id'];
        if (typeof sessionId === 'string' && sessionId.length > 0) {
          loginService.logout({
            sessionId
          });
        }

        response.status(204).end();
      } catch (error) {
        next(error);
      }
    },
    async verifyMfa(request, response, next) {
      const validation = validateMfaVerifyRequest(request.body);
      if (!validation.isValid) {
        next(
          new ApiError({
            errorCode: 'AUTH_REQUEST_INVALID',
            fieldErrors: validation.fieldErrors,
            message: 'The MFA request is invalid.',
            status: 400
          })
        );
        return;
      }

      try {
        const result = await mfaVerificationService.verifyChallenge(validation.input);
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },
    async createMfaSetup(request, response, next) {
      const validation = validateMfaSetupRequest(request.body);
      if (!validation.isValid) {
        next(
          new ApiError({
            errorCode: 'AUTH_REQUEST_INVALID',
            fieldErrors: validation.fieldErrors,
            message: 'The MFA setup request is invalid.',
            status: 400
          })
        );
        return;
      }

      try {
        const result = await mfaTotpSetupService.createSetup(validation.input);
        response.status(201).json(result);
      } catch (error) {
        next(error);
      }
    }
  };
}
