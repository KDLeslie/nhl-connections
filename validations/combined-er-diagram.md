# Consolidated Entity-Relationship Diagram

This diagram consolidates every `specs/*/data-model.md` file into one canonical ERD. To keep the diagram readable, closely related request models, projections, policies, UI states, operational events, and retry records are attached to their shared root entity instead of being rendered as separate boxes.

```mermaid
erDiagram
    %% Identity, account, and profile
    PlayerIdentity {
        string identityId PK
        string role
        string displayName
    }
    PlayerAccount {
        string accountId PK
        string username
        string emailCanonical
    }
    GuestSession {
        string guestSessionId PK
        string status
        datetime expiresAt
    }
    PlayerProfile {
        string profileId PK
        bool matchHistoryEnabled
        int recentGamesLimit
    }
    CompetitiveRating {
        string competitiveRatingId PK
        int eloRating
        string ratingStatus
    }
    AuthSession {
        string authSessionId PK
        string status
        bool rememberMe
    }
    AuthenticationAttempt {
        string attemptId PK
        string result
        int consecutiveFailedCount
    }
    MfaChallenge {
        string challengeId PK
        string status
        datetime expiresAt
    }

    %% Social, messaging, and invites
    FriendRequest {
        string requestId PK
        string status
        datetime expiresAt
    }
    Friendship {
        string friendshipId PK
        datetime createdAt
    }
    PresenceState {
        string presenceId PK
        string onlineStatus
        datetime lastSeenAt
    }
    DirectMessageThread {
        string threadId PK
        string threadStatus
        datetime lastAcceptedMessageAt
    }
    DirectMessage {
        string messageId PK
        string deliveryState
        string moderationState
    }
    LobbyInvite {
        string inviteId PK
        string status
        datetime expiresAt
    }
    SpectateInvite {
        string inviteId PK
        string status
        datetime expiresAt
    }

    %% Lobby and matchmaking
    Lobby {
        string lobbyId PK
        string lobbyType
        string status
    }
    LobbyParticipant {
        string lobbyParticipantId PK
        string role
        datetime joinedAt
    }
    LobbyMessage {
        string messageId PK
        int deliverySequence
        datetime createdAt
    }
    MatchmakingRequest {
        string requestId PK
        string queueMode
        string status
    }
    MatchAssignment {
        string assignmentId PK
        string status
        datetime resolvedAt
    }

    %% Match runtime, turn flow, and powerups
    MatchSession {
        string matchId PK
        string status
        int stateVersion
    }
    MatchParticipant {
        string participantId PK
        string connectionState
        string actionEligibility
    }
    SpectatorSession {
        string spectatorSessionId PK
        string status
        datetime connectedAt
    }
    MatchStateVersion {
        string stateVersionId PK
        int version
        string phase
    }
    TurnState {
        string turnId PK
        datetime expiresAt
        int remainingMs
    }
    SubmissionAttempt {
        string submissionId PK
        string status
        datetime submittedAt
    }
    ValidationOutcome {
        string outcomeId PK
        string status
        string reasonCode
    }
    ChainEntry {
        string chainEntryId PK
        int orderIndex
        datetime acceptedAt
    }
    ValidationEvidence {
        string evidenceId PK
        string teamId
        string seasonLabel
    }
    PowerupCatalogItem {
        string powerupId PK
        string displayName
        string availabilityState
    }
    MatchPowerupLoadout {
        string loadoutId PK
        string loadoutState
        int selectionCount
    }
    PowerupInventory {
        string inventoryId PK
        int availableCount
        datetime updatedAt
    }
    PowerupActivation {
        string activationId PK
        string status
        datetime activatedAt
    }
    PowerupConsumption {
        string consumptionId PK
        string status
        datetime recordedAt
    }

    %% Solo practice and solution review
    PracticeChallenge {
        string challengeId PK
        string startPlayerId
        string endPlayerId
    }
    PracticeAttempt {
        string practiceAttemptId PK
        string status
        int stepCount
    }
    PracticeSubmission {
        string submissionId PK
        string outcome
        datetime submittedAt
    }
    CompletedAttempt {
        string completedAttemptId PK
        int stepCount
        datetime completedAt
    }
    SolutionPath {
        string solutionPathId PK
        int stepCount
        string pathKind
    }
    SolutionPathStep {
        string solutionStepId PK
        int orderIndex
        string evidenceSummary
    }

    %% NHL graph and refresh pipeline
    CanonicalPlayer {
        string canonicalPlayerId PK
        string displayName
        string normalizedName
    }
    TeammateRelationship {
        string relationshipId PK
        string relationshipStatus
        string supportingSeasonLabel
    }
    RelationshipUpdateBatch {
        string batchId PK
        string processingStatus
        datetime queryReadyAt
    }
    RefreshRun {
        string refreshRunId PK
        string runStatus
        datetime sourceCutoffAt
    }
    DatasetVersion {
        string datasetVersionId PK
        string publicationStatus
        datetime publishedAt
    }
    MatchValidationBinding {
        string bindingId PK
        string bindingStatus
        datetime boundAt
    }

    %% Ratings and leaderboard
    MatchRatingUpdate {
        string ratingUpdateId PK
        int ratingDelta
        datetime resolvedAt
    }
    LeaderboardView {
        string leaderboardViewId PK
        string viewScope
        string resultState
    }
    LeaderboardEntry {
        string leaderboardEntryId PK
        int rankPosition
        int currentElo
    }

    PlayerIdentity ||--o| PlayerAccount : registers_as
    PlayerIdentity ||--o| GuestSession : starts
    PlayerAccount ||--|| PlayerProfile : owns
    PlayerAccount ||--|| CompetitiveRating : has
    PlayerAccount ||--o{ AuthSession : opens
    PlayerAccount ||--o{ AuthenticationAttempt : receives
    PlayerAccount ||--o{ MfaChallenge : requires

    PlayerAccount ||--o{ FriendRequest : requester
    PlayerAccount ||--o{ Friendship : participant
    PlayerAccount ||--o| PresenceState : exposes
    Friendship ||--o{ DirectMessageThread : enables
    DirectMessageThread ||--o{ DirectMessage : contains
    PlayerAccount ||--o{ DirectMessage : sends
    Lobby ||--o{ LobbyInvite : issues
    PlayerAccount ||--o{ LobbyInvite : sends_or_receives
    MatchSession ||--o{ SpectateInvite : issues
    PlayerAccount ||--o{ SpectateInvite : sends_or_receives

    Lobby ||--o{ LobbyParticipant : has
    PlayerIdentity ||--o{ LobbyParticipant : joins_as
    Lobby ||--o{ LobbyMessage : contains
    Lobby ||--o{ MatchmakingRequest : fills_from
    PlayerIdentity ||--o{ MatchmakingRequest : submits
    MatchmakingRequest ||--o| MatchAssignment : selected_by
    Lobby ||--o| MatchSession : creates
    MatchAssignment }o--o| MatchSession : creates_or_joins

    MatchSession ||--o{ MatchParticipant : has
    PlayerIdentity ||--o{ MatchParticipant : plays_as
    MatchSession ||--o{ SpectatorSession : hosts
    PlayerAccount ||--o{ SpectatorSession : watches_as
    MatchSession ||--o{ MatchStateVersion : publishes
    MatchSession ||--|| TurnState : runs
    TurnState ||--o{ SubmissionAttempt : scopes
    SubmissionAttempt ||--|| ValidationOutcome : resolves_to
    ValidationOutcome ||--o| ChainEntry : appends
    ChainEntry }o--|| CanonicalPlayer : names
    ValidationOutcome }o--o| ValidationEvidence : uses
    ValidationEvidence }o--o{ TeammateRelationship : supported_by
    CanonicalPlayer ||--o{ TeammateRelationship : endpoint

    MatchParticipant ||--o{ MatchPowerupLoadout : configures
    PowerupCatalogItem ||--o{ MatchPowerupLoadout : selected_in
    MatchParticipant ||--|| PowerupInventory : carries
    MatchSession ||--o{ PowerupActivation : receives
    MatchParticipant ||--o{ PowerupActivation : triggers
    PowerupActivation ||--o| PowerupConsumption : records
    PowerupConsumption }o--|| PowerupInventory : decrements

    PlayerIdentity ||--o{ PracticeAttempt : starts
    PracticeChallenge ||--o{ PracticeAttempt : drives
    PracticeAttempt ||--o{ PracticeSubmission : receives
    PracticeAttempt ||--o| CompletedAttempt : yields
    CompletedAttempt ||--o| SolutionPath : reveals
    SolutionPath ||--o{ SolutionPathStep : contains
    SolutionPathStep }o--|| CanonicalPlayer : traverses

    RelationshipUpdateBatch ||--o{ CanonicalPlayer : upserts
    RelationshipUpdateBatch ||--o{ TeammateRelationship : upserts
    RefreshRun ||--o{ RelationshipUpdateBatch : processes
    RefreshRun ||--o| DatasetVersion : publishes
    DatasetVersion ||--o{ MatchValidationBinding : assigns
    MatchSession ||--o{ MatchValidationBinding : binds

    MatchSession ||--o{ MatchRatingUpdate : finalizes
    PlayerAccount ||--o{ MatchRatingUpdate : receives
    CompetitiveRating ||--o{ MatchRatingUpdate : changes
    PlayerAccount ||--o{ LeaderboardView : requests
    LeaderboardView ||--o{ LeaderboardEntry : lists
    CompetitiveRating ||--o{ LeaderboardEntry : orders
```

