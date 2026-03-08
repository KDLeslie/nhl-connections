# Traceability: Display Clear Feedback for Powerup Usage (UC-15)

## Purpose

Provide explicit cross-artifact traceability from UC-15 requirements and success criteria to the planned implementation and validation tasks.

## Functional Requirement Coverage

| Requirement | Story / Focus | Planned Task Coverage |
|--------|--------|--------|
| FR-001 | Successful live feedback exists for each accepted outcome | T012, T013, T016, T018, T022, T024 |
| FR-001a | One authoritative outcome record anchors live, reconnect, and history views | T015, T016, T018, T029 |
| FR-002 | Feedback names the powerup and resulting change | T012, T013, T014, T016, T022 |
| FR-002a | Explicit feedback reaches only initiating and directly affected participants | T012, T013, T017, T018, T022, T024 |
| FR-003 | Visible match state stays aligned with the feedback | T013, T015, T016, T021, T024 |
| FR-004 | Successful outcomes appear in reviewable in-match history | T012, T013, T016, T019, T023, T024 |
| FR-004a | Live, reconnect, and history wording preserve the same final meaning | T025, T026, T027, T029, T033 |
| FR-005 | Initiating player receives feedback without manual refresh | T013, T014, T018, T021, T022, T024 |
| FR-006 | Missed feedback is restored as reconnect-time authoritative summary | T025, T026, T029, T030, T032, T033 |
| FR-007 | Reconnect suppresses stale or conflicting older state | T025, T026, T029, T031, T032, T033 |
| FR-008 | Partial effects distinguish applied and unapplied portions | T034, T035, T037, T038, T043 |
| FR-009 | Partial effects are not presented as full effects | T034, T035, T036, T038, T043 |
| FR-010 | Malformed or incomplete payloads show fallback feedback | T034, T035, T038, T039, T042 |
| FR-011 | Fallback recovery restores authoritative state understanding | T034, T035, T038, T039, T041 |
| FR-012 | Malformed-payload handling fails safely without silent loss | T035, T038, T040, T041, T043 |
| FR-012a | Stale pre-refresh presentation is replaced with corrected details | T035, T036, T038, T041, T043 |
| FR-013 | Feedback/history access remains participant-scoped, with admin review only on approved review paths | T004, T012, T019, T025, T030 |
| FR-013a | Unaffected participants receive state-only updates, not explicit messages | T013, T014, T017, T021, T024 |
| FR-013b | Admin review viewers are history-only, not live-feedback recipients | T012, T019, T030 |
| FR-014 | Feedback order follows authoritative event order | T013, T016, T018, T026, T031 |
| FR-014a | Close-succession outcomes remain distinguishable | T013, T018, T021, T023 |

## Success Criteria Coverage

| Success Criterion | Planned Task Coverage |
|--------|--------|
| SC-001 | T013, T014, T044 |
| SC-002 | T013, T014, T016, T021, T023, T024 |
| SC-002a | T025, T026, T027, T029 |
| SC-003 | T026, T029, T032, T044 |
| SC-004 | T035, T036, T038, T043 |
| SC-005 | T035, T036, T038, T041, T044 |
| SC-006 | T047, T048 |

## Constitutional and Documentation Coverage

| Obligation | Planned Task Coverage |
|--------|--------|
| CR-001 / Constitution I | T001, T002, T007, T008, T024, T033, T043 |
| CR-003 / Constitution II | T004, T012, T019, T025, T030 |
| CR-004 / Constitution III | T009, T016, T018, T029, T031, T038, T040 |
| CR-005 / Constitution IV | T012, T013, T014, T025, T026, T027, T034, T035, T036, T044, T048 |
| CR-007 / Constitution V | T045, T046, T047, T048 |

## Validation Notes

- This file is seeded during planning/task generation and should be updated as implementation evidence is produced.
- Validation evidence should cite final test artifacts and review outputs when T048 is completed.
