# Research: Communicate with Players in Lobby

## Decision 1: Retention scope remains limited to the active lobby session

Decision: Keep only the 50 most recent messages during the active lobby session and clear that history when the lobby ends.
Rationale: This satisfies late-join visibility while limiting retention risk and avoiding persistence requirements outside session-domain runtime state.
Alternatives considered: Persisting full history after the lobby or exposing no history at all; both were rejected because they either expand data-retention scope or fail the late-join use case.

## Decision 2: Lobby chat locks at match start and remains read-only

Decision: Lock lobby chat when the match starts, preserve prior messages as read-only, and expose a machine-readable locked-state message.
Rationale: This avoids cross-channel confusion and gives both UI and tests an explicit transition outcome.
Alternatives considered: Continuing the same chat thread into the match or disabling chat without showing prior messages; both weaken clarity and testability.

## Decision 3: Moderation unavailability fails closed

Decision: When moderation is enabled but unavailable, block sends and return a structured temporary-unavailable error.
Rationale: Fail-closed behavior aligns with safety and competitive-integrity goals while remaining explicit enough for contract tests.
Alternatives considered: Fail-open and queue-until-recovered; both were rejected because they either bypass moderation or create delayed-delivery ambiguity.

## Decision 4: Server-authoritative ordering is enforced through delivery sequence

Decision: The server assigns a monotonically increasing delivery sequence and canonical timestamp to every accepted message.
Rationale: Sequence-based ordering is easier to validate across clients than relying on client clocks or arrival order.
Alternatives considered: Client-side ordering or timestamp-only ordering; both risk ties and inconsistent rendering.

## Decision 5: Dedupe uses a client-supplied idempotency key

Decision: Every send attempt carries a `clientMessageId` that serves as the idempotency key for HTTP and WebSocket message submission.
Rationale: This makes reconnect resend, retry collapse, and contract-generated tests deterministic and machine-readable.
Alternatives considered: Hash-only dedupe or server-generated dedupe windows; these were rejected because they cannot reliably distinguish intentional repeated content from accidental retransmission.

## Decision 6: Structured error payloads are shared across interfaces

Decision: Use one normalized error shape with `errorCode`, `category`, `message`, `retryable`, optional `retryAfterSeconds`, and structured `details`.
Rationale: This closes the contract-generation gap by making error handling explicit instead of embedding logic in prose or free-form strings.
Alternatives considered: Per-endpoint ad hoc errors or message-only failures; both were rejected because they weaken automation and traceability.

## Decision 7: Contracts declare explicit authentication and authorization rules

Decision: HTTP and WebSocket contracts explicitly require authenticated lobby participants and document how `allowed`, `muted`, and `banned` states affect send and history operations.
Rationale: Auth and permission behavior must be machine-visible so scaffolding and tests can differentiate 401, 403, and policy-specific blocked states.
Alternatives considered: Leaving auth rules in the spec only; rejected because it leaves generation-time ambiguity in the contracts.
