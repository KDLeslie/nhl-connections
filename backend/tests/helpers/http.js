/* Purpose: Send in-process HTTP requests against the Express app without opening sockets. */
import { EventEmitter } from 'node:events';
import httpMocks from 'node-mocks-http';

/**
 * Create a request target for integration and contract tests.
 * @param {import('express').Express} app
 */
export async function startTestServer(app) {
  return {
    baseUrl: app,
    async close() {}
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
  const request = httpMocks.createRequest({
    body,
    headers: {
      ...headers,
      ...(method === 'POST' ? { 'content-type': 'application/json' } : {})
    },
    method,
    url
  });
  const response = httpMocks.createResponse({
    eventEmitter: EventEmitter
  });

  await new Promise((resolve, reject) => {
    response.on('finish', resolve);
    response.on('error', reject);
    baseUrl.handle(request, response, reject);
  });

  return {
    body: response._isJSON() ? response._getJSONData() : {},
    status: response.statusCode
  };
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
