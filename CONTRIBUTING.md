# Contributing
1. Confirm scope, acceptance IDs and baseline commit using the [task template](docs/engineering/task-template.md).
2. Branch from main and use a separate worktree for each writing lane. Record expected write paths.
3. Change the smallest relevant scope; update the matching specs and tests for behavioral changes. Use source-backed paraphrases and links for market data.
4. Run local CI: `npm ci`, then `npm run ci`. Keep test output outside tracked files. Document unavailable checks; never label them passed.
5. Submit a change summary, commit SHA, spec IDs, validation results and risks for independent review. Follow [merge policy](docs/engineering/merge-policy.md). Owner decides whether to merge and publish.
