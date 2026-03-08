# Implementation Plan: Show Opponent Powerup Usage

**Branch**: `016-opponent-powerup-usage` | **Date**: 2026-03-08 | **Spec**: [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/spec.md)
**Input**: Feature specification from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/spec.md`

## Summary

Implement UC-16 so each successful in-match powerup activation produces one server-authoritative opponent-usage outcome that is delivered to every other active participant in the match, identifies who used the powerup and what changed, preserves ordered separate notices for rapid back-to-back usage, restores missed visibility through reconnect-time summaries instead of replaying stale live notices, provides non-live review records without recreating live notices, omits exact remaining opponent inventory counts from all visibility surfaces, falls back to text-only presentation when richer visuals cannot render, and suppresses any opponent success notice when activation is rejected, without changing SQLite or Neo4j ownership boundaries.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, real-time multiplayer transport, session/token validation utilities, authoritative match-state service, reconnect/resync orchestration utilities, React gameplay UI layer  
**Storage**: SQLite ownership unchanged for identity/profile/social/leaderboard data; Neo4j ownership unchanged for NHL player graph validation; opponent powerup usage notices, reconnect summaries, delivery ordering metadata, and review records remain session-domain runtime data  
**Testing**: `npm test` and `npm run lint`, plus integration coverage for UC-16 / SC-16 / AT-16 main and extension flows, contract tests for live opponent-usage delivery, reconnect summary recovery, rapid-sequence ordering, text fallback rendering, rejected-activation suppression, and role-scoped review access, and moderated-evaluation evidence for SC-006 player comprehension  
**Target Platform**: Linux-hosted browser-based web game platform  
**Project Type**: Web application (React frontend + Node.js backend split)  
**Performance Goals**: At least 95% of successful opponent usage notices reach connected non-activating participants within 2 seconds of the authoritative result and 100% within 5 seconds; reconnecting players receive reconnect-time summaries within 5 seconds in 100% of validated temporary-disconnect scenarios; 100% of rapid-sequence opponent usage cases preserve separate accepted-outcome ordering without replacement or merge errors  
**Constraints**: Backend and frontend remain in separate top-level folders; frontend gameplay components must live in per-component folders with code, tests, and Storybook files; MVC separation must be preserved; opponent usage visibility remains server-authoritative and may be emitted only after successful activation validation and effect application; reconnect recovery uses reconnect-time summaries instead of replaying the original live notice; rejected activations produce no successful opponent-usage notice; `admin` users may access only approved non-live review records and must not receive live notices; opponent inventory remains inferential from visible use events unless another approved feature explicitly changes that rule  
**Scale/Scope**: UC-16 / SC-16 / AT-16 only; covers successful opponent-use visibility, actor/effect display, aligned shared match state, reconnect summary recovery with one summary per missed usage outcome, ordered rapid-sequence notice delivery, text fallback rendering, rejected-activation suppression, non-live review access boundaries, and nondisclosure of exact remaining opponent inventory counts

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves the constitution-mandated React frontend + Node.js backend split, keeps SQLite and Neo4j ownership unchanged, and treats opponent usage visibility as session-domain runtime behavior.
- [x] **Security Gate**: AuthN/AuthZ scope is defined through active match participant access with explicit `admin`, `registered_user`, and `guest_user` behavior; secrets handling remains `.env`/secret-store based.
- [x] **Real-Time Integrity Gate**: Opponent usage emission, ordering, reconnect recovery, and rejected-activation suppression remain server-authoritative and deterministic.
- [x] **Quality Gate**: Required integration tests per user story and contract tests for live delivery, reconnect summary recovery, ordering, fallback, and access behavior are specified.
- [x] **Traceability Gate**: Requirement coverage remains anchored to `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-16.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-16.md`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-16.md`.
- [x] **Documentation Gate**: Plan includes research, data model, contract, quickstart, and agent-context update obligations, with Storybook/documentation impacts called out for changed frontend gameplay components.

## Project Structure

### Documentation (this feature)

```text
/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── opponent-powerup-usage-sync-api.md
└── tasks.md
```

### Source Code (repository root)

