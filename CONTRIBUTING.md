# Contributing — branching conventions (LM-216)

## Branches

- `main` — always deployable. Protected: no direct pushes, changes arrive by pull request only.
- `feature/LM-<issue>-<short-name>` — one Jira work item per branch, e.g. `feature/LM-223-register-api`.
- `fix/LM-<issue>-<short-name}` — bug fixes.
- `chore/<short-name>` — tooling, docs, dependency updates.

Create a branch from the latest `main`:

```bash
git switch main
git pull
git switch -c feature/LM-223-register-api
```

## Commits

Use Conventional Commits prefixed with the Jira key:

```
feat(LM-223): add registration endpoint
fix(LM-224): reject expired refresh tokens
docs(LM-216): document branching conventions
chore(LM-213): configure Tailwind and Axios
```

## Pull requests

1. Rebase on `main` and run `npm run build`.
2. Open a PR titled `[LM-223] Add registration endpoint` and link the Jira issue.
3. At least one review approval is required before merging.
4. Squash-merge into `main`, then delete the branch.

## Rules

- Never commit `.env`, credentials, API keys or generated `node_modules`.
- Never commit directly to `main` or force-push it.
- Keep backend logic in `services/`, HTTP concerns in `controllers/`, and routes declarative in `routes/`.
- Reuse `@life-memory/shared` schemas instead of redefining validation per workspace.
