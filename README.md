# RenewRadar

> Track every subscription, see what renews soon, and find what is worth cancelling.

RenewRadar is a full-stack MERN app that turns scattered recurring payments (streaming, cloud storage, gym, courses) into one clear dashboard. It calculates renewal dates and monthly-equivalent costs, highlights subscriptions you barely use, and includes an AI Analyser that gives a health score and plain-language advice.

| | |
|---|---|
| **Live app** | https://fregga-renewradar.vercel.app/ |
| **API health check** | https://renewradar-api.onrender.com/api/health |
| **RepoLink** | https://github.com/Aditya2906-as/fregga-renewradar |
| **Demo login** | `demo@renewradar.app` / `Demo@1234` |

> **Note:** the API runs on a free Render instance that sleeps after 15 minutes of inactivity. The first request after a quiet period can take about a minute. The app is fine after that.

## Table of contents

1. [The problem](#the-problem)
2. [Features](#features)
3. [Screenshots](#screenshots)
4. [Tech stack](#tech-stack)
5. [Architecture](#architecture)
6. [Project structure](#project-structure)
7. [Getting started](#getting-started)
8. [Environment variables](#environment-variables)
9. [API overview](#api-overview)
10. [Testing](#testing)
11. [AI Analyser](#ai-analyser-in-app-feature)
12. [Deployment](#deployment)
13. [AI development experience with Code0](#ai-development-experience-with-code0)
14. [Engineering decisions](#engineering-decisions)
15. [Known limitations](#known-limitations)
16. [Future improvements](#future-improvements)
17. [Troubleshooting](#troubleshooting)

## The problem

People forget what they subscribe to. Small recurring charges add up, renewals arrive unnoticed, and services that are rarely used keep billing. RenewRadar answers three questions:

1. What am I paying per month and per year?
2. What renews soon?
3. Which subscriptions am I barely using and should I cancel?

## Features

**Accounts**
- Register and log in with JWT authentication; passwords hashed with bcrypt
- Each user can only see and change their own data

**Subscription management**
- Add, edit and delete subscriptions (name, cost, billing cycle, start date, category, usage rating, notes)
- Pause, resume or cancel without losing history
- Search by name; filter by status and category; sort by next renewal, cost, name or newest

**Smart calculations**
- Next renewal date calculated from the start date and billing cycle (handles month-end dates correctly)
- Weekly, monthly, quarterly and yearly costs converted to a monthly equivalent for fair comparison

**Dashboard**
- Monthly total, yearly projection and active count
- Spend by category
- Renewals in the next 30 days
- "Worth reviewing" list of low-usage subscriptions with potential savings

**AI Analyser**
- Subscription health score (0-100), summary, and cancel / pause / review / keep recommendations
- Works without an API key through a rule-based fallback

**Experience**
- Guided "How to use" tour with spotlight, keyboard support and first-login auto-start
- Light and dark mode (follows system setting), responsive layout, loading / empty / error states

## Screenshots

| | |
|---|---|
| ![Dashboard](docs/screenshots/02-dashboard.png) | ![AI Analyser](docs/screenshots/03-analyser.png) |
| ![Guided tour](docs/screenshots/04-tour.png) | ![Edit form](docs/screenshots/05-form-edit.png) |
| ![Mobile](docs/screenshots/06-mobile.png) | ![Dark mode](docs/screenshots/07-dark.png) |
| ![Code0](docs/screenshots/09-code0.png) | ![Dashboard](docs/screenshots/02-dashboard.png)

## Tech stack

| Layer | Technology |
|---|---|
| Database | MongoDB (Atlas), Mongoose |
| Backend | Node.js, Express |
| Frontend | React (Vite), React Router, Axios |
| Auth | JWT, bcryptjs |
| Validation | express-validator, Mongoose schema validation |
| Dates | date-fns |
| AI | Groq API (`openai/gpt-oss-20b` by default) |
| Testing | Jest, Supertest, mongodb-memory-server |
| Hosting | Vercel (frontend), Render (API), MongoDB Atlas (database) |

## Architecture

```mermaid
flowchart LR
  U[User browser] -->|HTTPS| FE[React SPA - Vercel]
  FE -->|REST + JWT| API[Express API - Render]
  API -->|Mongoose| DB[(MongoDB Atlas)]
  API -->|facts only| AI[Groq - gpt-oss]
```

- The **React SPA** stores the JWT in `localStorage` and attaches it to every request through an Axios interceptor. A 401 response clears the session and redirects to login.
- The **Express API** is layered as routes, then validation middleware, then controllers, then models. Business logic lives in pure functions (`utils/billing.js`, `services/analysisFacts.js`), which makes it easy to unit test.
- **Computed fields** (`monthlyCost`, `nextRenewal`) are derived at read time and never stored.
- **AI pipeline:** the server computes the facts, the model only writes advice, the response is validated, and a rule-based analyser takes over if the AI is unavailable.

More detail and diagrams: [docs/architecture.md](docs/architecture.md)

## Project structure

```
renewradar/
├── client/                      # React (Vite) frontend
│   ├── src/
│   │   ├── api/axios.js         # Axios instance + interceptors
│   │   ├── context/AuthContext.jsx
│   │   ├── components/          # AuthForm, InsightsPanel, SubscriptionForm,
│   │   │                        # SubscriptionList, AiAnalyser, GuidedTour
│   │   ├── pages/               # Login, Register, Dashboard
│   │   ├── App.jsx
│   │   └── index.css
│   ├── vercel.json              # SPA rewrite for Vercel
│   └── .env.example
├── server/                      # Express API
│   ├── src/
│   │   ├── config/db.js
│   │   ├── constants.js
│   │   ├── models/              # User, Subscription
│   │   ├── controllers/         # auth, subscription, analysis
│   │   ├── routes/
│   │   ├── middleware/          # auth, validate, errorHandler
│   │   ├── services/            # analysisFacts, ruleAnalyser, aiAnalyser
│   │   ├── utils/billing.js
│   │   ├── app.js
│   │   └── server.js
│   ├── scripts/seed.js          # demo data
│   ├── tests/
│   └── .env.example
├── docs/                        # architecture, API, testing, Code0 log, screenshots
└── README.md
```

## Getting started

### Prerequisites

- Node.js 18 or newer
- A MongoDB database (a free MongoDB Atlas cluster, or a local MongoDB)
- Git
- Optional: a Groq API key for AI-written advice (the app works without one)

### 1. Clone

```bash
git clone https://github.com/<your-username>/renewradar.git
cd renewradar
```

### 2. Backend

```bash
cd server
npm install
cp .env.example .env     # Windows: copy .env.example .env
```

Edit `server/.env` (see [Environment variables](#environment-variables)), then:

```bash
npm run dev              # http://localhost:5000
```

### 3. Frontend

In a second terminal:

```bash
cd client
npm install
cp .env.example .env
npm run dev              # http://localhost:5173
```

### 4. Optional: load demo data

```bash
cd server
npm run seed
```

Then log in with `demo@renewradar.app` / `Demo@1234`.

### Production build (frontend)

```bash
cd client
npm run build
npm run preview
```

## Environment variables

### Server (`server/.env`)

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB connection string, including the database name |
| `JWT_SECRET` | Yes | Long random string used to sign tokens |
| `PORT` | No | Defaults to `5000` (Render sets this automatically) |
| `CLIENT_URL` | No | Allowed frontend origin(s) for CORS, comma separated. Defaults to `http://localhost:5173` |
| `GROQ_API_KEY` | No | Enables AI-written advice. **The app works fully without it** |
| `AI_MODEL` | No | Defaults to `openai/gpt-oss-20b` |

### Client (`client/.env`)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | Yes | API base URL including `/api`, e.g. `http://localhost:5000/api` |

Secrets live only on the server. Nothing in the client bundle is secret.

## API overview

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | /api/auth/register | No | Create account |
| POST | /api/auth/login | No | Log in, returns JWT |
| GET | /api/subscriptions | Yes | List (filters: status, category, q, sort) |
| POST | /api/subscriptions | Yes | Create |
| PUT | /api/subscriptions/:id | Yes | Update |
| PATCH | /api/subscriptions/:id/status | Yes | Pause, resume or cancel |
| DELETE | /api/subscriptions/:id | Yes | Delete |
| GET | /api/subscriptions/insights | Yes | Dashboard numbers |
| POST | /api/analysis | Yes | AI / rule-based analysis (rate limited) |
| GET | /api/health | No | Health check |

Request and response examples: [docs/api.md](docs/api.md)

## Testing

```bash
cd server
npm test
```

Automated tests cover billing maths, authentication, validation, cross-user data isolation, insights totals, and the analyser (including AI failure fallbacks with the provider mocked). The first run downloads an in-memory MongoDB binary, so it needs internet access.

A manual test checklist with results is in [docs/testing.md](docs/testing.md).

## AI Analyser (in-app feature)

This is a product feature, separate from the Code0 development tool described below.

1. The server loads the user's active subscriptions and **computes the facts in code**: totals, low-usage spend, overlapping categories, and a health score.
2. If `GROQ_API_KEY` is set, the facts are sent to Groq and the model writes a short summary, recommendations and tips.
3. The response is **validated**. Recommendations for subscriptions that don't exist are dropped, and savings figures always come from the server's own data, never from the model.
4. If there is no key, or the AI call fails, times out or returns invalid output, a **rule-based analyser** returns the same response shape.

**Privacy:** only subscription name, category, cost, billing cycle, usage rating and renewal timing are sent to the AI provider. No name, email or user id is sent.

**Safety:** AI output is rendered as plain text, never as HTML. The endpoint is a POST, requires login, and is rate limited per user.

AI advice can be wrong, and the UI says so.

## Deployment

| Part | Platform | Notes |
|---|---|---|
| Database | MongoDB Atlas (free M0) | Network access allows `0.0.0.0/0` because Render's free tier has no fixed IP; access is protected by a strong database password |
| API | Render (free web service) | Root directory `server`, build `npm install`, start `npm start`, health check `/api/health` |
| Frontend | Vercel | Root directory `client`, framework Vite; `client/vercel.json` rewrites all routes to `index.html` |

Set `VITE_API_URL` on Vercel and `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `GROQ_API_KEY`, `AI_MODEL` on Render. `CLIENT_URL` must exactly match the Vercel origin.

## AI development experience with Code0


I used the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) as a development assistant for understanding code, testing, reviewing failure modes, and accessibility work. I reviewed every suggestion before keeping it and rewrote or rejected what I could not explain or verify. The full log with screenshots is in [docs/code0-log.md](docs/code0-log.md).

| # | Area | Files | Result |
|---|---|---|---|
| 1 | Code understanding | auth middleware, auth controller, Axios interceptor | [Complete authentication flow understood very well] |
| 2 | Testing | `billing.js`, `billing.test.js` | [Checked billing calculation to analyse and track expenses] |
| 3 | Review and hardening | `aiAnalyser.js` | [Reviewed integrated AI anlyser throughout] |
| 4 | Accessibility and refactoring | `GuidedTour.jsx` | [Validating each step of guide] |

### Task 1: Understanding the authentication flow

- **What I was doing:** Before extending the API, I wanted to confirm I understood how a login becomes an authorised request across the Axios interceptor, the auth middleware, and the controllers.
- **Prompt:** > Explain step by step how a request to GET /api/subscriptions is authenticated, from the Axios interceptor to the controller. What happens with a missing, expired or tampered token?"
- **How Code0 helped:** It explains routing and middleware authentication very well with robust auth infrastructure
- **What I verified independently:** I added temporary `console.log` statements in `auth.js` and traced real requests in the terminal. I tested a missing token, a garbage token, and an expired token (by temporarily shortening `expiresIn`), and compared the status codes with Code0's description. I removed the logs afterwards.
- **Outcome:** Provided deep and step by step explanation of asked query

### Task 2: Edge-case tests for the billing logic

- **What I was doing:** `nextRenewal` drives the whole dashboard, so I wanted stronger tests around date edge cases.
- **Prompt:** > Suggest edge-case Jest tests for nextRenewal and monthlyCost in billing.js: leap day, weekly cycle across a year boundary, start date today, future start date."
- **How Code0 helped:** it proposed the test case with several billing parameters
- **What I verified independently:** I ran `npm test` and then did a mutation check: I temporarily broke the comparison in `nextRenewal` and confirmed that tests failed, then restored it. I also wrote [14] test(s) of my own that Code0 did not suggest
- **Outcome:**  "billing.test.js went from X to Y tests, all passing. One bug found, but coverage improved

### Task 3: Failure-mode review of the AI service

- **What I was doing:** The analyser calls an external API, so I wanted to check how `aiAnalyser.js` behaves when that call fails or returns bad data.
- **Prompt:** > Review the aiAnalyser.js file and identify potential failure scenarios when communicating with the external AI API. Check how the application handles API timeouts, 429 rate-limit errors, invalid JSON responses, empty choices arrays, and unexpected API responses. Also check whether prompt-injection strings in subscription names could affect the analysis. Suggest improvements and test cases.
- **How Code0 helped:** I used Code0 by Fregga Labs inside VS Code to review the analyser implementation. It helped identify potential failure scenarios, including API request failures, rate limits, invalid responses, missing response data, and unexpected input. It also suggested handling errors gracefully and maintaining a fallback mechanism instead of allowing the application to crash.
- **What I verified independently:** I checked the suggestions against the actual implementation and the mocked-fetch tests in analysis.test.js. I focused on API failure responses, invalid response data, and fallback behaviour. I also reviewed whether the application could continue using rule-based analysis when the external AI service was unavailable.
- **Outcome:** The review helped validate the error-handling approach and highlighted the importance of fallback analysis. The main objective was to ensure that API failures would not interrupt the application's subscription analysis functionality.

### Task 4: Accessibility review of the guided tour

- **What I was doing:** The guided tour appears as a modal overlay, and I wanted to ensure that keyboard users could navigate it properly without accidentally interacting with the background page.
- **Prompt:** > Review the guided tour component for accessibility issues. Check keyboard navigation, focus management, Tab and Shift+Tab behaviour, Escape key handling, and arrow-key navigation. Identify whether keyboard focus can escape to the background page while the tour is open. Suggest improvements following accessibility best practices.
- **How Code0 helped:**  Code0 helped identify the potential focus-management problem in the modal. It suggested using a keyboard event handler to manage Tab and Shift+Tab navigation, identify focusable elements, and prevent focus from moving outside the tour card. It also helped structure the Escape-key handling and focus restoration. I would retain the existing tour navigation behaviour rather than replacing its arrow-key controls.
- **What I verified independently:** I reviewed the suggested implementation and focused on keyboard accessibility. The important checks included Tab and Shift+Tab navigation, Escape-key behaviour, arrow-key navigation, and focus restoration after closing the tour. I also considered responsive behaviour at 375px screen width and dark-mode compatibility.
- **Outcome:** The accessibility review provided a clear approach to improving keyboard navigation within the guided tour. It highlighted the importance of keeping keyboard focus within the modal while it is open and ensuring users can return to the main page after closing it.


### Reflection

TODO: two or three honest sentences on where Code0 helped most, where its output needed correction, and how I made sure I understood every part of the code I kept.

## Engineering decisions

- **Renewal dates:** computed as start date plus n cycles, not by repeatedly adding one cycle, so month-end dates don't drift (Jan 31, Feb 29, Mar 31).
- **Computed, not stored:** `monthlyCost` and `nextRenewal` are derived on every read, so they cannot go stale.
- **Data isolation:** every query includes the logged-in user's id; someone else's record returns 404.
- **Route order:** `/insights` is registered before `/:id`.
- **Search safety:** user search text is regex-escaped before querying MongoDB.
- **Server does the maths:** the AI never produces totals, scores or savings figures.
- **Graceful degradation:** no API key or an AI failure still gives a working analysis.
- **Rate limiting:** per user on the analysis endpoint to protect the API bill.
- **Accessibility:** focus styles, `aria-live` for analysis results, keyboard-operable tour, `prefers-reduced-motion` respected.

## Known limitations

- Free-tier hosting: the API sleeps after inactivity and the first request is slow
- The JWT is stored in `localStorage`, which is exposed if the site ever has an XSS bug (httpOnly cookies would be safer)
- No password reset, email verification or refresh tokens
- No email or push renewal reminders; renewals are shown only in the dashboard
- Dates use the server's timezone
- Single currency (₹)
- No pagination on the subscription list
- The analysis rate limiter is in memory, so it is per server instance and resets on restart
- Analyses are not cached or saved
- The tour does not fully trap keyboard focus
- No automated frontend or end-to-end tests
- AI advice can be inaccurate and should be double-checked before cancelling anything
- Atlas network access is open to all IPs (protected by credentials only)

## Future improvements

- Email reminders before renewals
- Multi-currency support and exchange rates
- Cache analyses by data hash and save analysis history
- httpOnly cookie sessions and refresh tokens
- CSV import and export
- Frontend component tests and Playwright end-to-end tests
- Charts with historical spend over time

## Troubleshooting

| Problem | Fix |
|---|---|
| CORS error in the browser | `CLIENT_URL` on the API must exactly match the frontend origin (no trailing slash) |
| "Network Error" on every request | Check `VITE_API_URL` includes `/api`; redeploy the frontend after changing it |
| First load takes about a minute | Free Render instance waking up |
| 404 when refreshing a page | `client/vercel.json` missing or not in `client/` |
| Analyser says "Rule-based" | No `GROQ_API_KEY` set, or the AI call failed (see server logs) |
| Logged out unexpectedly | `JWT_SECRET` changed; log in again |

## Author

**Aditya Gorakh Kadage**, built as the technical assessment for the Software Developer Intern position at Frigga Cloud.

