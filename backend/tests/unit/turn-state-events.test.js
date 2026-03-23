/* Purpose: Close turn-state event mapping/publisher coverage for all UC-08 event variants. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  TURN_STATE_EVENT_TYPE,
  createTurnDesyncEvent,
  createTurnPauseEvent,
  createTurnResyncFailedEvent,
  createTurnStateEvent
} from '../../src/events/turnStateEvents.js';
import { createTurnStateEventsPublisher } from '../../src/events/turnStateEventsPublisher.js';

test('turn-state event factories map payload fields to the expected event contracts', () => {
  const stateEvent = createTurnStateEvent({
    activePlayerId: 'participant-1',
    activePlayerName: 'Player One',
    matchId: 'match-1',
    remainingMs: 14500,
    serverTimestamp: '2026-03-22T20:10:00.000Z',
    turnId: 'turn-8'
  });
  const desyncEvent = createTurnDesyncEvent({
    matchId: 'match-1',
    participantId: 'participant-2',
    resyncRequestedAt: '2026-03-22T20:10:01.000Z'
  });
  const resyncFailedEvent = createTurnResyncFailedEvent({
    errorMessage: 'Snapshot refresh timed out.',
    matchId: 'match-1',
    participantId: 'participant-2',
    serverTimestamp: '2026-03-22T20:10:02.000Z'
  });
  const pauseEvent = createTurnPauseEvent({
    activePlayerId: 'participant-1',
    matchId: 'match-1',
    serverTimestamp: '2026-03-22T20:10:03.000Z',
    statusMessage: 'Waiting for reconnect.',
    turnId: 'turn-8'
  });

  assert.deepEqual(stateEvent, {
    eventType: TURN_STATE_EVENT_TYPE.STATE,
    payload: {
      activePlayerId: 'participant-1',
      activePlayerName: 'Player One',
      matchId: 'match-1',
      remainingMs: 14500,
      serverTimestamp: '2026-03-22T20:10:00.000Z',
      turnId: 'turn-8'
    }
  });
  assert.deepEqual(desyncEvent, {
    eventType: TURN_STATE_EVENT_TYPE.DESYNC,
    payload: {
      matchId: 'match-1',
      participantId: 'participant-2',
      resyncRequestedAt: '2026-03-22T20:10:01.000Z'
    }
  });
  assert.deepEqual(resyncFailedEvent, {
    eventType: TURN_STATE_EVENT_TYPE.RESYNC_FAILED,
    payload: {
      errorMessage: 'Snapshot refresh timed out.',
      matchId: 'match-1',
      participantId: 'participant-2',
      serverTimestamp: '2026-03-22T20:10:02.000Z'
    }
  });
  assert.deepEqual(pauseEvent, {
    eventType: TURN_STATE_EVENT_TYPE.PAUSE,
    payload: {
      activePlayerId: 'participant-1',
      matchId: 'match-1',
      serverTimestamp: '2026-03-22T20:10:03.000Z',
      statusMessage: 'Waiting for reconnect.',
      turnId: 'turn-8'
    }
  });
});

test('turn-state publisher forwards state, desync, resync-failed, and pause events through turn channel', () => {
  const published = [];
  const turnChannel = {
    publishTurnGuessEvent(event) {
      published.push(event);
      return { accepted: true, sequence: published.length };
    }
  };
  const publisher = createTurnStateEventsPublisher({ turnChannel });

  const stateResult = publisher.publishState({
    activePlayerId: 'participant-1',
    activePlayerName: 'Player One',
    matchId: 'match-3',
    remainingMs: 9800,
    serverTimestamp: '2026-03-22T20:12:00.000Z',
    turnId: 'turn-5'
  });
  const desyncResult = publisher.publishDesync({
    matchId: 'match-3',
    participantId: 'participant-2',
    resyncRequestedAt: '2026-03-22T20:12:01.000Z'
  });
  const failedResult = publisher.publishResyncFailed({
    errorMessage: 'Recoverable transport fault.',
    matchId: 'match-3',
    participantId: 'participant-2',
    serverTimestamp: '2026-03-22T20:12:02.000Z'
  });
  const pauseResult = publisher.publishPause({
    activePlayerId: 'participant-1',
    matchId: 'match-3',
    serverTimestamp: '2026-03-22T20:12:03.000Z',
    statusMessage: 'Opponent reconnecting.',
    turnId: 'turn-5'
  });

  assert.deepEqual(stateResult, { accepted: true, sequence: 1 });
  assert.deepEqual(desyncResult, { accepted: true, sequence: 2 });
  assert.deepEqual(failedResult, { accepted: true, sequence: 3 });
  assert.deepEqual(pauseResult, { accepted: true, sequence: 4 });

  assert.deepEqual(published, [
    {
      eventType: TURN_STATE_EVENT_TYPE.STATE,
      matchId: 'match-3',
      payload: {
        activePlayerId: 'participant-1',
        activePlayerName: 'Player One',
        matchId: 'match-3',
        remainingMs: 9800,
        serverTimestamp: '2026-03-22T20:12:00.000Z',
        turnId: 'turn-5'
      }
    },
    {
      eventType: TURN_STATE_EVENT_TYPE.DESYNC,
      matchId: 'match-3',
      payload: {
        matchId: 'match-3',
        participantId: 'participant-2',
        resyncRequestedAt: '2026-03-22T20:12:01.000Z'
      }
    },
    {
      eventType: TURN_STATE_EVENT_TYPE.RESYNC_FAILED,
      matchId: 'match-3',
      payload: {
        errorMessage: 'Recoverable transport fault.',
        matchId: 'match-3',
        participantId: 'participant-2',
        serverTimestamp: '2026-03-22T20:12:02.000Z'
      }
    },
    {
      eventType: TURN_STATE_EVENT_TYPE.PAUSE,
      matchId: 'match-3',
      payload: {
        activePlayerId: 'participant-1',
        matchId: 'match-3',
        serverTimestamp: '2026-03-22T20:12:03.000Z',
        statusMessage: 'Opponent reconnecting.',
        turnId: 'turn-5'
      }
    }
  ]);
});
