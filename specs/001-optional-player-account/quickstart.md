# Quickstart: Implementing UC-01

## 1. Install and Align Scope

- Run `npm install` from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09`.
- Copy `backend/.env.example` to `backend/.env` when you want a file-backed local SQLite database.

- Confirm implementation aligns with:
  - `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/spec.md`
  - `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/plan.md`
  - `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/contracts/registration-api.md`

## 2. Run the Registration Feature

- Start the backend with `npm run start -w backend`.
- The frontend registration flow is implemented in:
  - `frontend/src/components/RegisterPage/RegisterPage.tsx`
  - `frontend/src/components/RegistrationForm/RegistrationForm.tsx`
- The backend registration API is implemented in:
  - `backend/src/api/server.js`
  - `backend/src/api/routes/registration.routes.js`
  - `backend/src/services/registration-create-service.js`
  - `backend/src/services/registration-throttle-service.js`

## 3. Verify Automated Coverage

- Run the full workspace checks:
  - `npm test`
  - `npm run test:coverage`
  - `npm run lint`
  - `npm run build`
- Key automated suites:
  - Acceptance: `backend/tests/acceptance/registration.at-01.acceptance.test.js`
  - Contract: `backend/tests/contract/*.test.js`
  - Integration: `backend/tests/integration/*.test.js`
  - Frontend components/services: `frontend/src/**/*.test.ts*`

## 4. Validate Constitution Alignment

- Enforce RBAC transition (`guest_user` -> `registered_user`) only on success.
- Keep identity data in SQLite domain; no Neo4j ownership changes.
- Ensure registration flow does not impact real-time gameplay authority.
- Ensure security event logs never include plaintext credential values.

## 5. Traceability Checklist

- Trace implementation and automated coverage through:
  - `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/traceability.md`
  - `UCs/UC-01.md`
  - `SCs/SC-01.md`
  - `ATs/AT-01.md`
