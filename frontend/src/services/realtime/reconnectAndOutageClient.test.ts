/* Purpose: Verify UC-40 reconnect retry, terminal unsynchronized, outage, and recovery client state transitions. */
import { describe, expect, it } from 'vitest';
import {
  applyOutageRejectedState,
  applyReconnectAttempt,
  applyReconnectRecoveredState,
  createInitialReconnectState
} from './reconnectAndOutageClient';

describe('reconnectAndOutageClient', () => {
  it('steps through retries and eventually reaches the unsynchronized terminal state', () => {
    let state = createInitialReconnectState();

    for (let attempt = 0; attempt < 6; attempt += 1) {
      state = applyReconnectAttempt(state);
    }

    expect(state.mode).toBe('unsynchronized');
    expect(state.canRetry).toBe(false);
  });

  it('maps outage rejection messaging and then returns to connected after recovery', () => {
    const outageState = applyOutageRejectedState();
    const recovered = applyReconnectRecoveredState();

    expect(outageState.retryMessage).toContain('service temporarily unavailable');
    expect(recovered.mode).toBe('connected');
    expect(recovered.retryMessage).toBeNull();
  });
});