## Canonicalization Notes

- `PlayerIdentity` is the shared actor root behind guest users, registered users, lobby participants, match participants, and practice players.
- `PlayerAccount` consolidates `PlayerAccount`, `RegisteredPlayerAccount`, and the durable account owner implied by profile, authentication, social, and rating features.
- `Lobby` consolidates `Lobby`, `PrivateLobby`, `PublicLobby`, and the pre-match setup context that later produces a playable `MatchSession`.
- `MatchmakingRequest` covers both open matchmaking requests and ranked queue requests; `MatchAssignment` covers lobby assignment, match assignment, and duplicate-suppressed reservation attempts.
- `MatchSession` is the shared root for realtime join, turn ownership, timeout, disconnect/reconnect, spectator, authoritative-state, and concurrent-match features.
- `SubmissionAttempt` and `ValidationOutcome` collapse the parallel naming used by turn submissions, real-game validation, invalid-player handling, duplicate-submission prevention, and authoritative action processing.
- `ValidationEvidence`, `CanonicalPlayer`, `TeammateRelationship`, `DatasetVersion`, and `MatchValidationBinding` cover the gameplay-validation path from NHL graph ingestion through match-time evidence reads.
- `PracticeAttempt`, `CompletedAttempt`, `SolutionPath`, and `SolutionPathStep` cover solo practice, solution-step review, full-path review, and optimal-solution views.
- `MatchRatingUpdate`, `CompetitiveRating`, `LeaderboardView`, and `LeaderboardEntry` cover ELO initialization, post-match ELO updates, opponent-rating views, matchmaking bands, and competitive leaderboard reads.

