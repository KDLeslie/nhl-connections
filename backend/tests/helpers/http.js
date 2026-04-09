/* Purpose: Support in-process backend HTTP tests, including direct fetch() calls, without opening sockets. */
import { createMockRequest, createMockResponse } from './mock-http.js';

const TEST_SERVER_APP = Symbol('test-server-app');
const TEST_SERVER_PREFIX = '/__test_server__';
const TEST_SERVER_REGISTRY = new Map();
let nextTestServerId = 1;
let fetchPatched = false;

function isTestServerBaseUrl(value) {
  return Boolean(value && typeof value === 'object' && TEST_SERVER_APP in value);
}

function normalizeFetchHeaders(headers = {}) {
  if (headers instanceof Headers) {
    return Object.fromEntries(headers.entries());
  }

  if (Array.isArray(headers)) {
    return Object.fromEntries(headers);
  }

  return { ...headers };
}

async function readFetchBody(body) {
  if (body == null || body === '') {
    return {};
  }

  if (typeof body === 'string') {
    return JSON.parse(body);
  }

  if (body instanceof URLSearchParams) {
    return Object.fromEntries(body.entries());
  }

  if (body instanceof Uint8Array || body instanceof ArrayBuffer) {
    return JSON.parse(Buffer.from(body).toString('utf8'));
  }

  return body;
}

function resolveTestServerRequest(urlString) {
  const url = new URL(urlString);
  if (url.hostname !== 'test-server.invalid') {
    return null;
  }

  const match = url.pathname.match(/^\/__test_server__\/(\d+)(\/.*)?$/u);
  if (!match) {
    return null;
  }

  return {
    app: TEST_SERVER_REGISTRY.get(match[1]) ?? null,
    path: `${match[2] ?? '/'}${url.search}`
  };
}

function installFetchPatch() {
  if (fetchPatched || typeof globalThis.fetch !== 'function') {
    return;
  }

  const originalFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = async (input, init = {}) => {
    const urlString =
      input instanceof Request ? input.url : input instanceof URL ? input.toString() : String(input);
    const testServerRequest = resolveTestServerRequest(urlString);

    if (!testServerRequest) {
      return originalFetch(input, init);
    }

    if (!testServerRequest.app) {
      throw new TypeError(`No in-process test server is registered for ${urlString}`);
    }

    const method = input instanceof Request ? input.method : init.method ?? 'GET';
    const headers =
      input instanceof Request
        ? Object.fromEntries(input.headers.entries())
        : normalizeFetchHeaders(init.headers);
    const body =
      input instanceof Request
        ? await readFetchBody(await input.text())
        : await readFetchBody(init.body);

    const response = await sendInProcessRequest({
      app: testServerRequest.app,
      body,
      headers,
      method,
      url: testServerRequest.path
    });

    return new Response(response.rawBody, {
      headers: response.headers,
      status: response.status
    });
  };
  fetchPatched = true;
}

async function sendInProcessRequest({
  app,
  body = {},
  headers = {},
  method,
  url
}) {
  const request = createMockRequest({
    body,
    headers: {
      ...headers,
      ...((method === 'POST' || method === 'PUT') ? { 'content-type': 'application/json' } : {})
    },
    method,
    url
  });
  const response = createMockResponse();
  request.res = response;
  response.req = request;

  await new Promise((resolve, reject) => {
    response.on('finish', resolve);
    response.on('error', reject);
    app.handle(request, response, reject);
  });

  return {
    body: response._isJSON() ? response._getJSONData() : {},
    headers: response.getHeaders(),
    rawBody: response._getData(),
    status: response.statusCode
  };
}

/**
 * Create a request target for integration and contract tests.
 * @param {import('express').Express} app
 */
export async function startTestServer(app) {
  installFetchPatch();
  const serverId = String(nextTestServerId);
  nextTestServerId += 1;
  TEST_SERVER_REGISTRY.set(serverId, app);

  const baseUrl = {
    [TEST_SERVER_APP]: app,
    [Symbol.toPrimitive]() {
      return this.toString();
    },
    toString() {
      return `http://test-server.invalid${TEST_SERVER_PREFIX}/${serverId}`;
    },
    valueOf() {
      return this.toString();
    }
  };

  return {
    app,
    baseUrl,
    async close() {
      TEST_SERVER_REGISTRY.delete(serverId);
    }
  };
}

/**
 * Submit an in-process request and parse the JSON response body when present.
 * @param {{
 *   baseUrl: import('express').Express,
 *   body?: Record<string, unknown>,
 *   headers?: Record<string, string>,
 *   method: string,
 *   url: string
 * }} options
 */
