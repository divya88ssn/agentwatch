# Use-case browser QA

Engineering baseline: owner-approved PR #16, main ed9678bdc51206689687b41395381ce27b919db5.

Run a locally built production app, with Python Playwright and a compatible Chromium executable (uncommitted tooling, no production dependency):

```sh
npm ci
npm run build
python -m http.server 4199 --bind 127.0.0.1 --directory dist
# In another shell in the same network namespace:
python scripts/use-case-browser-qa.py --chromium /path/to/chromium --screenshots /tmp/agentwatch-usecase-shots
```

The check drives actual browser controls. It verifies four navigation tabs, all three categories, all evidence kinds, each domain, all 21 agent hash deep links, each source disclosure and an HTTPS source link, official-agent-detail and registry return navigation, zero-record empty state, combined filters, zero JavaScript page errors, and page width at 1440×1000, 1024×800, 768×900, 390×844 and 320×740. Screenshot captures cover the overview plus selected Tomo and Alien details at each viewport.

The environment's /usr/bin/chromium wrapper had no underlying binary, and standard Playwright Chromium CDN download was blocked (403). Isolated npm `@sparticuz/chromium` installation extracted Chromium 158.0.8127.0 to /tmp/chromium, which rendered and interacted with the built app. This is QA-only tooling and not in the app's dependency manifest.

Independent baseline browser review reproduced a 320px overflow (scrollWidth 359), caused by the single-column grid's automatic minimum sizing and evidence filter intrinsic width. Fixed mobile grid minmax(0,1fr), workspace min-width, stacked narrow filter labels/selects and wrapping badge text, then re-ran all viewport checks. Initial and revised screenshots were visually inspected locally; registry cards/filters/source disclosure readable and 320px page no longer overflows. Masthead uses weekly source audit terminology; this is not a claim that a scheduled run succeeded.

Final independent review must repeat these checks against the exact remote candidate; owner decision on this cycle remains pending. No browser network action beyond local preview; external source hrefs verified without navigating to third-party accounts.
