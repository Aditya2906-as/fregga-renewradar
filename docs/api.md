# API reference

Base URL: `http://localhost:5000/api` (local) or `https://renewradar-api.onrender.com/api` (live).
Protected routes need `Authorization: Bearer <token>`.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | /health | No | Health check |
| POST | /auth/register | No | Create account, returns JWT |
| POST | /auth/login | No | Log in, returns JWT |
| GET | /subscriptions | Yes | List (query: status, category, q, sort) |
| POST | /subscriptions | Yes | Create |
| PUT | /subscriptions/:id | Yes | Update |
| PATCH | /subscriptions/:id/status | Yes | Set active / paused / cancelled |
| DELETE | /subscriptions/:id | Yes | Delete |
| GET | /subscriptions/insights | Yes | Dashboard numbers |
| POST | /analysis | Yes | AI (or rule-based) analysis, rate limited |

`sort` accepts: `renewal`, `cost`, `name`, `newest`.

## Examples

### Register
`POST /auth/register`
```json
{ "name": "Asha", "email": "asha@example.com", "password": "secret123" }
```
`201`
```json
{ "token": "<jwt>", "user": { "id": "...", "name": "Asha", "email": "asha@example.com" } }
```

### Create a subscription
`POST /subscriptions`
```json
{ "name": "Netflix", "cost": 649, "cycle": "monthly", "startDate": "2026-01-10",
  "category": "Entertainment", "usage": 1 }
```
`201` (includes computed fields)
```json
{ "_id": "...", "name": "Netflix", "cost": 649, "cycle": "monthly", "status": "active",
  "monthlyCost": 649, "nextRenewal": "2027-01-10T00:00:00.000Z" }
```

### Insights
`GET /subscriptions/insights`
```json
{
  "activeCount": 6, "monthlyTotal": 1892.5, "yearlyTotal": 22710,
  "byCategory": [{ "category": "Fitness", "monthly": 1000 }],
  "upcoming": [{ "_id": "...", "name": "Spotify", "daysLeft": 4 }],
  "review": { "items": [{ "name": "Netflix", "usage": 1, "monthlyCost": 649 }],
              "potentialMonthlySavings": 649 }
}
```

### Analysis
`POST /analysis`
```json
{
  "source": "ai",
  "healthScore": 62,
  "monthlyTotal": 1892.5,
  "potentialMonthlySavings": 649,
  "summary": "...",
  "recommendations": [{ "name": "Netflix", "action": "cancel", "reason": "...", "monthlySaving": 649 }],
  "tips": ["..."]
}
```
`source` is `"rules"` when no key is configured or the AI call failed (then `notice` explains why).

## Errors

All errors are JSON with a `message`.

| Status | Meaning |
|---|---|
| 400 | Validation failed (`errors` array) or invalid id |
| 401 | Missing, invalid or expired token; wrong credentials |
| 404 | Not found, or not owned by the user |
| 409 | Email already registered |
| 429 | Analysis rate limit reached |
| 500 | Unexpected server error |