async function sendJsonRequest({
  baseUrl,
  body = {},
  headers = {},
  method,
  url
}) {
  if (isTestServerBaseUrl(baseUrl)) {
    return sendInProcessRequest({
      app: baseUrl[TEST_SERVER_APP],
      body,
      headers,
      method,
      url
    });
  }

  if (typeof baseUrl === 'string') {
    const requestHeaders = {
      ...headers,
      ...((method === 'POST' || method === 'PUT') ? { 'content-type': 'application/json' } : {})
    };
    const response = await fetch(new URL(url, baseUrl), {
      body:
        method === 'POST' || method === 'PUT'
          ? JSON.stringify(body)
          : undefined,
      headers: requestHeaders,
      method
    });
    const contentType = response.headers.get('content-type') ?? '';
    const responseBody = contentType.includes('application/json')
      ? await response.json()
      : {};

    return {
      body: responseBody,
      headers: Object.fromEntries(response.headers.entries()),
      status: response.status
    };
  }

  return sendInProcessRequest({
    app: baseUrl,
    body,
    headers,
    method,
    url
  });
}

/**
 * Send a GET request without a JSON body.
 * @param {import('express').Express} baseUrl
 * @param {string} url
 * @param {Record<string, string>} headers
 */
export async function getJson(baseUrl, url, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url
  });
}

/**
 * Fetch one participant-scoped pre-match powerup selection state snapshot.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, string>} headers
 */
export async function getPrematchPowerupSelection(baseUrl, matchId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/pre-match/powerups`
  });
}

/**
 * Save or replace one participant-scoped pre-match powerup loadout candidate.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {{ selectedPowerupIds: string[] }} payload
 * @param {Record<string, string>} headers
 */
export async function putPrematchPowerupLoadout(baseUrl, matchId, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'PUT',
    url: `/api/matches/${matchId}/pre-match/powerups/loadout`
  });
}

/**
 * Fetch participant-scoped in-match powerup availability for one active match.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, string>} headers
 */
export async function getMatchPowerups(baseUrl, matchId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/powerups`
  });
}

/**
 * Fetch participant-scoped in-match powerup inventory snapshot for one active match.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, string>} headers
 */
export async function getMatchPowerupInventory(baseUrl, matchId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/powerups/inventory`
  });
}

/**
 * Submit one in-match powerup activation request.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {{ powerupId: string, target?: Record<string, unknown> }} payload
 * @param {Record<string, string>} headers
 */
export async function postMatchPowerupActivation(baseUrl, matchId, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/matches/${matchId}/powerups/activations`
  });
}

/**
 * Request latest-snapshot-only powerup resynchronization for one participant.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postMatchPowerupResync(baseUrl, matchId, payload = {}, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/matches/${matchId}/powerups/resync`
  });
}

/**
 * Fetch one participant-scoped or admin-review powerup feedback history snapshot.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, string>} headers
 */
export async function getMatchPowerupFeedbackHistory(baseUrl, matchId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/feedback/history`
  });
}

/**
 * Fetch reconnect-time powerup feedback summaries for one participant.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, string>} headers
 */
export async function getMatchPowerupFeedbackReconnectSummary(baseUrl, matchId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/feedback/reconnect-summary`
  });
}

/**
 * Fetch non-live opponent usage review records for one participant or approved admin review session.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, string>} headers
 */
export async function getOpponentPowerupUsageReviewRecords(baseUrl, matchId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/opponent-usage/review-records`
  });
}

/**
 * Fetch reconnect-time opponent usage summaries for one participant.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, string>} headers
 */
export async function getOpponentPowerupReconnectSummary(baseUrl, matchId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/opponent-usage/reconnect-summary`
  });
}

/**
 * Request fallback recovery for one malformed or incomplete feedback payload.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {string} feedbackOutcomeId
 * @param {{ failureReason: 'malformed_payload' | 'incomplete_payload' }} payload
 * @param {Record<string, string>} headers
 */
