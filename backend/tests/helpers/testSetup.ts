/* Purpose: Provide shared setup helpers for UC-08 contract and integration test bootstrap workflows. */

export interface TurnStateTestSetup {
  readonly initializedAt: string;
}

export function createTurnStateTestSetup(): TurnStateTestSetup {
  return {
    initializedAt: new Date().toISOString()
  };
}
