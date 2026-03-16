/* Purpose: Verify the lobby-chat service barrel re-exports the UC-23 client helpers. */
import { describe, expect, it } from 'vitest';
import {
  createLobbyChatEventsClient,
  getLobbyChatHistory,
  sendLobbyChatMessage
} from './lobbyChatClient';
import {
  createLobbyChatEventsClient as barrelCreateLobbyChatEventsClient,
  getLobbyChatHistory as barrelGetLobbyChatHistory,
  sendLobbyChatMessage as barrelSendLobbyChatMessage
} from './index';

describe('lobbyChat service barrel', () => {
  it('re-exports the lobby-chat client helpers', () => {
    expect(barrelCreateLobbyChatEventsClient).toBe(createLobbyChatEventsClient);
    expect(barrelGetLobbyChatHistory).toBe(getLobbyChatHistory);
    expect(barrelSendLobbyChatMessage).toBe(sendLobbyChatMessage);
  });
});