export async function postMatchPowerupFeedbackRecover(
  baseUrl,
  matchId,
  feedbackOutcomeId,
  payload,
  headers = {}
) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/matches/${matchId}/feedback/${feedbackOutcomeId}/recover`
  });
}

/**
 * Submit a JSON request to the guest-session start endpoint.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postGuestSession(baseUrl, payload = {}, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: '/api/guest/sessions'
  });
}

/**
 * Submit a retry-start request for an existing guest session.
 * @param {import('express').Express} baseUrl
 * @param {string} guestSessionId
 * @param {Record<string, string>} headers
 */
export async function postGuestRetryStart(baseUrl, guestSessionId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'POST',
    url: `/api/guest/sessions/${guestSessionId}/retry-start`
  });
}

/**
 * End an existing guest session.
 * @param {import('express').Express} baseUrl
 * @param {string} guestSessionId
 * @param {Record<string, string>} headers
 */
export async function deleteGuestSession(baseUrl, guestSessionId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'DELETE',
    url: `/api/guest/sessions/${guestSessionId}`
  });
}

/**
 * Submit a JSON request and parse the JSON response body.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postRegistration(baseUrl, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: '/api/players/register'
  });
}

/**
 * Submit a secure-login request.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postLogin(baseUrl, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: '/api/auth/login'
  });
}

/**
 * Submit a one-time MFA verification request.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postMfaVerify(baseUrl, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: '/api/auth/login/mfa/verify'
  });
}

/**
 * Create a pending TOTP setup for registration MFA provisioning.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postMfaSetup(baseUrl, payload = {}, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: '/api/auth/mfa/setup'
  });
}

/**
 * Submit a logout request for an authenticated session.
 * @param {import('express').Express} baseUrl
 * @param {string} sessionId
 */
export async function postLogout(baseUrl, sessionId) {
  return sendJsonRequest({
    baseUrl,
    headers: {
      'x-session-id': sessionId
    },
    method: 'POST',
    url: '/api/auth/logout'
  });
}

/**
 * Request the protected gameplay route with the provided headers.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, string>} headers
 */
export async function getProtectedGameplay(baseUrl, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: '/api/auth/protected/gameplay'
  });
}

/**
 * Request the player profile summary with the provided session headers.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, string>} headers
 */
export async function getProfileSummary(baseUrl, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: '/api/profile/summary'
  });
}

/**
 * Request the player full profile history with the provided session headers.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, string>} headers
 */
export async function getProfileHistory(baseUrl, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: '/api/profile/history'
  });
}

/**
 * Ensure the current player's competitive rating exists for one requested context.
 * @param {import('express').Express} baseUrl
 * @param {{ requestedContext: 'competitive_profile' | 'ranked_queue' | 'ranked_match' }} payload
 * @param {Record<string, string>} headers
 */
export async function postCompetitiveRatingEnsure(baseUrl, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: '/api/competitive-rating/ensure'
  });
}

/**
 * Trigger UC-26 rating processing for a finalized ranked match.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postMatchRatingOutcomeProcess(baseUrl, matchId, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/ranked-matches/${matchId}/rating-outcomes/process`
  });
}

/**
 * Retrieve a UC-26 post-match rating outcome for the requesting participant.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, string>} headers
 */
export async function getMatchRatingOutcome(baseUrl, matchId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/ranked-matches/${matchId}/rating-outcome`
  });
}

/**
 * Retrieve the current persistent competitive rating for a registered account.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, string>} headers
 */
export async function getCompetitiveRating(baseUrl, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: '/api/competitive-rating'
  });
}

/**
 * Enter the ranked matchmaking queue for UC-28.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postRankedMatchmakingRequest(baseUrl, payload = {}, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: '/api/matchmaking/ranked/requests'
  });
}

/**
 * Submit a UC-40 realtime action.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postRealtimeMatchAction(baseUrl, matchId, payload = {}, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/matches/${matchId}/actions`
  });
}

/**
 * Request UC-40 join-session bootstrap.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postJoinMatchSession(baseUrl, matchId, payload = {}, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/matches/${matchId}/join-session`
  });
}

/**
 * Request UC-40 resync bootstrap.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postRealtimeMatchResync(baseUrl, matchId, payload = {}, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/matches/${matchId}/resync`
  });
}

/**
 * Request a UC-46 reconnect attempt.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postMatchReconnect(baseUrl, matchId, payload = {}, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/matches/${matchId}/reconnect`
  });
}

/**
 * Request UC-46 disconnect diagnostics summary.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, string>} headers
 */
export async function getDisconnectDiagnostics(baseUrl, matchId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/disconnect-diagnostics`
  });
}

/**
 * Read UC-40 operational signals.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {string} queryString
 * @param {Record<string, string>} headers
 */
export async function getOperationalSignals(baseUrl, matchId, queryString = '', headers = {}) {
  return getJson(
    baseUrl,
    `/api/matches/${matchId}/operational-signals${queryString}`,
    headers
  );
}

/**
 * Read the UC-40 reliability summary.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, string>} headers
 */
export async function getReliabilitySummary(baseUrl, matchId, headers = {}) {
  return getJson(baseUrl, `/api/matches/${matchId}/reliability-summary`, headers);
}

/**
 * Read one ranked matchmaking request status for UC-28.
 * @param {import('express').Express} baseUrl
 * @param {string} requestId
 * @param {Record<string, string>} headers
 */
export async function getRankedMatchmakingRequest(baseUrl, requestId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matchmaking/ranked/requests/${requestId}`
  });
}

/**
 * Submit a UC-41 concurrent-matchmaking request.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postMatchmakingRequest(baseUrl, payload = {}, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: '/api/matchmaking/requests'
  });
}

/**
 * Read one UC-41 concurrent-matchmaking request status.
 * @param {import('express').Express} baseUrl
 * @param {string} requestId
 * @param {Record<string, string>} headers
 */
