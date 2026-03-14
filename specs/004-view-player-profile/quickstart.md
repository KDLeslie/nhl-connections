# Quickstart: Implementing UC-04 View Player Profile

## 1. Align Scope and Artifacts

- Confirm implementation aligns with:
  - `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/004-view-player-profile/spec.md`
  - `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/004-view-player-profile/plan.md`
  - `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/004-view-player-profile/contracts/profile-summary-api.md`

## 2. Implement Profile Summary Behavior

- Add profile summary open flow for registered and guest players.
- Enforce role/session-based behavior:
  - Registered valid session: show current ELO, W/L, and 5 most recent games.
  - Guest valid session: show default ELO, W/L = 0-0, and no recent games.
  - Invalid/expired session at profile open: deny access and prompt re-login or new guest session.
- Keep profile summary snapshot static while page remains open.
- If session expires while profile is open, keep current snapshot unchanged until explicit refresh/revisit; deny that next request until session recovery.
- Refresh/revisit profile to fetch a new snapshot when session is valid.
- Do not show historical trend data in summary view.
- Do not provide filtering/sorting controls in summary view.
- Keep complete historical games available through main full profile experience.

## 3. Implement Error and Partial-Data States

- Retrieval failure: show profile-unavailable error state with retry path.
- Partial retrieval for registered player: show available data and explicit missing-field indicators.
- Ensure no blank or misleading profile content is shown in failure/partial cases.

## 4. Add Required Automated Coverage

- Integration coverage mapped to AT-04:
  - `AT-04-01` Registered player success path
  - `AT-04-02` Guest limited-profile rules
  - `AT-04-03` No auto-refresh while open
  - `AT-04-04` Refresh/revisit retrieves updated snapshot
  - `AT-04-05` Retrieval failure handling (including session-invalid/session-expired denial variants)
  - `AT-04-06` Partial-data rendering
  - `AT-04-07` No historical trend data in summary
  - `AT-04-08` No filtering/sorting controls
- Contract tests for:
  - `GET /api/profile/summary` success (registered/guest), partial-data, invalid-session, unavailable, and post-expiry refresh denial cases
  - `GET /api/profile/history` registered success and guest-forbidden behavior

## 5. Run The Targeted Feature Suites

- Backend targeted suite:
  - `npm run test:profile -w backend`
- Frontend targeted suite:
  - `npm run test:profile -w frontend`
- Full coverage gates when ready:
  - `npm run coverage -w backend`
  - `npm run coverage -w frontend`
- Storybook review surfaces:
  - `frontend/src/components/ProfilePage/ProfilePage.stories.tsx`
  - `frontend/src/components/RecentGamesList/RecentGamesList.stories.tsx`

## 6. Validate Quality and Traceability

- Run required project checks: `npm test && npm run lint`.
- Verify requirement traceability against:
  - `UCs/UC-04.md`
  - `SCs/SC-04.md`
  - `ATs/AT-04.md`
  - `FR-001` through `FR-012`
  - `SC-001` through `SC-005`
- Confirm traceability matrix coverage in spec before merge.
- Confirm constitutional compliance evidence is present before merge.
