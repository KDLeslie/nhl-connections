# Implementation Plan: Display Clear Feedback for Powerup Usage

**Branch**: `015-display-powerup-feedback` | **Date**: 2026-03-07 | **Spec**: [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/spec.md)
**Input**: Feature specification from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/spec.md`

## Summary

Implement UC-15 so every successful in-match powerup activation produces one server-authoritative feedback outcome that emits a structured runtime event, delivers an explicit message to the initiating player and any directly affected participants, updates the affected live match view and reviewable history, summarizes missed outcomes on reconnect instead of replaying stale live messages, and falls back to authoritative refresh when feedback payloads are malformed, without changing SQLite or Neo4j ownership boundaries.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, real-time multiplayer transport, session/token validation utilities, authoritative match-state service, match event/history service, reconnect/resync orchestration utilities, React gameplay UI layer  
**Storage**: SQLite ownership unchanged for identity/profile/social/leaderboard data; Neo4j ownership unchanged for NHL player graph validation; powerup feedback events, reconnect summaries, malformed-payload recovery state, and in-match history entries remain session-domain runtime data  
**Testing**: `npm test` and `npm run lint`, plus integration coverage for UC-15 / SC-15 / AT-15 flows and contract tests for live powerup feedback delivery, reconnect summary synchronization, history retrieval, malformed-payload fallback, participant visibility scope, and role-access behavior  
**Target Platform**: Linux-hosted browser-based web game platform  
**Project Type**: Web application (React frontend + Node.js backend split)  
**Performance Goals**: At least 95% of successful powerup feedback outcomes reach the initiating player and any directly affected participants within 2 seconds of the authoritative result and 100% within 5 seconds; reconnecting players receive the reconnect-time authoritative summary within 5 seconds in 100% of validated temporary-disconnect scenarios; 100% of malformed feedback payload scenarios recover to a usable authoritative match view without silent failure  
**Constraints**: Backend and frontend remain in separate top-level folders; frontend gameplay components must live in per-component folders with code, tests, and Storybook; MVC separation must be preserved; powerup feedback wording and affected UI changes remain server-authoritative; explicit live feedback is shown only to the initiating player and directly affected participants, while other participants receive only the required shared-state updates; reconnect recovery uses a reconnect-time authoritative summary rather than replaying the original live message; malformed payload handling must show fallback feedback and refresh authoritative state rather than silently dropping the outcome; `admin` may review history or diagnostics through authorized review paths but must not bypass participant-scoped gameplay authorization  
**Scale/Scope**: UC-15 / SC-15 / AT-15 only; covers successful powerup feedback generation, affected-view updates, in-match history recording, reconnect-time summary recovery, partial-effect messaging, malformed-payload fallback, participant visibility scope, and authoritative ordering of powerup feedback events

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves the constitution-mandated React frontend + Node.js backend split, keeps SQLite and Neo4j ownership unchanged, and treats powerup feedback as session-domain runtime behavior.
- [x] **Security Gate**: AuthN/AuthZ scope is defined through participant-scoped match access with explicit `admin`, `registered_user`, and `guest_user` behavior; secret handling remains `.env`/secret-store based.
- [x] **Real-Time Integrity Gate**: Powerup feedback creation, participant visibility, reconnect summary generation, ordering, and malformed-payload recovery remain server-authoritative and deterministic.
- [x] **Quality Gate**: Required automated integration tests are specified per user story, and contract tests are required for live feedback, reconnect, history, and fallback interfaces.
- [x] **Traceability Gate**: Requirement coverage remains anchored to `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-15.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-15.md`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-15.md`.
- [x] **Documentation Gate**: Plan includes research, data model, contract, quickstart, and agent-context update obligations, with Storybook/documentation impacts called out for changed frontend gameplay components.

## Project Structure

### Documentation (this feature)

```text
/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/
├── plan.md
├── research.md
├── data-model.md
├── traceability.md
├── quickstart.md
├── contracts/
│   └── powerup-feedback-sync-api.md
└── tasks.md
```

### Source Code (repository root)