export async function getMatchmakingRequest(baseUrl, requestId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matchmaking/requests/${requestId}`
  });
}

/**
 * Retry one UC-41 concurrent-matchmaking request.
 * @param {import('express').Express} baseUrl
 * @param {string} requestId
 * @param {Record<string, string>} headers
 */
export async function postMatchmakingRetry(baseUrl, requestId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'POST',
    url: `/api/matchmaking/requests/${requestId}/retry`
  });
}

/**
 * Read the UC-41 policy profile.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, string>} headers
 */
export async function getMatchmakingPolicyProfile(baseUrl, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: '/api/matchmaking/policy-profile'
  });
}

/**
 * Read the UC-41 operational summary.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, string>} headers
 */
export async function getMatchmakingOperationalSummary(baseUrl, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: '/api/matchmaking/operational-summary'
  });
}

/**
 * Leave one ranked matchmaking request for UC-28.
 * @param {import('express').Express} baseUrl
 * @param {string} requestId
 * @param {Record<string, string>} headers
 */
export async function deleteRankedMatchmakingRequest(baseUrl, requestId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'DELETE',
    url: `/api/matchmaking/ranked/requests/${requestId}`
  });
}

/**
 * Retrieve one competitive leaderboard view for UC-29 contract and integration tests.
 * @param {import('express').Express} baseUrl
 * @param {{
 *   scope?: 'global' | 'regional' | 'seasonal',
 *   qualifier?: string,
 *   source?: 'page_open' | 'view_switch' | 'auto_retry' | 'manual_retry'
 * }} query
 * @param {Record<string, string>} headers
 */
export async function getCompetitiveLeaderboard(baseUrl, query = {}, headers = {}) {
  const scope = query.scope ?? 'global';
  const source = query.source ?? 'page_open';
  const qualifier = typeof query.qualifier === 'string' ? query.qualifier : undefined;

  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/leaderboards/competitive${createQueryString({
      ...(qualifier === undefined ? {} : { qualifier }),
      scope,
      source
    })}`
  });
}

/**
 * Retrieve one match-scoped participant-rating view for UC-27.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {{
 *   phase?: 'in_match' | 'pre_match',
 *   source?: 'auto_retry' | 'manual_retry' | 'panel_open' | 'panel_refresh' | 'reconnect_reload' | 'roster_open'
 * }} query
 * @param {Record<string, string>} headers
 */
export async function getMatchParticipantRatings(baseUrl, matchId, query = {}, headers = {}) {
  const phase = query.phase ?? 'in_match';
  const source = query.source ?? 'panel_open';

  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${encodeURIComponent(matchId)}/participants/ratings${createQueryString({
      phase,
      source
    })}`
  });
}

/**
 * Request the current friends list summary for a registered session.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, string>} headers
 */
export async function getFriendsSummary(baseUrl, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: '/api/friends'
  });
}

/**
 * Load one direct-message thread for a confirmed friend.
 * @param {import('express').Express} baseUrl
 * @param {string} friendId
 * @param {Record<string, string>} headers
 */
export async function getDirectMessageThread(baseUrl, friendId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/friends/${friendId}/dm-thread`
  });
}

/**
 * Hide one direct-message thread locally for the requester.
 * @param {import('express').Express} baseUrl
 * @param {string} friendId
 * @param {Record<string, string>} headers
 */
export async function deleteDirectMessageThread(baseUrl, friendId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'DELETE',
    url: `/api/friends/${friendId}/dm-thread`
  });
}

/**
 * Send one direct message to a confirmed friend.
 * @param {import('express').Express} baseUrl
 * @param {string} friendId
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postDirectMessage(baseUrl, friendId, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/friends/${friendId}/dm-thread/messages`
  });
}

/**
 * Load one direct-message moderation event as an admin reviewer.
 * @param {import('express').Express} baseUrl
 * @param {string} eventId
 * @param {Record<string, string>} headers
 */
export async function getDirectMessageModerationEvent(baseUrl, eventId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/admin/direct-message-moderation-events/${eventId}`
  });
}

/**
 * Request the current registered player's actionable private-lobby invite inbox.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, string>} headers
 */
export async function getReceivedLobbyInvites(baseUrl, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: '/api/lobby-invites/received'
  });
}

/**
 * Search active registered users for the add-friend flow.
 * @param {import('express').Express} baseUrl
 * @param {string} query
 * @param {Record<string, string>} headers
 */
export async function searchFriends(baseUrl, query, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/friends/search${createQueryString({ q: query })}`
  });
}

/**
 * Create a new friend request for the current registered session.
 * @param {import('express').Express} baseUrl
 * @param {{ username: string }} payload
 * @param {Record<string, string>} headers
 */
export async function postFriendRequest(baseUrl, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: '/api/friends/requests'
  });
}

/**
 * Accept a pending friend request.
 * @param {import('express').Express} baseUrl
 * @param {string} requestId
 * @param {Record<string, string>} headers
 */
export async function postAcceptFriendRequest(baseUrl, requestId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: {},
    headers,
    method: 'POST',
    url: `/api/friends/requests/${requestId}/accept`
  });
}

/**
 * Decline a pending friend request.
 * @param {import('express').Express} baseUrl
 * @param {string} requestId
 * @param {Record<string, string>} headers
 */
