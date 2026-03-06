# Implementation Plan: Select Powerups Before a Match (UC-12)

**Branch**: `012-select-prematch-powerups` | **Date**: 2026-03-05 | **Spec**: [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/012-select-prematch-powerups/spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/012-select-prematch-powerups/spec.md)
**Input**: Feature specification from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/012-select-prematch-powerups/spec.md`

## Summary

Implement UC-12 so upcoming-match participants can review visible powerup options, save a valid or intentionally empty pre-match loadout, replace earlier confirmed loadouts until the setup window locks, and recover from transient save failure through one automatic retry followed by manual retry, while keeping match-start assignment authoritative and defaulting to no powerups when no loadout was ever confirmed.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, backend API/controller layer, backend match setup and powerup-catalog services, backend model/data-access layer, session/token validation middleware, React lobby/pre-match UI, Storybook-backed frontend component folders  
**Storage**: Session-domain match-setup data for powerup option availability, loadout validation results, save-attempt lifecycle, and upcoming-match loadout assignment; SQLite identity/profile ownership unchanged; Neo4j NHL teammate graph ownership unchanged  
**Testing**: `npm test` and `npm run lint`, plus contract tests for participant-scoped access control and pre-match powerup state/save semantics, integration tests for AT-12 main flow, invalid-loadout handling, clarified empty-loadout/default-no-loadout behavior, replacement semantics, and save-failure recovery, and explicit validation evidence for save-confirmation latency and moderated usability review  
**Target Platform**: Browser-based web application with Node.js backend services  
**Project Type**: Web application (React frontend + Node.js backend)  
**Performance Goals**: In normal operation, at least 95% of valid loadout confirmations return clear save confirmation within 2 seconds; no unsaved or partial loadout is ever surfaced as active at match start  
**Constraints**: Empty loadout is a valid intentional choice; no confirmed loadout at match start means no powerups assigned; mode-ineligible powerups remain visible but unavailable for normal selection; confirmation-time validation is authoritative for selection limit and eligibility; one automatic retry is allowed before manual retry; the setup window locks when match setup transitions the participant into final match-start preparation, after which no new save or retry is accepted; last successful confirmed loadout wins; frontend presentation, backend business logic, and backend data access remain separated under MVC-style boundaries  
**Scale/Scope**: UC-12 / SC-12 / AT-12 only; covers participant-scoped pre-match powerup selection for upcoming multiplayer matches, including state retrieval, save/replace behavior, invalid-loadout feedback, transient save-failure recovery, and authoritative match-start assignment; excludes in-match powerup activation/consumption behavior

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves the constitution-mandated React frontend + Node.js backend split, keeps SQLite/Neo4j ownership unchanged, and models pre-match loadout behavior as session-domain match-setup data.
- [x] **Security Gate**: AuthN/AuthZ impact is explicit through participant-scoped session validation and role handling for `guest_user`, `registered_user`, and `admin`; no new secret handling beyond `.env`/secret-store policy is introduced.
- [x] **Real-Time Integrity Gate**: Although this feature does not change live turn/timer transport, authoritative match-start loadout assignment is explicit, no unsaved loadout can leak into live play, and active-match disconnect/resync behavior remains unchanged and out of scope.
- [x] **Quality Gate**: Required integration tests per user story and contract tests for the loadout state/save interfaces are defined, including clarified empty-loadout, replacement, and retry semantics.
- [x] **Traceability Gate**: Requirement coverage is explicitly anchored to `UCs/UC-12.md`, `SCs/SC-12.md`, and `ATs/AT-12.md`, with clarified behaviors mapped into planning artifacts.
- [x] **Documentation Gate**: Plan includes research, data model, contract, quickstart, player-facing wording updates, and per-component frontend documentation/testing/Storybook obligations.

## Project Structure

### Documentation (this feature)

```text
specs/012-select-prematch-powerups/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── prematch-powerup-loadout-api.md
└── tasks.md
```

### Source Code (repository root)

```text
frontend/
├── src/
│   ├── components/
│   │   └── lobby/
│   │       ├── PowerupLoadoutPicker/
│   │       │   ├── PowerupLoadoutPicker.tsx
│   │       │   ├── PowerupLoadoutPicker.test.tsx
│   │       │   └── PowerupLoadoutPicker.stories.tsx
│   │       ├── PowerupOptionCard/
│   │       │   ├── PowerupOptionCard.tsx
│   │       │   ├── PowerupOptionCard.test.tsx
│   │       │   └── PowerupOptionCard.stories.tsx
│   │       └── LoadoutSaveStatusBanner/
│   │           ├── LoadoutSaveStatusBanner.tsx
│   │           ├── LoadoutSaveStatusBanner.test.tsx
│   │           └── LoadoutSaveStatusBanner.stories.tsx
│   └── services/
└── tests/

backend/
├── src/
│   ├── api/
│   │   └── prematch/
│   ├── services/
│   │   └── matchSetup/
│   └── models/
└── tests/
    ├── contract/
    └── integration/

tests/
├── integration/
└── contract/
```

**Structure Decision**: Use the constitution-standard web split as the target implementation layout. Frontend component folders remain presentation-focused and include component code, tests, and Storybook files. Backend API/controller entry points, business services, and model/data-access code remain separate so MVC boundaries are preserved. This repository snapshot currently contains planning artifacts only, so `backend/` and `frontend/` are the planned code locations to materialize during implementation.

## Phase 0: Research and Decisions

- Completed in `research.md`.
- All clarification-derived loadout lifecycle decisions are resolved, including empty-loadout validity, no-loadout default behavior, replacement semantics, visible unavailable options, one-auto-retry-then-manual recovery, setup-window lock semantics, and prior-confirmed-loadout preservation on replacement-save failure.
- No `NEEDS CLARIFICATION` items remain.

## Phase 1: Design and Contracts

- `data-model.md` defines the upcoming match setup session, visible powerup option availability state, match-scoped loadout lifecycle, validation-result outcomes, and save-attempt retry transitions.
- `contracts/prematch-powerup-loadout-api.md` defines pre-match powerup state retrieval and loadout save/replace semantics, validation failures, temporary save failure behavior, and authoritative match-start assignment guarantees.
- `quickstart.md` defines validation flows for AT-12 plus clarified empty-loadout, replacement, setup-window-lock, and default-no-loadout behaviors.
- Agent context refreshed using `.specify/scripts/bash/update-agent-context.sh codex`.

## Post-Design Constitution Re-check

- [x] **Architecture Gate**: Design artifacts preserve the target backend/frontend split and keep SQLite/Neo4j ownership unchanged.
- [x] **Security Gate**: Participant-scoped session checks, explicit RBAC role expectations, and no-new-secrets scope remain explicit in the contract and data model.
- [x] **Real-Time Integrity Gate**: Match-start loadout assignment remains authoritative, and design explicitly forbids unsaved/partial loadouts from entering live match state.
- [x] **Quality Gate**: Contract and integration coverage includes AT-12 scenarios plus clarified empty-loadout, replacement, and retry semantics.
- [x] **Traceability Gate**: Plan artifacts explicitly reference UC-12 / SC-12 / AT-12 and preserve FR-level alignment from the spec.
- [x] **Documentation Gate**: Research, data model, contract, quickstart, and agent-context update are completed and aligned to constitution requirements.

## Phase 2: Planning Readiness

- Planning prerequisites are complete for `/speckit.tasks`.
- Constitution gates remain satisfied post-design.
- No unresolved clarifications or gate violations remain.

## Complexity Tracking

No constitutional violations requiring justification.
