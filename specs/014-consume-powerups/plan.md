# Implementation Plan: Consume Powerups on Use

**Branch**: `014-consume-powerups` | **Date**: 2026-03-06 | **Spec**: [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/spec.md)
**Input**: Feature specification from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/spec.md`

## Summary

Implement UC-14 so a successful in-match powerup use is finalized server-authoritatively by verifying remaining inventory, applying the effect, decrementing the count exactly once across duplicate delivery, retry, and reconnect handling, recording a match-log event, and broadcasting the updated count; rejected or invalid uses leave inventory unchanged and return requester-only rejection outcomes because no shared state changed, and any post-application finalization failure rolls the tentative effect back, keeps the count unchanged, records the incident, and alerts operations without changing SQLite or Neo4j ownership boundaries. The player-facing activation endpoint remains the only user action, while consumption finalization is the internal authoritative processing stage of that same request.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, session/token validation utilities, authoritative match-state service, powerup consumption/finalization service, match log service, operational alerting hooks, React gameplay UI layer  
**Storage**: SQLite ownership unchanged for identity/profile/session-backed account access; Neo4j ownership unchanged for NHL player graph validation; in-match powerup counts, consumption outcomes, recovery incidents, and duplicate-delivery guards remain session-domain runtime data  
**Testing**: `npm test` and `npm run lint`, plus integration coverage for UC-14 / SC-14 / AT-14 main and extension flows and contract tests for activation-finalization, reconnect-safe exact-once reuse, updated-count visibility, rollback recovery, requester-only rejection delivery, and participant-role access semantics  
**Target Platform**: Linux-hosted browser-based web game platform  
**Project Type**: Web application (React frontend + Node.js backend split)  
**Performance Goals**: At least 95% of successful powerup consumptions whose counts are visible in-match update affected participants within 2 seconds and 100% within 5 seconds; 100% of simulated post-activation finalization failures resolve to one authoritative rollback outcome with unchanged remaining count; 100% of rollback incidents dispatch an operator-visible alert before the incident is treated as handled  
**Constraints**: Backend, frontend, and tests remain separate top-level directories; frontend match components live in per-component folders with component code, tests, and Storybook files; MVC separation must be preserved; only `registered_user` and `guest_user` participants can trigger player-scoped powerup consumption; `admin` may review incidents outside gameplay paths but cannot bypass or force consumption; successful use must decrement inventory exactly once; rejected or apply-time-invalid use must not decrement inventory; post-application finalization failure must roll back the tentative effect, keep the remaining count unchanged, record the incident, and alert operations; the same activation request identity must be reused for duplicate delivery, retry, or reconnect replay so the original authoritative outcome is returned without a second decrement  
**Scale/Scope**: UC-14 / SC-14 / AT-14 only; covers authoritative consumption finalization after a powerup use, exhausted-inventory rejection, apply-time validation rejection, rollback-based recovery from post-application finalization failure, operator alerting, updated count visibility, requester-only rejection delivery when no shared state changed, and at-most-once protection for duplicate delivery, retry, or reconnect; excludes pre-match loadout selection and separate in-match eligibility/timing/target rules except where they determine whether consumption may proceed

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves the constitution-mandated React frontend + Node.js backend split, keeps SQLite and Neo4j ownership unchanged, and models powerup consumption/finalization as session-domain runtime behavior.
- [x] **Security Gate**: AuthN/AuthZ impact is defined through participant-scoped session validation and explicit role handling for `admin`, `registered_user`, and `guest_user`; secret handling remains `.env`/secret-store based.
- [x] **Real-Time Integrity Gate**: Powerup effect application, count decrement, rollback recovery, updated-count propagation, and duplicate-delivery protection remain server-authoritative and deterministic.
- [x] **Quality Gate**: Required integration tests per user story and contract tests for activation/finalization and recovery interfaces are defined.
- [x] **Traceability Gate**: Requirement coverage is explicitly anchored to `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-14.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-14.md`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-14.md`.
- [x] **Documentation Gate**: Plan includes research, data model, contract, quickstart, validation alignment, and agent-context update obligations.

## Project Structure

### Documentation (this feature)

```text
/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── powerup-consumption-finalization-api.md
└── tasks.md
```

### Source Code (repository root)

