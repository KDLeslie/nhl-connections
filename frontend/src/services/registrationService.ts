/* Purpose: Normalize backend registration responses into a UI-friendly result union. */
import { postJson } from './apiClient';

export interface FieldError {
  field: string;
  message: string;
  reason: string;
}

export interface RegistrationPayload {
  email: string;
  mfaCode?: string;
  mfaEnabled?: boolean;
  mfaSetupId?: string;
  password: string;
  username: string;
}

export interface RegistrationSuccessResult {
  accountId: string;
  idempotentReplay: boolean;
  kind: 'success';
  matchHistoryEnabled: boolean;
  message: string;
  role: 'registered_user';
  status: 'active';
}

export interface RegistrationValidationResult {
  errorCode: string;
  fieldErrors: FieldError[];
  kind: 'validation_error';
  message: string;
}

export interface RegistrationThrottleResult {
  errorCode: 'throttled';
  kind: 'throttled';
  message: string;
  retryAfterHuman: string;
  retryAfterSeconds: number;
}

export interface RegistrationFailureResult {
  errorCode: 'ACCOUNT_CREATION_FAILED';
  kind: 'creation_failure';
  message: string;
  retryable: boolean;
}

export type RegistrationResult =
  | RegistrationFailureResult
  | RegistrationSuccessResult
  | RegistrationThrottleResult
  | RegistrationValidationResult;

interface RegistrationApiSuccess {
  accountId: string;
  idempotentReplay: boolean;
  matchHistoryEnabled: boolean;
  message: string;
  role: 'registered_user';
  status: 'active';
}

interface RegistrationApiError {
  errorCode: string;
  fieldErrors?: FieldError[];
  message: string;
  retryAfterHuman?: string;
  retryAfterSeconds?: number;
  retryable?: boolean;
}

/**
 * Submit a registration request and map the backend response into UI states.
 */
export async function registerPlayer(
  payload: RegistrationPayload
): Promise<RegistrationResult> {
  const response = await postJson<RegistrationApiError | RegistrationApiSuccess>(
    '/api/players/register',
    payload
  );

  if (response.status === 200 || response.status === 201) {
    const data = response.data as RegistrationApiSuccess;
    return {
      ...data,
      kind: 'success'
    };
  }

  if (response.status === 400 || response.status === 409) {
    const data = response.data as RegistrationApiError;
    return {
      errorCode: data.errorCode,
      fieldErrors: data.fieldErrors ?? [],
      kind: 'validation_error',
      message: data.message
    };
  }

  if (response.status === 429) {
    const data = response.data as RegistrationApiError;
    return {
      errorCode: 'throttled',
      kind: 'throttled',
      message: data.message,
      retryAfterHuman:
        data.retryAfterHuman ??
        `Try again in ${data.retryAfterSeconds ?? 0} seconds.`,
      retryAfterSeconds: data.retryAfterSeconds ?? 0
    };
  }

  if (response.status === 503) {
    const data = response.data as RegistrationApiError;
    return {
      errorCode: 'ACCOUNT_CREATION_FAILED',
      kind: 'creation_failure',
      message: data.message,
      retryable: Boolean(data.retryable)
    };
  }

  throw new Error('Unexpected registration response received from the server.');
}
