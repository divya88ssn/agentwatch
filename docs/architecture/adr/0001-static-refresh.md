# ADR-0001: Static app and versioned monthly data
Status: Accepted design direction; deployment and schedule not activated.
Context: initial market watch is a public, read-only list of 21 provisional agents with monthly evidence refresh. It needs transparent provenance, not live user-specific state.
Decision: React/TypeScript with Vite builds versioned JSON into static assets. Keep source research, deterministic collection, and validation outside the browser. Store change history in Git; a scheduled Dot job may propose a data-only commit once configured. Amplify static hosting is optional.
Alternatives: (a) always-on API/database, unnecessary for this frequency/size; (b) client calls each source, introduces CORS/failure/secrets/consistency issues; (c) scheduled GitHub Actions or serverless collector, viable later but not required.
Consequences: simple low-maintenance serving, reproducible snapshots; coverage must be explicit and publish requires a new approved build. Revisit if user accounts, frequent updates, query complexity or multiple writers justify a backend.
