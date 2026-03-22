# Contract: Daily NHL Connection Refresh Interface (UC-38)

## Purpose

Define the externally visible backend behavior for scheduling or approving daily NHL relationship-data refresh runs, inspecting refresh outcomes and active dataset state, and ensuring gameplay validation uses only authoritative published dataset versions during overlap periods.

## Traceability

- Interface `Start Daily Refresh Run` supports `FR-001` through `FR-007`, including `FR-001a`, `FR-002a`, `FR-003a`, and `FR-006a`.
- Interface `Get Daily Refresh Run Status` supports `FR-007` through `FR-011` and `FR-015`, including `FR-007a`.
- Interface `Get Active Validation Dataset` supports `FR-012` through `FR-016a`, including `FR-014b`.

## Roles

- `admin`: may initiate approved manual refresh recovery runs and inspect operational refresh state.
- `registered_user`: no direct access to refresh controls; receives gameplay behavior that depends on authoritative published dataset versions.
- `guest_user`: no direct access to refresh controls; receives gameplay behavior that depends on authoritative published dataset versions.
- `backend_service`: approved internal caller for scheduled refresh initiation and validation-dataset inspection.
  - Backend-service refresh calls must include `x-internal-caller-secret` matching server configuration.

## Interfaces

### 1) Start Daily Refresh Run

- **Method**: `POST`
- **Path**: `/api/admin/dataset-refresh/runs`
- **Caller Role**: approved `admin` or approved `backend_service`

#### Request Body
- `triggerType` (`scheduled` | `manual_recovery`)
- `scheduledStartAt` (timestamp)
- `sourceCutoffAt` (timestamp)

#### Request Policy Rules
- Normal daily operation uses `triggerType=scheduled`.
- `triggerType=manual_recovery` is limited to approved operational recovery after a failed or blocked refresh and does not replace the required scheduled daily refresh.
- `sourceCutoffAt` must equal the effective refresh start time for source eligibility.
- The refresh must include all eligible source changes available up to `sourceCutoffAt`.
- "Eligible source changes" includes newly added records, corrected records, and removals or corrections that change which teammate relationships remain valid for gameplay validation.
- Later-arriving source changes must be deferred to a subsequent refresh run.
- A no-change run is still successful, but it does not create a replacement published dataset version.

#### Accepted Response
- **Status**: `202 Accepted`
- **Body**:
  - `refreshRunId` (string)
  - `runStatus` (`scheduled` | `fetching`)
  - `acceptedForProcessing` = `true`
  - `sourceCutoffAt` (timestamp)

### 2) Get Daily Refresh Run Status

- **Method**: `GET`
- **Path**: `/api/admin/dataset-refresh/runs/{refreshRunId}`
- **Caller Role**: approved `admin` or approved `backend_service`

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `refreshRunId` (string)
  - `runStatus` (`fetching` | `validating` | `applying_updates` | `quality_checking` | `published` | `completed_no_change` | `failed_fetch` | `failed_integrity`)
  - `scheduledStartAt` (timestamp)
  - `actualStartAt` (timestamp)
  - `completedAt` (timestamp, nullable)
  - `publicationChanged` (boolean)
  - `activeDatasetVersionAfterRun` (string)
  - `activeDatasetStateAfterRun` (`newly_published` | `last_known_good`)
  - `failureReason` (string, nullable)
  - `alertRaised` (boolean)

#### Response Policy Rules
- Failed fetch responses indicate that retries were exhausted and the last known good dataset remains active.
- Failed integrity responses indicate that candidate publication was blocked and the last known good dataset remains active.
- No-change responses indicate a successful run with no replacement published dataset version.

### 3) Get Active Validation Dataset

- **Method**: `GET`
- **Path**: `/api/internal/validation/active-dataset`
- **Caller Role**: approved `backend_service`

#### Query Parameters
- `matchId` (string, optional)
- `requestContext` (`new_match` | `active_match`, required)

#### Query Policy Rules
- Only published dataset versions may be returned for authoritative validation.
- If `requestContext=active_match`, the response must preserve the dataset version already bound to that match until the match concludes, is abandoned, or otherwise stops accepting authoritative validation requests.
- If `requestContext=new_match`, the response may return the newest published dataset version available at request time.
- Failed or partial candidate datasets must never be returned.
- During no-change refresh runs, the current published dataset remains the authoritative response.

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `datasetVersionId` (string)
  - `publicationStatus` (`active` | `last_known_good`)
  - `publishedAt` (timestamp)
  - `sourceCutoffAt` (timestamp)
  - `boundMatchId` (string, nullable)
  - `bindingPreserved` (boolean)

## Policy Rules

- Refresh-control interfaces are privileged and unavailable to normal gameplay users.
- Source eligibility for a refresh run is cut off at the exact refresh start time.
- No-change refresh runs remain successful without creating a new published dataset version.
- Last known good fallback remains authoritative whenever fetch retries are exhausted or integrity checks fail.
- Active matches stay pinned to one published dataset version for their full validation context.
- Newly eligible matches may adopt the newest published dataset after publication completes.

## Behavioral Guarantees

- A candidate dataset becomes authoritative only after validation and integrity checks pass.
- Failed or partial refresh candidates never become authoritative for gameplay validation.
- Refresh-run status remains inspectable after completion, including whether publication changed.
- Active-match overlap behavior remains deterministic because the backend controls dataset binding.

## Error Semantics

- Unauthorized or invalid-session admin requests return explicit authorization/session errors.
- Malformed refresh requests return explicit request-validation errors.
- Unknown `refreshRunId` values return scoped not-found errors.
- Requests for active validation datasets never return unpublished or partial candidate versions.
