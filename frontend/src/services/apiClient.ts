/* Purpose: Provide a tiny JSON fetch wrapper for frontend auth and profile requests. */

export interface ApiClientResponse<TResponse> {
  data: TResponse;
  status: number;
}

/**
 * Send a JSON POST request and return both the parsed body and the HTTP status.
 */
export async function postJson<TResponse>(
  path: string,
  payload: unknown
): Promise<ApiClientResponse<TResponse>> {
  const response = await fetch(path, {
    body: JSON.stringify(payload),
    headers: {
      'content-type': 'application/json'
    },
    method: 'POST'
  });

  const text = await response.text();
  const data = text ? (JSON.parse(text) as TResponse) : ({} as TResponse);

  return {
    data,
    status: response.status
  };
}
