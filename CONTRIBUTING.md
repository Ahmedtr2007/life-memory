# Contributing

## Access model

- Only the maintainer (@OussamaBouali88) can push to this repository.
- Everyone else contributes from a **fork** and opens a **pull request**. Direct pushes are rejected by the `main` branch ruleset.

## Branches

- `main` — always deployable. Protected: no direct pushes, changes arrive by pull request only.
- `feature/LM-<issue>-<short-name>` — one Jira work item per branch, e.g. `feature/LM-223-register-api`.
- `fix/LM-<issue>-<short-name>` — bug fixes.
- `chore/<short-name>` — tooling, docs, dependency updates.

Work from a fork. Fork the repo on GitHub, then:

```bash
git clone https://github.com/<your-username>/life-memory.git
cd life-memory
git remote add upstream https://github.com/OussamaBouali88/life-memory.git
git fetch upstream
git switch -c feature/LM-223-register-api upstream/main
```

Keep your branch up to date with `main`:

```bash
git fetch upstream
git rebase upstream/main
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

1. Rebase on `upstream/main` and run `npm install` and `npm run build`.
2. Push the branch to **your fork** and open a PR against `OussamaBouali88/life-memory:main`.
3. Title the PR `[LM-223] Add registration endpoint` and link the Jira issue.
4. At least one review approval from the maintainer is required before merging.
5. The maintainer squash-merges into `main`, then the branch is deleted.

## Rules

- Never commit `.env`, credentials, API keys or generated `node_modules`.
- Never force-push or delete `main` (blocked by the ruleset).
- Keep backend logic in `services/`, HTTP concerns in `controllers/`, and routes declarative in `routes/`.
- Reuse `@life-memory/shared` schemas instead of redefining validation per workspace.
