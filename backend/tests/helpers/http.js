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
 * Submit a JSON request and parse the JSON response body.
 * @param {import('express').Express} baseUrl
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} headers
 */
export async function postRegistration(baseUrl, payload, headers = {}) {
  const request = httpMocks.createRequest({
    body: payload,
    headers: {
      'content-type': 'application/json',
      ...headers
    },
    method: 'POST',
    url: '/api/players/register'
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
