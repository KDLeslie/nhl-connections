/* Purpose: Verify the lobby-chat component barrel exports the public UC-23 components. */
import { describe, expect, it } from 'vitest';
import { LobbyChatComposer } from './LobbyChatComposer/LobbyChatComposer';
import { LobbyChatHistory } from './LobbyChatHistory/LobbyChatHistory';
import { LobbyChatPanel } from './LobbyChatPanel/LobbyChatPanel';
import {
  LobbyChatComposer as BarrelLobbyChatComposer,
  LobbyChatHistory as BarrelLobbyChatHistory,
  LobbyChatPanel as BarrelLobbyChatPanel
} from './index';

describe('lobby-chat component barrel', () => {
  it('re-exports the public lobby-chat components', () => {
    expect(BarrelLobbyChatComposer).toBe(LobbyChatComposer);
    expect(BarrelLobbyChatHistory).toBe(LobbyChatHistory);
    expect(BarrelLobbyChatPanel).toBe(LobbyChatPanel);
  });
});