export async function postDeclineFriendRequest(baseUrl, requestId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: {},
    headers,
    method: 'POST',
    url: `/api/friends/requests/${requestId}/decline`
  });
}

/**
 * Remove an existing friend relationship.
 * @param {import('express').Express} baseUrl
 * @param {string} friendUserId
 * @param {Record<string, string>} headers
 */
export async function deleteFriend(baseUrl, friendUserId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'DELETE',
    url: `/api/friends/${friendUserId}`
  });
}

function createQueryString(query = {}) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) {
      params.set(key, String(value));
    }
  }

  const stringified = params.toString();
  return stringified.length > 0 ? `?${stringified}` : '';
}

/**
 * Submit a privileged graph-ingestion batch.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postGraphIngestionBatch(baseUrl, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: '/api/admin/graph-ingestion/batches'
  });
}

/**
 * Fetch graph-ingestion batch status.
 * @param {import('express').Express} baseUrl
 * @param {string} batchId
 * @param {Record<string, string>} headers
 */
export async function getGraphIngestionBatchStatus(baseUrl, batchId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/admin/graph-ingestion/batches/${batchId}`
  });
}

/**
 * Trigger retry for failed relationship writes in a batch.
 * @param {import('express').Express} baseUrl
 * @param {string} batchId
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postGraphRetryFailures(baseUrl, batchId, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/admin/graph-ingestion/batches/${batchId}/retry-failures`
  });
}

/**
 * Query the validation-safe player-relationship endpoint.
 * @param {import('express').Express} baseUrl
 * @param {{ playerAId: string, playerBId: string }} query
 * @param {Record<string, string>} headers
 */
export async function getValidationPlayerRelationship(baseUrl, query, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/internal/validation/player-relationships${createQueryString(query)}`
  });
}

/**
 * Submit a dataset-refresh start request.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postDatasetRefreshRun(baseUrl, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: '/api/admin/dataset-refresh/runs'
  });
}

/**
 * Fetch one dataset-refresh status payload.
 * @param {import('express').Express} baseUrl
 * @param {string} refreshRunId
 * @param {Record<string, string>} headers
 */
export async function getDatasetRefreshRunStatus(baseUrl, refreshRunId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/admin/dataset-refresh/runs/${refreshRunId}`
  });
}

/**
 * Fetch the authoritative dataset selected for a validation context.
 * @param {import('express').Express} baseUrl
 * @param {{ matchId?: string, requestContext: string }} query
 * @param {Record<string, string>} headers
 */
export async function getActiveValidationDataset(baseUrl, query, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/internal/validation/active-dataset${createQueryString(query)}`
  });
}

/**
 * Submit a UC-35 match connection for authoritative validation.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postMatchSubmission(baseUrl, matchId, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/matches/${matchId}/submissions`
  });
}

/**
 * Resolve one authoritative turn-timeout outcome for the current or supplied turn.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {{ turnId?: string }} payload
 * @param {Record<string, string>} headers
 */
export async function postMatchTimeout(baseUrl, matchId, payload = {}, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/matches/${matchId}/timeout`
  });
}

/**
 * Fetch one timeout result by match and optional turn id scope.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {{ turnId?: string }} query
 * @param {Record<string, string>} headers
 */
export async function getMatchTimeout(baseUrl, matchId, query = {}, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/timeout${createQueryString(query)}`
  });
}

/**
 * Fetch one authoritative timer resync snapshot for timeout drift recovery.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {{ turnId?: string }} query
 * @param {Record<string, string>} headers
 */
export async function getMatchTimeoutResync(baseUrl, matchId, query = {}, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/timeout/resync${createQueryString(query)}`
  });
}

/**
 * Submit one UC-07 turn guess for the active turn timer.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {string} turnId
 * @param {{ inputText: string }} payload
 * @param {Record<string, string>} headers
 */
export async function postTurnGuess(baseUrl, matchId, turnId, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/matches/${matchId}/turns/${turnId}/guesses`
  });
}

/**
 * Resolve an ambiguous submission by selecting one candidate identity.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {string} submissionId
 * @param {{ candidateId: string }} payload
 * @param {Record<string, string>} headers
 */
export async function postMatchSubmissionResolveAmbiguity(
  baseUrl,
  matchId,
  submissionId,
  payload,
  headers = {}
) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/matches/${matchId}/submissions/${submissionId}/resolve-ambiguity`
  });
}

/**
 * Fetch the UC-44 retry status for a submission-scoped unavailable flow.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {string} submissionId
 * @param {Record<string, string>} headers
 */
export async function getMatchSubmissionRetryStatus(baseUrl, matchId, submissionId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/submissions/${submissionId}/retry-status`
  });
}

/**
 * Cancel one active submission-scoped UC-44 flow.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {string} submissionId
 * @param {Record<string, string>} headers
 */
