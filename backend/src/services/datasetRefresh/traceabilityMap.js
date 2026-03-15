/* Purpose: Capture the UC-38 requirement, scenario, and acceptance-test traceability mapping. */

export const DATASET_REFRESH_TRACEABILITY_MAP = Object.freeze({
  US1: {
    acceptanceTests: ['AT-38-01'],
    functionalRequirements: ['FR-001', 'FR-001a', 'FR-002', 'FR-002a', 'FR-003', 'FR-004', 'FR-005', 'FR-006', 'FR-006a', 'FR-007', 'FR-007a', 'FR-015', 'FR-016', 'FR-016a'],
    scenario: 'SC-38 main success scenario',
    useCase: 'UC-38 main success scenario'
  },
  US2: {
    acceptanceTests: ['AT-38-02', 'AT-38-03'],
    functionalRequirements: ['FR-003a', 'FR-008', 'FR-009', 'FR-010', 'FR-011', 'FR-014', 'FR-014b', 'FR-015'],
    scenario: 'SC-38 alternatives 2a and 5a',
    useCase: 'UC-38 extensions 2a and 5a'
  },
  US3: {
    acceptanceTests: ['AT-38-04'],
    functionalRequirements: ['FR-012', 'FR-013', 'FR-014a'],
    scenario: 'SC-38 alternative 4a',
    useCase: 'UC-38 extension 4a'
  }
});

/**
 * Return the traceability entry for a dataset-refresh story.
 * @param {'US1' | 'US2' | 'US3'} storyId
 */
export function getDatasetRefreshTraceability(storyId) {
  return DATASET_REFRESH_TRACEABILITY_MAP[storyId] ?? null;
}

