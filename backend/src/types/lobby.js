/* Purpose: Define stable UC-17 lobby status, role, and error constants for routes and services. */

export const LOBBY_VISIBILITY = Object.freeze({
  PRIVATE: 'private',
  PUBLIC: 'public'
});

export const LOBBY_STATUS = Object.freeze({
  ACTIVE: 'active',
  EXPIRED: 'expired',
  PENDING: 'pending'
});

export const LOBBY_PARTICIPANT_ROLES = Object.freeze({
  HOST: 'host',
  INVITED: 'invited'
});

export const INVITE_CREDENTIAL_STATUS = Object.freeze({
  ACTIVE: 'active',
  EXPIRED: 'expired',
  INVALIDATED: 'invalidated'
});

export const LOBBY_CONNECTION_ATTEMPT_STATUS = Object.freeze({
  CONNECTED: 'connected',
  FAILED: 'failed'
});

export const LOBBY_ERROR_CODES = Object.freeze({
  DUPLICATE_REQUEST: 'DUPLICATE_REQUEST',
  INVALID_SETTINGS: 'INVALID_SETTINGS',
  LOBBY_EXPIRED: 'LOBBY_EXPIRED',
  LOBBY_FORBIDDEN: 'LOBBY_FORBIDDEN',
  LOBBY_ID_COLLISION: 'LOBBY_ID_COLLISION',
  LOBBY_NOT_FOUND: 'LOBBY_NOT_FOUND',
  PARTICIPANT_NOT_FOUND: 'PARTICIPANT_NOT_FOUND',
  PARTICIPANT_REMOVAL_FORBIDDEN: 'PARTICIPANT_REMOVAL_FORBIDDEN',
  REALTIME_CONNECT_FAILED: 'REALTIME_CONNECT_FAILED',
  REQUEST_RATE_LIMITED: 'LOBBY_RATE_LIMITED'
});
