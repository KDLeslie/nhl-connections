/* Purpose: Verify the UC-39 connection-explanation barrel exports the public components. */
import { describe, expect, it } from 'vitest';
import { ConnectionExplanation as DirectConnectionExplanation } from './ConnectionExplanation';
import { ConnectionExplanationHistory as DirectConnectionExplanationHistory } from './ConnectionExplanationHistory';
import {
  ConnectionExplanation as BarrelConnectionExplanation,
  ConnectionExplanationHistory as BarrelConnectionExplanationHistory
} from './index';

describe('connection-explanation component barrel', () => {
  it('re-exports the public connection-explanation components', () => {
    expect(BarrelConnectionExplanation).toBe(DirectConnectionExplanation);
    expect(BarrelConnectionExplanationHistory).toBe(DirectConnectionExplanationHistory);
  });
});
