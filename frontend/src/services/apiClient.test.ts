/* Purpose: Verify the shared API client sends JSON requests and parses JSON responses. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { deleteJson, getJson, postJson } from './apiClient';

describe('postJson', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends a JSON POST request and returns the parsed body with status', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 201
      })
    );

    const response = await postJson<{ ok: boolean }>('/api/players/register', {
      username: 'demo'
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/players/register', {
      body: JSON.stringify({ username: 'demo' }),
      headers: {
        'content-type': 'application/json'
      },
      method: 'POST'
    });
    expect(response).toEqual({
      data: { ok: true },
      status: 201
    });
  });

  it('sends delete requests without a JSON body', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, {
        status: 204
      })
    );

    const response = await deleteJson('/api/guest/sessions/guest-1', {
      'x-guest-session-id': 'guest-1'
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/guest/sessions/guest-1', {
      headers: {
        'x-guest-session-id': 'guest-1'
      },
      method: 'DELETE'
    });
    expect(response).toEqual({
      data: {},
      status: 204
    });
  });

  it('returns an empty object when the response body is empty', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, {
        status: 204
      })
    );

    await expect(postJson('/empty', {})).resolves.toEqual({
      data: {},
      status: 204
    });
  });

  it('sends get requests without a JSON body', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200
      })
    );

    const response = await getJson<{ ok: boolean }>('/api/profile/summary', {
      'x-session-id': 'session-1'
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/profile/summary', {
      headers: {
        'x-session-id': 'session-1'
      },
      method: 'GET'
    });
    expect(response).toEqual({
      data: { ok: true },
      status: 200
    });
  });
});