## Coverage Map

- Account and profile: UC-01 through UC-04 plus UC-25 through UC-29 map into `PlayerAccount`, `PlayerProfile`, `AuthSession`, `CompetitiveRating`, `MatchRatingUpdate`, and `LeaderboardView`.
- Match join, lobby, invites, spectating, friends, and chat: UC-05 plus UC-17 through UC-24 map into `Lobby`, `LobbyParticipant`, `LobbyInvite`, `LobbyMessage`, `FriendRequest`, `Friendship`, `DirectMessageThread`, `DirectMessage`, `SpectateInvite`, and `SpectatorSession`.
- Realtime multiplayer, turn flow, powerups, and reliability: UC-06 through UC-16 plus UC-40 through UC-46 map into `MatchSession`, `TurnState`, `SubmissionAttempt`, `ValidationOutcome`, `ChainEntry`, `MatchPowerupLoadout`, `PowerupInventory`, `PowerupActivation`, and `PowerupConsumption`.
- Solo play and connection explanation: UC-30 through UC-36 map into `PracticeChallenge`, `PracticeAttempt`, `PracticeSubmission`, `CompletedAttempt`, `SolutionPath`, `SolutionPathStep`, `ValidationEvidence`, and `CanonicalPlayer`.
- NHL graph ingestion and refresh: UC-37 through UC-39 map into `RelationshipUpdateBatch`, `CanonicalPlayer`, `TeammateRelationship`, `RefreshRun`, `DatasetVersion`, and `MatchValidationBinding`.