```text
/home/kaidenleslie/ECE493Project/ece493_2026w_group09/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── matchPowerups/
│   │   │       ├── OpponentPowerupNotice/
│   │   │       │   ├── OpponentPowerupNotice.tsx
│   │   │       │   ├── OpponentPowerupNotice.test.tsx
│   │   │       │   └── OpponentPowerupNotice.stories.tsx
│   │   │       ├── OpponentPowerupSummary/
│   │   │       │   ├── OpponentPowerupSummary.tsx
│   │   │       │   ├── OpponentPowerupSummary.test.tsx
│   │   │       │   └── OpponentPowerupSummary.stories.tsx
│   │   │       └── OpponentPowerupFallbackNotice/
│   │   │           ├── OpponentPowerupFallbackNotice.tsx
│   │   │           ├── OpponentPowerupFallbackNotice.test.tsx
│   │   │           └── OpponentPowerupFallbackNotice.stories.tsx
│   │   ├── pages/
│   │   │   └── MatchPage.tsx
│   │   ├── services/
│   │   └── state/
├── backend/
│   ├── src/
│   │   ├── api/
│   │   ├── models/
│   │   ├── realtime/
│   │   └── services/
└── tests/
    ├── integration/
    └── contract/
```

**Structure Decision**: Keep the constitution-mandated web-app split with `frontend/`, `backend/`, and top-level `tests/`. Frontend work stays in per-component folders that include component code, tests, and Storybook files. Backend controller entry points, business services, runtime models, and real-time delivery stay separate to preserve MVC boundaries. This repository snapshot is planning-focused, so the directories above define intended implementation landing zones rather than confirmed existing folders.

## Phase 0: Research Plan

- Confirm the authoritative usage-outcome pattern so opponent visibility is emitted only after successful activation validation and effect application.
- Confirm reconnect behavior should use reconnect-time summaries instead of replaying the original live notice so returning players resume from current state without stale messaging.
- Confirm rapid-sequence delivery semantics so multiple successful opponent powerup uses remain separate and ordered.
- Confirm the fallback visibility pattern so text-only feedback preserves critical actor/effect information when richer presentation cannot render.
- Confirm role-scoped visibility and review boundaries so active participants receive live notices, rejected activations stay silent, and `admin` access remains non-live review only.

## Phase 1: Design Plan

- Produce `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/data-model.md` for authoritative opponent-usage outcomes, participant-targeted deliveries, reconnect summaries, rapid-sequence ordering, and non-live review records.
- Produce `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/contracts/opponent-powerup-usage-sync-api.md` for live opponent-usage delivery, reconnect summary retrieval, non-live review queries, and fallback presentation expectations.
- Produce `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/quickstart.md` covering AT-16 main success, reconnect recovery, text fallback, rejected-activation suppression, rapid-sequence ordering, and non-live review access validation.
- Run `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/.specify/scripts/bash/update-agent-context.sh codex`.

## Phase 2: Implementation Execution Plan

- Implement backend authoritative opponent-usage emission that publishes one ordered runtime outcome per successful activation, omits exact remaining opponent inventory counts from live payloads, and suppresses any opponent success notice for rejected activations.
- Extend reconnect and resynchronization behavior so players who miss a live opponent usage notice receive reconnect-time summaries aligned with current authoritative match state and without newly disclosing exact remaining opponent inventory counts.
- Implement frontend opponent-usage presentation components in per-component folders with tests and Storybook so connected players receive live notices, text fallback presentation, and reconnect summaries without page refresh.
- Deliver integration tests for each user story plus contract tests for live delivery, reconnect summaries, ordering of close-together notices, text fallback, rejected-activation suppression, and role-scoped review access.
- Run and document the SC-006 moderated evaluation so player-comprehension evidence is captured alongside automated validation.
- Update documentation and validation evidence so CI and pull-request review can verify UC-16 / SC-16 / AT-16 congruence, including Storybook coverage for changed live-match UI components and constitution-required file/function documentation updates.

## Post-Design Constitution Re-Check

- [x] **Architecture Gate**: Design artifacts preserve backend authoritative logic, frontend presentation boundaries, and runtime-only ownership for opponent-usage visibility state.
- [x] **Security Gate**: Contracts explicitly limit live notices to active match participants and keep `admin` access on non-live review paths only.
- [x] **Real-Time Integrity Gate**: Design captures authoritative successful-use emission, ordered rapid-sequence notice delivery, reconnect summaries, and rejected-activation suppression.
- [x] **Quality Gate**: Design artifacts call for integration tests per user story and contract tests for externally visible live, reconnect, fallback, and review behavior.
- [x] **Traceability Gate**: Plan, research, quickstart, and contract artifacts explicitly reference UC-16 / SC-16 / AT-16 and the clarification-driven reconnect, ordering, and admin-access rules.
- [x] **Documentation Gate**: Required Phase 0 and Phase 1 artifacts are generated and ready for task generation.

## Complexity Tracking

No constitutional violations requiring justification.
