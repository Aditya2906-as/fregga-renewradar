# Testing

## Automated (Jest + Supertest + mongodb-memory-server)

```bash
cd server
npm test
```

| File | Covers |
|---|---|
| billing.test.js | Renewal date calculation (month-end clamping, future start dates, today), monthly cost per cycle |
| auth.test.js | Register, login, duplicate email, invalid input, password never returned |
| subscriptions.test.js | CRUD, validation, 401 without token, cross-user isolation, insights totals, pause behaviour |
| analysisFacts.test.js | Totals, health score, duplicate categories, ignoring paused/cancelled |
| analysis.test.js | Rule fallback, AI output sanitising, garbage / empty AI response fallback |

The AI provider is mocked (`fetch`), so tests need no API key and make no network calls to Groq.
The in-memory MongoDB binary is downloaded on first run, so the first run needs internet.

## Manual test results

Run each on the **live** site and mark the result. Replace the dates and results with your own.

| # | Scenario | Result | Notes |
|---|---|---|---|
| 1 | Register new account | TODO | |
| 2 | Login / wrong password shows error | TODO | |
| 3 | Add subscription | TODO | |
| 4 | Edit (date shows correctly, no off-by-one) | TODO | |
| 5 | Pause / resume / cancel | TODO | |
| 6 | Delete (confirm dialog) | TODO | |
| 7 | Search, each filter, each sort | TODO | |
| 8 | Insights match hand calculation | TODO | |
| 9 | Analyser with key / without key / wrong key | TODO | |
| 10 | Tour: first login, replay, skip, keyboard | TODO | |
| 11 | Refresh while logged in | TODO | |
| 12 | Expired or garbage token redirects to login | TODO | |
| 13 | Server stopped shows an error message | TODO | |
| 14 | Mobile (375px) and dark mode | TODO | |
| 15 | Cold start recovers after 15 min idle | TODO | |

## Bugs found and fixed

TODO: list real bugs you hit (what, root cause, fix, how you verified).

## Known gaps

- No automated frontend tests
- No end-to-end tests
- Rate limiter state is in memory (per instance)