export async function postMatchSubmissionCancel(baseUrl, matchId, submissionId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: {},
    headers,
    method: 'POST',
    url: `/api/matches/${matchId}/submissions/${submissionId}/cancel`
  });
}

/**
 * Fetch the UC-45 dependency evaluation record for a submission.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {string} submissionId
 * @param {Record<string, string>} headers
 */
export async function getSubmissionDependencyEvaluation(
  baseUrl,
  matchId,
  submissionId,
  headers = {}
) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/submissions/${submissionId}/dependency-evaluation`
  });
}

/**
 * Fetch UC-44 submission-level operational signals.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {string} submissionId
 * @param {Record<string, string>} headers
 */
export async function getMatchSubmissionOperationalSignals(
  baseUrl,
  matchId,
  submissionId,
  headers = {}
) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/submissions/${submissionId}/operational-signals`
  });
}

/**
 * Fetch the presentation-ready turn state for an authorized match participant.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {{ recentLimit?: number }} query
 * @param {Record<string, string>} headers
 */
export async function getMatchTurnState(baseUrl, matchId, query = {}, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/turn-state${createQueryString(query)}`
  });
}

/**
 * Fetch the authoritative chain snapshot for one active match participant.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {{ reason?: string }} query
 * @param {Record<string, string>} headers
 */
export async function getMatchChainSnapshot(baseUrl, matchId, query = {}, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/chain${createQueryString(query)}`
  });
}

/**
 * Fetch the read-only turn state for an authorized spectator.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {{ recentLimit?: number }} query
 * @param {Record<string, string>} headers
 */
export async function getSpectatorTurnState(baseUrl, matchId, query = {}, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/spectator/turn-state${createQueryString(query)}`
  });
}

/**
 * Fetch the authoritative spectator chain snapshot.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, string>} headers
 */
export async function getSpectatorChain(baseUrl, matchId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/spectator/chain`
  });
}

/**
 * Fetch on-demand evidence for one spectator chain entry.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {number} entryIndex
 * @param {Record<string, string>} headers
 */
export async function getSpectatorChainEvidence(baseUrl, matchId, entryIndex, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/spectator/chain/links/${entryIndex}/evidence`
  });
}

/**
 * Fetch spectator-visible powerup activity for one match.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, string>} headers
 */
export async function getSpectatorPowerupFeed(baseUrl, matchId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/spectator/powerups/feed`
  });
}

/**
 * Search match-eligible player suggestions for the turn-submission UI.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {{ limit?: number, q: string }} query
 * @param {Record<string, string>} headers
 */
export async function getMatchPlayerSearch(baseUrl, matchId, query, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/player-search${createQueryString(query)}`
  });
}

/**
 * Fetch an accepted submission's evidence reference.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {string} submissionId
 * @param {Record<string, string>} headers
 */
export async function getSubmissionEvidenceReference(baseUrl, matchId, submissionId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/submissions/${submissionId}/evidence-reference`
  });
}

/**
 * Fetch the additional valid metadata contexts for an accepted submission.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {string} submissionId
 * @param {Record<string, string>} headers
 */
export async function getSubmissionConnectionContexts(
  baseUrl,
  matchId,
  submissionId,
  headers = {}
) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/submissions/${submissionId}/connection-contexts`
  });
}

/**
 * Fetch the stored historical metadata snapshot for an accepted submission.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {string} submissionId
 * @param {Record<string, string>} headers
 */
export async function getSubmissionConnectionMetadataHistory(
  baseUrl,
  matchId,
  submissionId,
  headers = {}
) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/history/${submissionId}/connection-metadata`
  });
}

/**
 * Fetch the additional supporting explanation records for an accepted submission.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {string} submissionId
 * @param {Record<string, string>} headers
 */
export async function getSubmissionConnectionExplanationSupportingRecords(
  baseUrl,
  matchId,
  submissionId,
  headers = {}
) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/submissions/${submissionId}/connection-explanations/supporting-records`
  });
}

/**
 * Fetch the stored historical explanation snapshot for an accepted submission.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {string} submissionId
 * @param {Record<string, string>} headers
 */
export async function getSubmissionConnectionExplanationHistory(
  baseUrl,
  matchId,
  submissionId,
  headers = {}
) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/history/${submissionId}/connection-explanation`
  });
}

/**
 * Submit a private-lobby creation request.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postPrivateLobbyCreate(baseUrl, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: '/api/lobbies/private'
  });
}

/**
 * Join an existing private lobby by invite code.
 * @param {import('express').Express} baseUrl
 * @param {{ inviteCode: string }} payload
 * @param {Record<string, string>} headers
 */
export async function postPrivateLobbyJoin(baseUrl, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: '/api/lobbies/private/join'
  });
}

/**
 * Read the latest private-lobby state snapshot for an active participant.
 * @param {import('express').Express} baseUrl
 * @param {string} lobbyId
 * @param {string} participantId
 * @param {Record<string, string>} headers
 */
