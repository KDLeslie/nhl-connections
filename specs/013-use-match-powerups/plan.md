# Implementation Plan: Use Powerups During a Match

**Branch**: `013-use-match-powerups` | **Date**: 2026-03-06 | **Spec**: [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/013-use-match-powerups/spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/013-use-match-powerups/spec.md)
**Input**: Feature specification from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/013-use-match-powerups/spec.md`

## Summary

Implement UC-13 so active match participants can select and activate eligible in-match powerups through a participant-scoped backend interface, have the server authoritatively validate availability/timing/targeting against current match state, use canonical NHL relationship rules only for powerups whose effects or targets depend on NHL relationship data, distribute resulting state updates over the live match channel, and resynchronize disconnected clients from the latest authoritative snapshot without changing SQLite or Neo4j ownership boundaries.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, real-time multiplayer transport, session/token validation utilities, match-state service, powerup rule validation service, React gameplay UI layer  
**Storage**: SQLite ownership unchanged for identity/profile/session-backed account access; Neo4j ownership unchanged for NHL player graph validation; in-match powerup availability, activation outcomes, and reconnect synchronization remain session-domain runtime data  
**Testing**: `npm test` and `npm run lint`, plus integration coverage for UC-13 / SC-13 / AT-13 flows and contract tests for powerup activation and reconnect synchronization interfaces  
**Target Platform**: Linux-hosted web game platform  
**Project Type**: Web application (React frontend + Node.js backend split)  
**Performance Goals**: At least 95% of successful powerup activations update all affected connected participants within 2 seconds and 100% within 5 seconds; reconnecting affected clients resynchronize within 5 seconds in 100% of validated temporary-disconnect scenarios  
**Constraints**: Backend and frontend remain in separate top-level folders; frontend gameplay components must live in per-component folders with code, tests, and Storybook; MVC separation must be preserved; only `registered_user` and `guest_user` match participants can activate powerups; `admin` has no access to participant-scoped activation/list/resync paths and no gameplay bypass; first valid server-received conflicting activation wins; default powerup timing window is the requesting player's active turn before timer expiry unless a powerup defines an override; every successful activation must advance authoritative state exactly once  
**Scale/Scope**: UC-13 / SC-13 / AT-13 only; covers in-match powerup selection from the player's active in-match set, authoritative validation and application, rejection outcomes, reconnect snapshot resync, and conflict resolution for nearly simultaneous activations

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves React frontend + Node.js backend boundaries, keeps SQLite and Neo4j ownership unchanged, and models in-match powerup activation as session-domain runtime behavior.
- [x] **Security Gate**: AuthN/AuthZ scope is defined through participant-scoped match access with explicit `admin`, `registered_user`, and `guest_user` behavior; secret handling remains `.env`/secret-store based.
- [x] **Real-Time Integrity Gate**: Powerup activation, timing validation, targeting validation, conflict resolution, and reconnect resynchronization remain server-authoritative and deterministic.
- [x] **Quality Gate**: Required automated integration tests are specified per user story, and contract tests are required for activation and reconnect interfaces.
- [x] **Traceability Gate**: Requirements remain mapped to UC-13, SC-13, and AT-13, with clarified FR-016 and FR-017 coverage called out for planning/test expansion.
- [x] **Documentation Gate**: Plan, research, data model, contract, quickstart, validation log, and agent-context update are included.

## Project Structure

### Documentation (this feature)

```text
specs/013-use-match-powerups/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── in-match-powerup-activation-api.md
└── tasks.md
```

### Source Code (repository root)

```text
frontend/
├── src/
│   ├── components/
│   │   └── matchPowerups/
│   │       ├── MatchPowerupTray/
│   │       │   ├── MatchPowerupTray.tsx
│   │       │   ├── MatchPowerupTray.test.tsx
│   │       │   └── MatchPowerupTray.stories.tsx
│   │       ├── PowerupTargetPicker/
│   │       │   ├── PowerupTargetPicker.tsx
│   │       │   ├── PowerupTargetPicker.test.tsx
│   │       │   └── PowerupTargetPicker.stories.tsx
│   │       └── PowerupActivationBanner/
│   │           ├── PowerupActivationBanner.tsx
│   │           ├── PowerupActivationBanner.test.tsx
│   │           └── PowerupActivationBanner.stories.tsx
│   ├── pages/
│   ├── services/
│   └── state/
└── tests/

