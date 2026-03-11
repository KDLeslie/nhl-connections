# Implementation Plan: Unlimited Guesses Within Turn Timer

**Branch**: `007-unlimited-turn-guesses` | **Date**: 2026-03-10 | **Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\007-unlimited-turn-guesses\spec.md`
**Input**: Feature specification from `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\007-unlimited-turn-guesses\spec.md`

## Summary

Allow players to submit unlimited guesses during their turn while the timer runs, with clear validation feedback, rate limiting to prevent spam, and server-authoritative resolution near expiry. The plan preserves real-time integrity, session-based access control, and clear UI feedback for validation states.

## Technical Context

**Language/Version**: JavaScript/TypeScript (Node.js 20 LTS backend, React frontend)  
**Primary Dependencies**: React UI, Node.js backend framework, realtime transport (WebSocket)  
**Storage**: SQLite (identity/profile/leaderboards), Neo4j (NHL graph validation), session-domain runtime data for turn attempts/timer state  
**Testing**: `npm test && npm run lint`  
**Target Platform**: Web application (browser client + Node.js server)  
**Project Type**: Web application  
**Performance Goals**: 95% invalid guesses return reason within 1 second; 95% valid guesses end turn within 2 seconds; >99% rate-limited requests blocked during cooldown  
**Constraints**: Timer continues during validation; validating indicator at 500 ms; rate limit threshold 5 submissions per 3 seconds with 2-second cooldown; server timestamp resolves near-expiry submissions  
**Scale/Scope**: Classroom-scale concurrency (assume up to 200 concurrent players)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves React frontend + Node.js backend boundaries and data ownership (SQLite for identity/social/leaderboards, Neo4j for player-graph gameplay validation).
- [x] **Security Gate**: AuthN/AuthZ impacts are defined, RBAC roles (`admin`, `registered_user`, `guest_user`) are identified, and secrets handling via `.env` or secret store is documented.
- [x] **Real-Time Integrity Gate**: Turn state, timers, and move validation are server-authoritative; disconnect and resynchronization behavior is defined.
- [x] **Quality Gate**: Required automated tests are specified (integration per user story and contract tests for API/WebSocket contract changes).
- [x] **Traceability Gate**: Requirements traceability is mapped across user stories, `UCs/`, `SCs/`, and acceptance tests in `ATs/`.
- [x] **Documentation Gate**: Applicable style-guide, file/function documentation, and Storybook update tasks are included.

## Project Structure

### Documentation (this feature)

```text
C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\007-unlimited-turn-guesses\
|-- plan.md
|-- research.md
|-- data-model.md
|-- quickstart.md
|-- contracts\
|-- tasks.md
```

### Source Code (repository root)

```text
C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\
|-- backend\
|   |-- src\
|   |   |-- api\
|   |   |-- services\
|   |   `-- models\
|   `-- tests\
|       |-- contract\
|       `-- integration\
|-- frontend\
|   |-- src\
|   |   |-- components\
|   |   |-- pages\
|   |   `-- services\
|   `-- tests\
`-- tests\
```

**Structure Decision**: Web application with separate `backend/` and `frontend/` directories per constitution. Create these folders if they do not yet exist.

## Phase 0: Research

- Confirm validating indicator threshold (500 ms) and fallback messaging behavior.
- Confirm rate limit window and cooldown behavior for unlimited guesses.
- Consolidate server timestamp ordering rules for near-expiry submissions.

## Phase 1: Design & Contracts

- Define turn-guess attempt entities, rate limit state, feedback payloads, and timer state in `data-model.md`.
- Create HTTP and realtime event contracts under `contracts/`.
- Draft `quickstart.md` for a minimal unlimited-guess flow with rate limiting and near-expiry resolution.
- Update agent context: `.specify/scripts/powershell/update-agent-context.ps1 -AgentType codex` (using bash equivalent in this repo).

## Constitution Re-Check (Post-Design)

- [x] Architecture Gate
- [x] Security Gate
- [x] Real-Time Integrity Gate
- [x] Quality Gate
- [x] Traceability Gate
- [x] Documentation Gate

## Complexity Tracking

No constitutional violations.