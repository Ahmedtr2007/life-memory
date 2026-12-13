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

### Batch pull requests

One PR should normally cover one Jira work item. A **batch PR** is an exception for
tightly coupled tickets that cannot be reviewed safely in isolation:

- Keep the tickets related (same epic) and list every key in the PR title, e.g.
  `[LM-227, LM-233, LM-234] Add recovery screens and app shell`.
- Map each change to its ticket in the PR description, and call out tickets that
  ship inside another ticket's commit (for example responsive styles delivered with
  a navigation shell).
- Link and close **every** listed ticket from the squash-merge commit.
- Never use a batch PR to bundle unrelated work — that still needs its own PR.

`PR #4` is the reference example: five tickets, one reviewed and verified batch.

## Rules

- Never commit `.env`, credentials, API keys or generated `node_modules`.
- Never force-push or delete `main` (blocked by the ruleset).
- Keep backend logic in `services/`, HTTP concerns in `controllers/`, and routes declarative in `routes/`.
- Reuse `@life-memory/shared` schemas instead of redefining validation per workspace.