backend/
├── src/
│   ├── api/
│   ├── models/
│   ├── realtime/
│   └── services/
└── tests/
    ├── contract/
    └── integration/

tests/
├── integration/
└── contract/
```

**Structure Decision**: Use the constitution-mandated web-app split architecture. The repository does not yet contain these implementation directories, so this plan defines the intended feature landing zones under `/frontend` and `/backend` rather than collapsing the feature into a single mixed structure.

## Phase 0: Research Plan

- Confirm the participant-scoped interface pattern for in-match powerup activation so selection, validation, and rejection semantics are explicit at the contract layer.
- Confirm runtime data ownership for powerup availability, activation outcomes, and reconnect synchronization so SQLite and Neo4j boundaries remain unchanged, including the boundary between graph-sensitive and match-state-only powerup validation.
- Confirm reconnect behavior should use the latest authoritative snapshot only, not replayed missed events, to keep UC-13 scope aligned with the spec.
- Confirm the role-access model for activation and visibility of results so `guest_user`, `registered_user`, and `admin` behaviors are unambiguous.

## Phase 1: Design Plan

- Produce `data-model.md` for participant-scoped activation requests, eligibility evaluation, authoritative outcomes, and reconnect synchronization state.
- Produce `contracts/in-match-powerup-activation-api.md` for activation submission, rejection semantics, real-time match-state propagation, and reconnect snapshot retrieval.
- Produce `quickstart.md` covering the main activation flow, exhausted inventory rejection, timing-window rejection, invalid-target rejection, and reconnect resynchronization.
- Run `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/.specify/scripts/bash/update-agent-context.sh codex`.

## Phase 2: Implementation Execution Plan

- Implement backend activation endpoints/channel handlers that enforce participant session ownership, powerup availability, timing rules, targeting rules, and deterministic conflict resolution.
- Extend authoritative match-state services to record accepted/rejected powerup outcomes and retain synchronization state for temporarily disconnected affected clients.
- Implement frontend match-powerup UI in per-component folders with tests and Storybook so players can select valid in-match powerups, receive rejection feedback, and reflect authoritative updates.
- Deliver integration tests for each user story plus contract tests for activation/reconnect interfaces and role-access behavior.
- Update documentation and validation evidence so CI and pull-request review can verify UC-13 / SC-13 / AT-13 congruence, including Storybook coverage for changed live-match UI components and constitution-required file/function documentation updates.

## Post-Design Constitution Re-Check

- [x] **Architecture Gate**: Design artifacts preserve backend authoritative logic, frontend presentation boundaries, and runtime-only powerup/session state ownership.
- [x] **Security Gate**: Contracts explicitly limit activation to participant roles and preserve the no-admin-bypass rule for gameplay actions.
- [x] **Real-Time Integrity Gate**: Design captures authoritative validation, first-valid conflict resolution, state propagation, retained sync state, and reconnect snapshot semantics.
- [x] **Quality Gate**: Design artifacts call for integration tests per user story and contract tests for externally visible activation and reconnect behavior.
- [x] **Traceability Gate**: Plan, research, quickstart, and contract artifacts explicitly reference UC-13 / SC-13 / AT-13 and clarified requirements.
- [x] **Documentation Gate**: Required Phase 0 and Phase 1 artifacts are generated and ready for task generation.

## Complexity Tracking

No constitutional violations requiring justification.
