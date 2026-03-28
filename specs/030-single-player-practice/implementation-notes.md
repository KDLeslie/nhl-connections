# Implementation Notes: UC-30 Single-Player Practice

## Delivery Summary

Implemented on 2026-03-27:

- Session-scoped backend practice services, repository, routes, and access guard.
- Frontend practice client, route integration, startup shell, chain view, completion panel, and structured rejection banner.
- Contract, integration, component, and unit coverage for startup, progression, completion, rejection, access-control, and exit flows.

## Validation Commands

### UC-30 contract suites

Command run from repo root:

```bash
node --test tests/contract/uc30/*.test.js
```

Observed result:

- Exit code: `0`
- Suites: `6`
- Pass: `6`
- Fail: `0`
- Duration: `1506.174988 ms`

### UC-30 integration suites

Command run from repo root:

```bash
node --test tests/integration/uc30/*.test.js
```

Observed result:

- Exit code: `0`
- Suites: `4`
- Pass: `4`
- Fail: `0`
- Duration: `1546.388916 ms`

### Full workspace verification

Command run from repo root:

```bash
npm run prepush
```

Observed result:

- Exit code: `0`
- `npm run build` passed.
- `npm run lint` passed.
- Backend coverage passed at 100% statements, branches, functions, and lines.
- Frontend coverage passed at 100% statements, branches, functions, and lines.

## Notes

- The workspace-specific form `npm run test -w backend -- ../tests/contract/uc30/*.test.js` quoted the glob in this repository and did not expand the file set, so repo-root `node --test ...` commands were used for deterministic UC-30 contract and integration verification.
