# Environment Secrets (LM-277)

Environment variables and secrets are never committed to the repository. Each
environment supplies its own values; the repo only carries placeholder templates.

## Files

| File | Tracked | Contents |
| --- | --- | --- |
| `.gitignore` | yes | Ignores `.env` and `.env.*` at every level, re-allows `!.env.example` |
| `backend/.env.example` | yes | Placeholders / safe defaults for the API; copy to `backend/.env` |
| `frontend/.env.example` | yes | `VITE_API_URL` only; copy to `frontend/.env` |
| `backend/.env`, `frontend/.env` | **no** | Local development values (never commit) |
| production values | **no** | Injected by the platform secret store / environment (never written to a file in the repo) |

`.env.example` files must contain placeholders or non-sensitive defaults only
(for example `JWT_SECRET=replace-with-a-long-random-secret`). Never paste a real
key into an example file.

`backend/test/env-secrets.test.js` fails the test suite if any `.env` file
(other than `.env.example`) becomes tracked or if `.gitignore` stops ignoring
env files.

## Per-environment strategy

- **development / test**: `backend/.env` and `frontend/.env` on each developer
  machine, created from the `.env.example` templates. Defaults in
  `backend/src/config/env.js` keep the offline/test flows working without
  secrets.
- **production**: all variables come from the hosting platform's secret store
  or injected environment variables (`docker --env-file` from a CI secret,
  systemd `EnvironmentFile=` outside the repo, cloud secret manager, ...).
  `NODE_ENV=production` enables stricter startup validation:
  - `JWT_SECRET` is required;
  - `DEV_MAIL_LINKS` must be `false`;
  - `MAIL_TRANSPORT` must be `webhook` with `MAIL_WEBHOOK_URL` (the `console`
    transport prints one-time verification/reset links to the server log);
  - `CORS_ORIGIN` must list the exact production origins (no `*`).
- **frontend (`VITE_*`)**: variables prefixed with `VITE_` are compiled into the
  browser bundle and are **public**. Never put API keys, DB URLs or other
  secrets in `frontend/.env`.

Server-side-only values (`JWT_SECRET`, `DATABASE_URL`, `OPENAI_API_KEY`,
`MAIL_WEBHOOK_URL`) must never be prefixed with `VITE_` or exposed to the client.

## Generating secrets

Use at least 32 random bytes from a cryptographic source:

```bash
openssl rand -hex 32     # 64 hex characters, e.g. for JWT_SECRET
```

## Rotation

- If a secret is suspected to have leaked (committed, logged or shared), rotate
  it immediately in the provider/platform secret store, then redeploy so the new
  value is injected.
- Rotating `JWT_SECRET` invalidates all existing access tokens (users sign in
  again); rotating `MAIL_WEBHOOK_URL` / `OPENAI_API_KEY` only requires updating
  the injected value and redeploying.
- After any accidental commit of a real `.env`, remove the file from tracking
  (`git rm --cached`), purge it from history before sharing the repo, and rotate
  the exposed values — deleting the file alone does not undo the exposure.

## Accident recovery

```bash
git ls-files | grep -E '(^|/)\.env($|\.)' | grep -v '\.env\.example'   # expect no output
git check-ignore -v backend/.env frontend/.env                          # confirm ignored
```
