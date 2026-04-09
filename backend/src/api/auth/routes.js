/* Purpose: Register secure-login endpoints and the protected gameplay guard in one router. */
import express from 'express';
import { createAuthController } from './controller.js';

/**
 * Create the auth router.
 * @param {{
 *   loginService: ReturnType<import('../../services/auth/LoginService.js').createLoginService>,
 *   mfaTotpSetupService: ReturnType<import('../../services/auth/MfaTotpSetupService.js').createMfaTotpSetupService>,
 *   mfaVerificationService: ReturnType<import('../../services/auth/MfaVerificationService.js').createMfaVerificationService>,
 *   sessionValidityGuard: ReturnType<import('../../services/auth/SessionValidityGuard.js').createSessionValidityGuard>
 * }} options
 */
export function createAuthRouter({
  loginService,
  mfaTotpSetupService,
  mfaVerificationService,
  sessionValidityGuard
}) {
  const router = express.Router();
  const controller = createAuthController({
    loginService,
    mfaTotpSetupService,
    mfaVerificationService
  });

  router.post('/login', (request, response, next) => {
    controller.login(request, response, next);
  });
  router.post('/login/mfa/verify', (request, response, next) => {
    controller.verifyMfa(request, response, next);
  });
  router.post('/mfa/setup', (request, response, next) => {
    controller.createMfaSetup(request, response, next);
  });
  router.post('/logout', (request, response, next) => {
    controller.logout(request, response, next);
  });
  router.get(
    '/protected/gameplay',
    sessionValidityGuard.requireRegisteredGameplaySession(),
    (request, response) => controller.gameplayAccess(request, response)
  );

  return router;
}
