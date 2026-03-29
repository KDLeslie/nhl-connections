/* Purpose: Provide a tiny JSON fetch wrapper for frontend auth and profile requests. */

export interface ApiClientResponse<TResponse> {
  data: TResponse;
  status: number;
}

/**
 * Send a JSON request and return both the parsed body and the HTTP status.
 */
async function requestJson<TResponse>(
  path: string,
  method: 'DELETE' | 'GET' | 'POST' | 'PUT',
  payload?: unknown,
  headers: Record<string, string> = {}
): Promise<ApiClientResponse<TResponse>> {
  const requestHeaders =
    payload === undefined
      ? headers
      : {
          'content-type': 'application/json',
          ...headers
        };
  const response = await fetch(path, {
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
    headers: requestHeaders,
    method
  });

  const text = await response.text();
  const data = text ? (JSON.parse(text) as TResponse) : ({} as TResponse);

  return {
    data,
    status: response.status
  };
}

/**
 * Send a JSON POST request and return both the parsed body and the HTTP status.
 */
export async function postJson<TResponse>(
  path: string,
  payload: unknown,
  headers: Record<string, string> = {}
): Promise<ApiClientResponse<TResponse>> {
  return requestJson(path, 'POST', payload, headers);
}

/**
 * Send a JSON PUT request and return both the parsed body and the HTTP status.
 */
export async function putJson<TResponse>(
  path: string,
  payload: unknown,
  headers: Record<string, string> = {}
): Promise<ApiClientResponse<TResponse>> {
  return requestJson(path, 'PUT', payload, headers);
}

/**
 * Send a JSON DELETE request and return both the parsed body and the HTTP status.
 */
export async function deleteJson<TResponse>(
  path: string,
  headers: Record<string, string> = {}
): Promise<ApiClientResponse<TResponse>> {
  return requestJson(path, 'DELETE', undefined, headers);
}

/**
 * Send a JSON GET request and return both the parsed body and the HTTP status.
 */
export async function getJson<TResponse>(
  path: string,
  headers: Record<string, string> = {}
): Promise<ApiClientResponse<TResponse>> {
  return requestJson(path, 'GET', undefined, headers);
}