```text
/home/kaidenleslie/ECE493Project/ece493_2026w_group09/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── matchPowerups/
│   │   │       ├── PowerupFeedbackBanner/
│   │   │       │   ├── PowerupFeedbackBanner.tsx
│   │   │       │   ├── PowerupFeedbackBanner.test.tsx
│   │   │       │   └── PowerupFeedbackBanner.stories.tsx
│   │   │       ├── PowerupHistoryPanel/
│   │   │       │   ├── PowerupHistoryPanel.tsx
│   │   │       │   ├── PowerupHistoryPanel.test.tsx
│   │   │       │   └── PowerupHistoryPanel.stories.tsx
│   │   │       └── PowerupFallbackNotice/
│   │   │           ├── PowerupFallbackNotice.tsx
│   │   │           ├── PowerupFallbackNotice.test.tsx
│   │   │           └── PowerupFallbackNotice.stories.tsx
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

**Structure Decision**: Keep the constitution-mandated web-app split with `/frontend`, `/backend`, and top-level `/tests`. Frontend work stays in per-component folders that include component code, tests, and Storybook files. Backend API/controller entry points, business services, runtime models, and real-time delivery stay separate to preserve MVC boundaries. This repository snapshot is planning-focused, so the directories above define intended implementation landing zones rather than confirmed existing folders.

## Phase 0: Research Plan

- Confirm the authoritative feedback-outcome pattern so one server-owned result drives explicit messaging, affected UI updates, and in-match history recording.
- Confirm reconnect behavior should use a reconnect-time authoritative summary instead of replaying the original live message so players rejoin from current state without duplicate messaging.
- Confirm the participant-visibility model for explicit feedback delivery so the initiating player and directly affected participants receive the message while unaffected participants only receive the necessary state update.
- Confirm the malformed-payload fallback pattern so the client shows a fallback notice and reconciles with authoritative state instead of silently losing feedback.

## Phase 1: Design Plan

- Produce `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/data-model.md` for authoritative feedback outcomes, participant-targeted deliveries, reconnect summaries, malformed-payload recovery, and in-match history entries.
- Produce `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/traceability.md` to map FR/SC coverage to implementation tasks and validation evidence.
- Produce `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/contracts/powerup-feedback-sync-api.md` for live feedback delivery, reconnect summary retrieval, history reads, and fallback refresh behavior.
- Produce `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/quickstart.md` covering successful feedback display, reconnect summary recovery, partial-effect messaging, malformed-payload fallback, and participant-visibility validation.
- Run `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/.specify/scripts/bash/update-agent-context.sh codex`.

## Phase 2: Implementation Execution Plan

- Implement backend feedback-outcome creation that emits one structured authoritative powerup feedback event for each successful use, records reviewable history, and preserves authoritative event ordering.
- Extend reconnect/resync behavior so players who miss live feedback receive a reconnect-time authoritative summary plus the current match state instead of replayed stale live messages.
- Implement frontend gameplay feedback components in per-component folders with tests and Storybook so the initiating player and directly affected participants see explicit powerup outcome messages, fallback notices, and history entries without page refresh.
- Deliver integration tests for each user story plus contract tests for live feedback delivery, reconnect summary behavior, malformed-payload fallback recovery, participant visibility scope, and role-based access behavior.
- Update documentation and validation evidence so CI and pull-request review can verify UC-15 / SC-15 / AT-15 congruence, including Storybook coverage for changed live-match UI components and constitution-required file/function documentation updates.

## Post-Design Constitution Re-Check

- [x] **Architecture Gate**: Design artifacts preserve backend authoritative logic, frontend presentation boundaries, and runtime-only ownership for powerup feedback, reconnect summaries, and history state.
- [x] **Security Gate**: Contracts explicitly limit participant-scoped live feedback to active match roles and keep admin review outside gameplay-bypass paths.
- [x] **Real-Time Integrity Gate**: Design captures authoritative event emission, participant-targeted delivery, reconnect summary behavior, malformed-payload recovery, and deterministic event ordering.
- [x] **Quality Gate**: Design artifacts call for integration tests per user story and contract tests for externally visible feedback, reconnect, and history behavior.
- [x] **Traceability Gate**: Plan, research, quickstart, and contract artifacts explicitly reference UC-15 / SC-15 / AT-15 and the clarification-driven reconnect and visibility rules.
- [x] **Documentation Gate**: Required Phase 0 and Phase 1 artifacts are generated and ready for task generation.

## Complexity Tracking

No constitutional violations requiring justification.