```text
/home/kaidenleslie/ECE493Project/ece493_2026w_group09/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── matchPowerups/
│   │   │       ├── MatchPowerupTray/
│   │   │       │   ├── MatchPowerupTray.tsx
│   │   │       │   ├── MatchPowerupTray.test.tsx
│   │   │       │   └── MatchPowerupTray.stories.tsx
│   │   │       ├── PowerupInventoryBadge/
│   │   │       │   ├── PowerupInventoryBadge.tsx
│   │   │       │   ├── PowerupInventoryBadge.test.tsx
│   │   │       │   └── PowerupInventoryBadge.stories.tsx
│   │   │       └── PowerupRecoveryBanner/
│   │   │           ├── PowerupRecoveryBanner.tsx
│   │   │           ├── PowerupRecoveryBanner.test.tsx
│   │   │           └── PowerupRecoveryBanner.stories.tsx
│   │   ├── pages/
│   │   ├── state/
│   │   └── services/
├── backend/
│   ├── src/
│   │   ├── api/
│   │   ├── services/
│   │   ├── models/
│   │   └── realtime/
└── tests/
    ├── integration/
    └── contract/
```

**Structure Decision**: Keep the constitution-mandated web-app split with `backend/`, `frontend/`, and top-level `tests/`. Frontend component folders remain presentation-focused and include component code, colocated component tests, and Storybook files. Shared integration and contract coverage lives under the top-level `tests/` directory rather than nested backend/frontend test folders. Backend API/controller entry points, business services, runtime models, and live-update delivery remain separated to preserve MVC boundaries. This repository snapshot contains planning artifacts only, so the directories above represent the intended implementation landing zones.

## Phase 0: Research Plan

- Confirm the safest finalization boundary for accepted powerup uses so effect application, decrement, match-log recording, and player-visible count updates stay congruent with UC-14 main flow.
- Confirm the recovery pattern for post-application finalization failure so rollback, unchanged inventory, incident recording, and operator alerting are explicit in design artifacts.
- Confirm the at-most-once safeguard for duplicate delivery, retry, or reconnect replay so accepted consumption cannot decrement inventory more than once.
- Confirm storage ownership and visibility semantics for runtime counts, consumption events, and recovery incidents so SQLite and Neo4j boundaries remain unchanged.

## Phase 1: Design Plan

- Produce `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/data-model.md` for participant-scoped inventory state, consumption attempts, finalized outcomes, rollback incidents, and at-most-once guards.
- Produce `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/contracts/powerup-consumption-finalization-api.md` for activation finalization responses, live inventory update propagation, rollback-recovery signaling, and participant-role access behavior.
- Produce `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/quickstart.md` covering AT-14 main success, exhausted rejection, apply-time validation rejection, rollback recovery, and duplicate-delivery protection validation.
- Run `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/.specify/scripts/bash/update-agent-context.sh codex`.

## Phase 2: Implementation Execution Plan

- Implement backend activation-finalization handlers that verify remaining uses at finalization time, decrement accepted uses exactly once across duplicate delivery, retry, and reconnect handling, record match-log events, and publish updated inventory counts.
- Extend authoritative match-state services to roll back tentative effects when post-application finalization fails, keep remaining counts unchanged, record recovery incidents, and emit operator-visible alerts.
- Implement frontend live-match inventory and recovery messaging components in per-component folders with tests and Storybook so players see updated counts, requester-only rejection outcomes, and rollback outcomes without losing synchronization.
- Deliver integration tests for each user story plus contract tests for activation-finalization success, exhausted/apply-time rejection, reconnect-safe exact-once reuse, rollback recovery, inventory access denial, and role-access behavior.
- Update documentation and validation evidence so CI and pull-request review can verify UC-14 / SC-14 / AT-14 congruence, including constitution-required file/function documentation updates, Storybook coverage for changed live-match UI components, and the SC-006 moderated review evidence for player-visible outcome comprehension.

## Post-Design Constitution Re-Check

- [x] **Architecture Gate**: Design artifacts preserve backend authoritative logic, frontend presentation boundaries, and runtime-only ownership for consumption counts and incidents.
- [x] **Security Gate**: Contracts explicitly limit player-scoped actions to active match participants and keep operational alert review out of gameplay-bypass paths.
- [x] **Real-Time Integrity Gate**: Design captures server-authoritative finalization ordering, exact-once decrement semantics, rollback recovery, updated-count propagation, and duplicate-delivery protection.
- [x] **Quality Gate**: Design artifacts call for integration tests per user story and contract tests for externally visible finalization and recovery behavior.
- [x] **Traceability Gate**: Plan, research, quickstart, and contract artifacts explicitly reference UC-14 / SC-14 / AT-14 and clarified rollback behavior.
- [x] **Documentation Gate**: Required Phase 0 and Phase 1 artifacts are generated and ready for task generation.

## Complexity Tracking

No constitutional violations requiring justification.
