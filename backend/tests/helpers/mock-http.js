/* Purpose: Provide minimal request/response mocks that work with Express middleware without external packages. */
import { EventEmitter } from 'node:events';
import { Readable, Writable } from 'node:stream';

function normalizeHeaders(headers) {
  return Object.fromEntries(
    Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value])
  );
}

/**
 * Create a mock readable request for Express route testing.
 * @param {{
 *   body?: Record<string, unknown>,
 *   headers?: Record<string, string>,
 *   method?: string,
 *   url?: string
 * }} options
 */
export function createMockRequest({
  body = {},
  headers = {},
  method = 'GET',
  url = '/'
} = {}) {
  const normalizedHeaders = normalizeHeaders(headers);
  const normalizedMethod = String(method).toUpperCase();
  const bodyMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
  const payload =
    bodyMethods.has(normalizedMethod) ? Buffer.from(JSON.stringify(body), 'utf8') : null;

  if (payload && !normalizedHeaders['content-type']) {
    normalizedHeaders['content-type'] = 'application/json';
  }

  if (payload && !normalizedHeaders['content-length']) {
    normalizedHeaders['content-length'] = String(payload.length);
  }

  let sent = false;
  const socket = new EventEmitter();
  socket.destroy = () => {};
  socket.readable = true;
  socket.remoteAddress = '127.0.0.1';
  socket.writable = true;

  const request = new Readable({
    read() {
      if (sent) {
        return;
      }

      sent = true;
      if (payload) {
        this.push(payload);
      }
      this.push(null);
    }
  });

  Object.assign(request, {
    complete: false,
    connection: socket,
    headers: normalizedHeaders,
    httpVersion: '1.1',
    httpVersionMajor: 1,
    httpVersionMinor: 1,
    method: normalizedMethod,
    originalUrl: url,
    socket,
    url
  });

  request.on('end', () => {
    request.complete = true;
  });

  return request;
}

/**
 * Create a mock writable response for Express route testing.
 */
export function createMockResponse() {
  const headers = {};
  const chunks = [];
  const socket = new EventEmitter();
  socket.destroy = () => {};
  socket.writable = true;

  const response = new Writable({
    write(chunk, encoding, callback) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      callback();
    }
  });

  Object.assign(response, {
    finished: false,
    headersSent: false,
    locals: {},
    socket,
    statusCode: 200,
    statusMessage: 'OK'
  });

  response.assignSocket = () => {};
  response.detachSocket = () => {};
  response.flushHeaders = () => {
    response.headersSent = true;
  };
  response.getHeader = (name) => headers[name.toLowerCase()];
  response.getHeaders = () => ({ ...headers });
  response.removeHeader = (name) => {
    delete headers[name.toLowerCase()];
  };
  response.setHeader = (name, value) => {
    headers[name.toLowerCase()] = value;
  };
  response.writeHead = (statusCode, reasonPhrase, nextHeaders) => {
    response.statusCode = statusCode;
    if (typeof reasonPhrase === 'string') {
      response.statusMessage = reasonPhrase;
    } else if (reasonPhrase && typeof reasonPhrase === 'object') {
      Object.entries(reasonPhrase).forEach(([name, value]) => {
        response.setHeader(name, value);
      });
    }

    if (nextHeaders && typeof nextHeaders === 'object') {
      Object.entries(nextHeaders).forEach(([name, value]) => {
        response.setHeader(name, value);
      });
    }

    response.headersSent = true;
    return response;
  };
  response.write = (chunk, encoding, callback) => {
    chunks.push(
      Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, typeof encoding === 'string' ? encoding : 'utf8')
    );
    response.headersSent = true;

    if (typeof encoding === 'function') {
      encoding();
    }

    if (typeof callback === 'function') {
      callback();
    }

    return true;
  };
  response.end = (chunk, encoding, callback) => {
    if (chunk) {
      response.write(chunk, encoding);
    }

    response.finished = true;
    response.headersSent = true;
    response.emit('finish');

    if (typeof encoding === 'function') {
      encoding();
    }

    if (typeof callback === 'function') {
      callback();
    }

    return response;
  };
  response.status = (statusCode) => {
    response.statusCode = statusCode;
    return response;
  };
  response.json = (body) => {
    response.setHeader('content-type', 'application/json');
    response.end(JSON.stringify(body));
    return response;
  };
  response._getData = () => Buffer.concat(chunks).toString('utf8');
  response._getJSONData = () => {
    const body = response._getData();
    return body.length > 0 ? JSON.parse(body) : {};
  };
  response._isJSON = () =>
    String(response.getHeader('content-type') ?? '').includes('application/json');

  return response;
}
