# Architecture

## System overview

```mermaid
flowchart LR
  U[User browser] -->|HTTPS| FE[React SPA - Vercel]
  FE -->|REST + JWT| API[Express API - Render]
  API -->|Mongoose| DB[(MongoDB Atlas)]
  API -->|facts only| AI[Groq - gpt-oss]
```

## Authentication flow

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Express API
  participant D as MongoDB
  B->>A: POST /api/auth/login (email, password)
  A->>D: find user, select password
  D-->>A: user
  A-->>B: JWT (7 days)
  B->>A: GET /api/subscriptions (Bearer JWT)
  A->>A: verify JWT, load user
  A->>D: find({ user: userId })
  D-->>A: subscriptions
  A-->>B: JSON with monthlyCost and nextRenewal
```

## AI Analyser flow

```mermaid
flowchart TD
  A[POST /api/analysis] --> B[Load active subscriptions]
  B --> C[buildFacts: totals, health score, duplicates]
  C --> D{GROQ_API_KEY set?}
  D -- no --> F[ruleReport]
  D -- yes --> E[aiReport: call Groq]
  E -- timeout / error / invalid JSON --> F
  E -- ok --> G[sanitise: drop invented items, savings from our data]
  F --> H[JSON response]
  G --> H
```

## Data model

**User**: name, email (unique, lowercase), password (bcrypt hash, `select: false`)

**Subscription**: user (ref), name, cost, cycle (weekly | monthly | quarterly | yearly),
startDate, category, usage (1-5), status (active | paused | cancelled), notes

`monthlyCost` and `nextRenewal` are computed at read time and never stored, so they cannot go stale.

## Key design decisions

| Decision | Why |
|---|---|
| Renewal = start date + n cycles (not repeated +1 cycle) | Avoids month-end drift (Jan 31 -> Feb 29 -> Mar 31) |
| Computed fields not stored | Always correct, no background job needed |
| Every query filters by `user: req.user._id`; misses return 404 | Prevents cross-user data access without leaking existence |
| Server computes totals and health score; AI only writes advice | LLMs are unreliable at arithmetic |
| AI output validated (`sanitise`) | Invented subscriptions are dropped; savings come from our data |
| Rule-based fallback with the same response shape | App works without an API key or when the AI fails |
| Only name, category, cost, cycle, usage sent to the AI provider | Data minimisation: no email, name or user id |
| `/insights` registered before `/:id` | Otherwise Express treats "insights" as an id |
| Per-user rate limit on `/api/analysis` | Protects the API bill |
| Tour uses `data-tour` attributes, no library | Small, explainable, falls back to a centred card if a target is missing |