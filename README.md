# Internal Tools Platform — Devin POC

A minimal, self-built alternative to a low-code internal tool platform: a shared **platform layer**
(auth, RBAC, audit, app shell) plus the **first tool built on it**, a KYC review queue with
maker-checker dual control. The point is to prove the pattern we would reuse for the next ~10
internal tools, not to be complete.

## Architecture

```
lib/platform/     shared layer, tool-agnostic
  db.ts           better-sqlite3 connection + schema bootstrap
  session.ts      HMAC-signed session token (node:crypto)
  auth.ts         getCurrentUser / requireUser / requirePermission
  rbac.ts         roles -> permissions, assertCan()
  audit.ts        append-only audit writes + reads
  registry.ts     tool registry that drives the sidebar
  users.ts        user lookups

lib/kyc/          tool logic: state machine + authorization for KYC cases
app/(app)/tools/  tool routes rendered inside the shared shell
```

Rules the platform enforces, not the UI:

- **RBAC is server-side.** Every page calls `requirePermission(...)` and every mutation re-checks
  via `assertCan(...)` inside the domain function. Hidden buttons are cosmetic only.
- **Audit is append-only.** `recordAuditEvent` runs inside the same `db.transaction()` as the
  mutation, so a state change and its audit row commit together or not at all. `audit_log` has
  `BEFORE UPDATE`/`BEFORE DELETE` triggers that abort, and there is no update/delete code path.

| Role       | KYC view | Recommend | Confirm | Audit log |
| ---------- | -------- | --------- | ------- | --------- |
| analyst    | yes      | yes       | no      | no        |
| compliance | yes      | no        | yes     | yes       |
| admin      | yes      | no        | no      | yes       |

## Maker-checker

```
pending --(analyst recommends)--> recommended_approve|recommended_reject
        --(compliance confirms, must be a different user)--> approved|rejected
```

Dual control is enforced in `confirmCase`: if `case.recommended_by === actor.id` the mutation
throws before any write.

## Running it

Requires Node 22+ (see `.nvmrc`).

```bash
npm install
npm run seed   # rebuilds data/app.db, and writes a random SESSION_SECRET to .env.local if absent
npm run dev    # http://localhost:3000
npm test       # authorization tests (vitest)
```

`SESSION_SECRET` is required and has no default — the server refuses to start without it.

## Demo users

Sign-in is demo mode: pick a user on the login page, no passwords.

| User        | Role       |
| ----------- | ---------- |
| Asha Patel  | analyst    |
| Marcus Cole | compliance |
| Dana Reyes  | admin      |

Walkthrough: sign in as Asha, recommend approval on a pending case, sign out, sign back in as
Marcus, confirm it, then open the Audit Log to see both rows.

## Adding tool #2

1. Add domain logic under `lib/<tool>/`, taking `db` and the acting `User`, calling `assertCan`
   for authorization and `recordAuditEvent` inside the same transaction as each mutation.
2. Add any new permission to `Permission` and the relevant roles in `lib/platform/rbac.ts`.
3. Add routes under `app/(app)/tools/<tool>/`; they inherit the shell and session automatically.
   Start each page with `await requirePermission("<tool>.view")`.
4. Register the tool in `TOOL_REGISTRY` (`lib/platform/registry.ts`) with its `permission` — the
   sidebar filters entries by role, so nothing else is needed for navigation.