export async function getPrivateLobbyState(baseUrl, lobbyId, participantId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/lobbies/private/${lobbyId}/state${createQueryString({ participantId })}`
  });
}

/**
 * Read the participant-scoped private-lobby powerup loadout.
 * @param {import('express').Express} baseUrl
 * @param {string} lobbyId
 * @param {Record<string, string>} headers
 */
export async function getPrivateLobbyPowerupLoadout(baseUrl, lobbyId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/lobbies/private/${lobbyId}/powerups/loadout`
  });
}

/**
 * Save the participant-scoped private-lobby powerup loadout.
 * @param {import('express').Express} baseUrl
 * @param {string} lobbyId
 * @param {{ selectedPowerupIds: string[] }} payload
 * @param {Record<string, string>} headers
 */
export async function putPrivateLobbyPowerupLoadout(baseUrl, lobbyId, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'PUT',
    url: `/api/lobbies/private/${lobbyId}/powerups/loadout`
  });
}

/**
 * Read the recent chat history for an active lobby participant.
 * @param {import('express').Express} baseUrl
 * @param {string} lobbyId
 * @param {Record<string, string>} headers
 */
export async function getLobbyChatHistory(baseUrl, lobbyId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/lobbies/${lobbyId}/chat/messages`
  });
}

/**
 * Submit a lobby chat message for an active participant.
 * @param {import('express').Express} baseUrl
 * @param {string} lobbyId
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postLobbyChatMessage(baseUrl, lobbyId, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/lobbies/${lobbyId}/chat/messages`
  });
}

/**
 * Stop hosting a private lobby and close it for all participants.
 * @param {import('express').Express} baseUrl
 * @param {string} lobbyId
 * @param {Record<string, string>} headers
 */
export async function deletePrivateLobby(baseUrl, lobbyId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'DELETE',
    url: `/api/lobbies/private/${lobbyId}`
  });
}

/**
 * Regenerate an invite for an existing private lobby.
 * @param {import('express').Express} baseUrl
 * @param {string} lobbyId
 * @param {Record<string, string>} headers
 */
export async function postPrivateLobbyInviteRegenerate(baseUrl, lobbyId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'POST',
    url: `/api/lobbies/private/${lobbyId}/invite/regenerate`
  });
}

/**
 * Remove a participant from a private lobby.
 * @param {import('express').Express} baseUrl
 * @param {string} lobbyId
 * @param {string} participantId
 * @param {Record<string, string>} headers
 */
export async function deletePrivateLobbyParticipant(baseUrl, lobbyId, participantId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'DELETE',
    url: `/api/lobbies/private/${lobbyId}/participants/${participantId}`
  });
}

/**
 * Fetch the inviteable friend list for a lobby.
 * @param {import('express').Express} baseUrl
 * @param {string} lobbyId
 * @param {Record<string, string>} headers
 */
export async function getLobbyInviteFriends(baseUrl, lobbyId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/lobbies/${lobbyId}/friends`
  });
}

/**
 * Fetch the inviteable friends list for one active match spectate flow.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, string>} headers
 */
export async function getSpectateInviteFriends(baseUrl, matchId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/matches/${matchId}/spectate-friends`
  });
}

/**
 * Create one or more lobby-friend invites.
 * @param {import('express').Express} baseUrl
 * @param {string} lobbyId
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postLobbyInvites(baseUrl, lobbyId, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/lobbies/${lobbyId}/invites`
  });
}

/**
 * Accept an existing lobby-friend invite.
 * @param {import('express').Express} baseUrl
 * @param {string} lobbyId
 * @param {string} inviteId
 * @param {Record<string, string>} headers
 */
export async function postLobbyInviteAccept(baseUrl, lobbyId, inviteId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'POST',
    url: `/api/lobbies/${lobbyId}/invites/${inviteId}/accept`
  });
}

/**
 * Create one or more spectate invites for an active match.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postSpectateInvites(baseUrl, matchId, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/matches/${matchId}/spectate-invites`
  });
}

/**
 * Accept one existing spectate invite.
 * @param {import('express').Express} baseUrl
 * @param {string} matchId
 * @param {string} inviteId
 * @param {Record<string, string>} headers
 */
export async function postSpectateInviteAccept(baseUrl, matchId, inviteId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'POST',
    url: `/api/matches/${matchId}/spectate-invites/${inviteId}/accept`
  });
}

/**
 * Connect a host to an existing private lobby.
 * @param {import('express').Express} baseUrl
 * @param {string} lobbyId
 * @param {Record<string, string>} headers
 */
export async function postPrivateLobbyConnect(baseUrl, lobbyId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'POST',
    url: `/api/lobbies/private/${lobbyId}/connect`
  });
}

/**
 * Start a private lobby match as the host.
 * @param {import('express').Express} baseUrl
 * @param {string} lobbyId
 * @param {Record<string, string>} headers
 */
