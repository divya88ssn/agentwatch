# Domain-first UX verification (post-Phase 3 acceptance)
2026-12-31. Base commit: dad815156597ee6b272b78983eb6234499f11831. Product amendment: [domain-first main panel](../../../product/phase3/domain-first-ux-amendment.md).

The existing historical left panel and shell are byte-identical (no change to src/main.tsx or its styles). The default Phase 3 main panel is domain-first; the canonical, compare and control views are retained as secondary routes. The reviewed data and acceptance ledgers are unchanged. The former C321 graphical artifacts document the originally accepted implementation, not this UX amendment.

Reproducible actual-browser check: run the built site on port 4275 (`npm run build && npm run preview -- --port 4275`); then run `ATLAS_QA_CHROMIUM=/path/to/chromium python docs/engineering/phase3-capability-atlas/domain-ux-qa/verify.py` with Python Playwright. Optionally set ATLAS_QA_URL. The script checks headings, overlay filtering, scoped detail and focus return, individual and category selection, search/empty, secondary canonical/comparison/control screens, direct route, mobile widths/no overflow and page errors. Chromium screenshots are from the real app with accepted corpus.

## Candidate results
- `npm ci`, `npm run ci`: PASS (192/192 tests, six validators, TypeScript/Vite build; existing bundle-size warning only).
- `node scripts/integrate-phase3-matrices.mjs check`, `node scripts/validate-phase3-partition.mjs --all`, strict task/phase status, diff check: PASS; Phase 3 remains 22/22 tasks, 66/66 criteria and 6/6 P3 product gates.
- Actual Chromium on the candidate: PASS. Screenshot evidence: [default hierarchy](desktop-overview.png), [selected Hermes expanded Memory](desktop-agent.png), [self-hosted category expanded Memory](desktop-category.png), [320px](mobile-320.png), [375px](mobile-375.png). Historical sidebar unchanged; all underlying evidence curated before this PR. No page-wide overflow at tested widths, no browser errors. No external runtime or deployment claims.

Independent exact-head reviewer and owner approval still required before merge.
