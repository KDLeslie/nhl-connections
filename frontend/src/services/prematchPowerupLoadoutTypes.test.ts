/* Purpose: Ensure the UC-12 type module is loaded at runtime so coverage includes the file. */
import { describe, expect, it } from 'vitest';
import { PREMATCH_POWERUP_TYPES_RUNTIME_MARKER } from './prematchPowerupLoadoutTypes';

describe('prematchPowerupLoadoutTypes runtime module', () => {
  it('exposes a runtime marker export', () => {
    expect(PREMATCH_POWERUP_TYPES_RUNTIME_MARKER).toBe('prematch_powerup_types_runtime_marker');
  });
});