export async function postPrivateLobbyStartMatch(baseUrl, lobbyId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'POST',
    url: `/api/lobbies/private/${lobbyId}/start-match`
  });
}

/**
 * Create a new public lobby.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postPublicLobbyCreate(baseUrl, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: '/api/lobbies/public'
  });
}

/**
 * Submit a public-lobby matchmaking request.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postPublicLobbyJoin(baseUrl, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: '/api/lobbies/public/join'
  });
}

/**
 * Submit a UC-05 join-match request.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postMatchJoin(baseUrl, payload, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: '/api/matches/join'
  });
}

/**
 * Read the latest public-lobby snapshot for an assigned participant.
 * @param {import('express').Express} baseUrl
 * @param {string} lobbyId
 * @param {{ participantId?: string }} query
 * @param {Record<string, string>} headers
 */
export async function getPublicLobbyState(baseUrl, lobbyId, query = {}, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/lobbies/public/${lobbyId}/state${createQueryString(query)}`
  });
}

/**
 * Leave a public lobby as the assigned participant.
 * @param {import('express').Express} baseUrl
 * @param {string} lobbyId
 * @param {string} participantId
 * @param {Record<string, string>} headers
 */
export async function deletePublicLobbyParticipant(baseUrl, lobbyId, participantId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'DELETE',
    url: `/api/lobbies/public/${lobbyId}/participants/${participantId}`
  });
}

/**
 * Start a new single-player practice attempt.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, string>} headers
 */
export async function postStartSinglePlayerPractice(baseUrl, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: {},
    headers,
    method: 'POST',
    url: '/api/practice/single-player/start'
  });
}

/**
 * Read the current single-player practice state.
 * @param {import('express').Express} baseUrl
 * @param {string} practiceAttemptId
 * @param {Record<string, string>} headers
 */
export async function getSinglePlayerPracticeState(baseUrl, practiceAttemptId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/practice/single-player/${practiceAttemptId}`
  });
}

/**
 * Read the UC-33 full-path review payload for one single-player practice attempt.
 * @param {import('express').Express} baseUrl
 * @param {string} practiceAttemptId
 * @param {Record<string, string>} headers
 */
export async function getSinglePlayerPracticeFullPath(baseUrl, practiceAttemptId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/practice/single-player/attempts/${practiceAttemptId}/full-path`
  });
}

/**
 * Search player suggestions for an active single-player practice attempt.
 * @param {import('express').Express} baseUrl
 * @param {string} practiceAttemptId
 * @param {{ limit?: number, q?: string }} query
 * @param {Record<string, string>} headers
 */
export async function getSinglePlayerPracticePlayerSearch(
  baseUrl,
  practiceAttemptId,
  query,
  headers = {}
) {
  return sendJsonRequest({
    baseUrl,
    headers,
    method: 'GET',
    url: `/api/practice/single-player/${practiceAttemptId}/player-search${createQueryString(query)}`
  });
}

/**
 * Submit one single-player practice connection guess.
 * @param {import('express').Express} baseUrl
 * @param {string} practiceAttemptId
 * @param {{ submittedCanonicalPlayerId?: string, submittedPlayerText: string }} payload
 * @param {Record<string, string>} headers
 */
export async function postSinglePlayerPracticeSubmission(
  baseUrl,
  practiceAttemptId,
  payload,
  headers = {}
) {
  return sendJsonRequest({
    baseUrl,
    body: payload,
    headers,
    method: 'POST',
    url: `/api/practice/single-player/${practiceAttemptId}/submissions`
  });
}

/**
 * Give up one active single-player practice attempt and unlock optimal-solution review.
 * @param {import('express').Express} baseUrl
 * @param {string} practiceAttemptId
 * @param {Record<string, string>} headers
 */
export async function postGiveUpSinglePlayerPractice(baseUrl, practiceAttemptId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: {},
    headers,
    method: 'POST',
    url: `/api/practice/single-player/${practiceAttemptId}/give-up`
  });
}

/**
 * Close the UC-33 full-path review flow for one practice attempt.
 * @param {import('express').Express} baseUrl
 * @param {string} practiceAttemptId
 * @param {Record<string, string>} headers
 */
export async function postCloseSinglePlayerPracticeFullPath(
  baseUrl,
  practiceAttemptId,
  headers = {}
) {
  return sendJsonRequest({
    baseUrl,
    body: {},
    headers,
    method: 'POST',
    url: `/api/practice/single-player/attempts/${practiceAttemptId}/full-path/close`
  });
}

/**
 * Exit one single-player practice attempt.
 * @param {import('express').Express} baseUrl
 * @param {string} practiceAttemptId
 * @param {Record<string, string>} headers
 */
export async function postExitSinglePlayerPractice(baseUrl, practiceAttemptId, headers = {}) {
  return sendJsonRequest({
    baseUrl,
    body: {},
    headers,
    method: 'POST',
    url: `/api/practice/single-player/${practiceAttemptId}/exit`
  });
}
