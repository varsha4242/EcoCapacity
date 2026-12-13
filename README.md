<img src="client/logo.svg" width="64" alt="EcoCapacity logo">

# EcoCapacity

**Intelligent Tourism Overcrowding Prevention and Sustainable Destination Management Platform**

*Explore More. Crowd Less. Travel Responsibly.*

EcoCapacity helps visitors compare conditions at 15 demonstration destinations in Goa, plan a visit within available capacity and understand why another destination might be more suitable. Residents can report local problems and follow the response through to resolution.

**K. M. Varsha** · Frigga Cloud Software Developer Internship technical assessment · MERN prototype

[Run locally](#run-locally-on-windows) · [Screenshots](#application-screenshots) · [Test results](#verification) · [Code0 experience](#development-with-code0)

![EcoCapacity homepage with destination search and coastal illustration](screenshots/01%20Home%20page.png)

## Problem and objectives

A beach can have room for more visitors while its parking, water supply or waste collection is under pressure. A tourist looking at a crowd count alone misses those constraints. Residents who report problems also need a way to see what happened next.

EcoCapacity has three objectives.

- Show how crowding and resource demand contribute to a destination’s pressure score, alongside the quality and age of the evidence.
- Help a group find a single visit slot with enough seats, then protect that inventory when several people book at once.
- Give residents and administrators a shared process for reporting, reviewing and confirming a resolution.

## What users can do

Anyone can use **Explore Goa**, **Crowd Monitor** and **Alternatives**. Filter by district and category, compare destinations, inspect the score breakdown and search for a specific date and party size.

| Role | Workflow |
| --- | --- |
| Tourist | Register or sign in, select a destination and time, confirm a voluntary plan, review its reference and cancel from personal history. |
| Administrator | Sign in with a provisioned account, manage destinations and slot limits, enter observations, monitor reservations and review reports. |
| Community member | Register, report a problem at a destination, follow its status, read the administrator’s resolution note and confirm the outcome. |

An administrator can reject a submitted report or verify it and later mark it resolved. Only the original reporter can confirm a resolution. See the [walkthrough](user-guide.md).

## Application screenshots

These are local demonstration captures. Their dates and readings reflect the session in which they were taken.

| Explore Goa | Destination results |
| --- | --- |
| ![Explore Goa filters for category, district, pressure and visit date](screenshots/02.1%20Explore%20Page.png) | ![Destination cards with crowd levels, confidence and planning links](screenshots/02.2%20Explore%20Page.png) |

| Destination overview | Environmental pressure and planning |
| --- | --- |
| ![Baga overview showing 20 estimated visitors and a capacity of 200](screenshots/04.1%20Destination%20details.png) | ![Pressure breakdown, confidence and the visit planning form for Baga](screenshots/04.2%20Destination%20Details.png) |

| Alternative search | Ranked matches |
| --- | --- |
| ![Suitable alternatives filtered by IST date and party size](screenshots/04.3%20Destination%20Details.png) | ![Ranked alternatives with seats, match explanations and visit links](screenshots/04.4%20Destination%20Details.png) |

<details>
<summary>Crowd Monitor, visitor guidance, community and registration screens</summary>

| Comparison controls | Pressure chart |
| --- | --- |
| ![Crowd Monitor filtering and comparison controls](screenshots/03.1%20Crowd%20Monitor.png) | ![Environmental pressure comparison across Goa destinations](screenshots/03.2%20Crowd%20Monitor.png) |
| **Sustainable tourism** | **Community introduction** |
| ![Sustainable tourism guidance](screenshots/05%20Sustainable%20Tourism.png) | ![Community reporting introduction](screenshots/06%20Community.png) |
| **About and privacy** | **Registration** |
| ![About EcoCapacity and its privacy limitations](screenshots/07%20About.png) | ![Registration form with account type selection](screenshots/Register%20Page.png) |

</details>

## How decisions are made

### Environmental Pressure Index

For each resource, divide demand by its configured limit and multiply by 100. Raw utilization can exceed 100%. Each input is capped at 100 only when computing the weighted score.

| Input | Crowd | Water | Waste | Traffic | Parking |
| --- | ---: | ---: | ---: | ---: | ---: |
| Weight | 40% | 20% | 20% | 10% | 10% |

The Baga screenshot shows 20 estimated visitors against a capacity of 200. That is 10% utilization, contributing 4 points to the pressure score. When direct water or waste amounts are missing, the seed configuration estimates 5 litres and 0.3 kg per visitor.

Scores below 40 are **low**. Scores from 40 to below 60 are **moderate**, from 60 to below 80 are **high**, and 80 or more are **critical**. Incomplete inputs can leave pressure unavailable.

### Data Confidence Index

Confidence combines **40% completeness, 30% freshness and 30% source quality**. Each usable pressure input contributes 20 percentage points to completeness. In the seeded configuration, freshness decreases linearly to zero over 24 hours. Administrator and synthetic sources receive quality values of 100 and 60 respectively.

A low pressure score can still be based on old evidence. A recommendation requires positive freshness and at least 50 confidence points under the seed settings.

### Sustainable recommendations

1. Apply the requested district and required category. Exclude the current destination when looking for alternatives to it.
2. Require an open destination, valid readings, crowd utilization below 100% and pressure below 80. Apply the freshness and confidence checks separately.
3. Check future starts on the selected India Standard Time day. The whole group must fit in one open slot with ledger space. Two separate slots with three seats each cannot accommodate one party of four.
4. Rank eligible places by remaining seat fraction (30 points), lower pressure (30), category similarity (20), straight-line proximity (10) and preferred category (10). Optional matches earn points only when applicable. A preference changes order while a required category limits eligibility.

The API returns up to ten matches. Detailed results include the eligible total, matching slot, score contributions and exclusion counts. A place can fail several checks. The visit date selects inventory, while the latest observation describes current conditions. See [algorithms](algorithms.md) and the [API reference](api.md).

### Reservation management and overbooking protection

The Baga planning form can show **200 seats available** alongside **20 estimated visitors**. Observations describe estimated physical attendance. Reservations track planned visits in a particular time slot.

On standalone MongoDB, the slot and its reservation ledger share one document. A single guarded update checks slot status, start time, capacity, idempotency key and ledger space before appending the entry and incrementing the reserved count. A matching retry returns the original result. Cancellation checks the owner and active entry before restoring its quantity once. Cancelled entries remain in the **2,000-entry limit** so their keys cannot be reused.

## MERN architecture

| Layer | Implementation |
| --- | --- |
| Frontend | React 19, Vite, CSS and original SVG illustrations |
| API | Node.js 24, Express 5 and Zod request validation |
| Storage | MongoDB 8 on a local standalone server, accessed through Mongoose 9 |
| Security | Salted scrypt password hashes, signed JWTs in HTTP-only cookies, role and ownership checks, origin and CSRF validation |
| Tests | Vitest, React Testing Library, jsdom and a separate MongoDB test database |

```mermaid
flowchart LR
    V[Visitor or resident] --> UI[React application]
    A[Administrator] --> UI
    UI -->|HTTP /api| API[Express on Node.js]
    API --> Auth[Session and access checks]
    API --> Search[Public search and scoring]
    Auth --> Write[Inventory, bookings and reports]
    Search --> ODM[Mongoose]
    Write --> ODM
    ODM --> DB[(Standalone MongoDB)]
```

### Database architecture

| Models | Responsibility |
| --- | --- |
| `User`, `Region`, `Destination` | Accounts and roles, districts, coordinates, operating status and environmental limits |
| `EnvironmentalObservation`, `PressureSnapshot`, `SystemConfiguration` | Timestamped readings, recorded scores and versioned scoring assumptions |
| `VisitSlot` | Start and end, quota, reserved count and embedded reservation history |
| `CommunityReport` | Reporter, destination, issue details, status timestamps and resolution |

A unique index on destination and start prevents duplicate slots. Other unique indexes protect normalized email, slugs and synthetic seed identifiers. See [architecture](architecture.md) and [database design](database.md).

### Project structure

```text
client/         React screens, shared components, API helpers, CSS and SVG
server/         Express routes, scoring, access control and database startup
server/models/  Eight Mongoose models and shared schema helpers
scripts/        Development launcher, seeding, demo refresh and storage check
tests/          Unit, UI, MongoDB integration and browser verification
screenshots/    Reviewed application captures
package.json    Root scripts and dependencies
```

## Run locally on Windows

Use Node.js 24 with npm, Git and a running local MongoDB Community Server 8 instance. Run all commands from the project root in PowerShell. The frontend and backend share one dependency installation.

### 1. Install dependencies for a fresh checkout

```powershell
npm.cmd ci
```

Skip this step if the existing checkout already has its dependencies.

### 2. Configure MongoDB and the environment

Start the local MongoDB server on the default port 27017. No replica set is required. Check connectivity with `mongosh` if installed.

```powershell
mongosh "mongodb://127.0.0.1:27017/ecocapacity" --eval "db.runCommand({ ping: 1 })"
if (-not (Test-Path -LiteralPath .env)) { Copy-Item -LiteralPath .env.example -Destination .env }
```

Edit the local `.env` privately. Replace the placeholders before starting the server.

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/ecocapacity
APP_ORIGIN=http://127.0.0.1:5173
JWT_SECRET=<unique-random-secret-at-least-32-bytes>
ADMIN_EMAIL=<local-admin-email>
ADMIN_PASSWORD=<unique-password-at-least-16-characters>
```

Generate the JWT secret with a secure random generator. Keep it stable across restarts. Keep `.env` private and commit only [.env.example](.env.example). The application checks the exact database target. Tests use `ecocapacity_test` with a unique collection prefix.

### 3. Seed data and launch

```powershell
npm.cmd run seed
npm.cmd run demo:refresh
npm.cmd run dev
```

The seed creates two regions, 15 Goa destinations, configuration, initial slots and explicitly labelled synthetic observations. Both administrator fields are optional together. Set them for initial provisioning, then clear both if desired. Rerunning the seed does not promote a tourist or replace an existing password. Tourists and community members can register through the application.

Open [EcoCapacity](http://127.0.0.1:5173/) and check [API health](http://127.0.0.1:3000/api/health). Use the configured host so origin checks succeed. Stop the development launcher with Ctrl+C.

### Refresh a demonstration

Run `npm.cmd run demo:refresh` before a demonstration when the inventory has rolled forward or seed readings have expired. Reload the browser. The command fills missing 09:00–11:00 IST inventory for the next seven days and appends labelled synthetic samples only for eligible expired seed histories. It preserves existing slots, reservations and observations. It skips mixed or manually managed histories. Avoid concurrent manual schedule edits while refreshing.

## Verification

The 13 December 2026 run used the existing checkout and a separate local test database.

| Command | Result |
| --- | --- |
| `npm.cmd test` | 7 unit and 12 frontend tests passed |
| `npm.cmd run test:integration` | 11 MongoDB integration tests passed |
| `npm.cmd run lint` | Passed |
| `npm.cmd run build` | Passed, 22 modules transformed |

**30 tests passed, 0 failed, 0 skipped.** Coverage includes authorization, report ownership, IST date boundaries, recommendation filters, simultaneous bookings, retries, cancellation, ledger limits and preservation of genuine readings.

The [acceptance log](testing.md) distinguishes automated results from developer checks. The [browser checker](http://127.0.0.1:5173/tests/viewport.html) requires the Vite development server. Full desktop and mobile role acceptance remains open.

## Development with Code0

K. M. Varsha used CodeZero (Code0) in VS Code with Codex. The four activities below summarize the submission work. The [original development log](CODE0_EXPERIENCE.md) preserves the dated records.

| Activity and objective | Assistance from Code0 | Independent verification by Varsha | Outcome |
| --- | --- | --- | --- |
| **1. MERN architecture and components** — organize three workflows in one application | Helped connect React screens and shared components to Express routes and Mongoose models in a single package. | Started the site, created tourist plans and checked cancelled Colva and Agonda entries in the dashboard. | The public guide and three role-specific interfaces share a common API. |
| **2. MongoDB integration and backend debugging** — diagnose the missing API listener | Traced startup stages, checked model initialization and isolated a Windows router import issue. | Reported a successful MongoDB ping, direct Mongoose connectivity, database seeding and website startup. | Startup reports database and model readiness. The launcher supports a read-only Vite cache fallback. |
| **3. Environmental scoring and recommendations** — explain suitability and missing results | Helped distinguish expired inventory from stale readings, implement exclusion reasons and align the date and group filters. | Desktop captures show Baga, its pressure breakdown and alternatives. Varsha has not separately confirmed the calculations or full filter walkthrough. | Eligible cards show a matching slot, confidence and score contributions. The agent checked search results against the running API. |
| **4. Testing, debugging and refinement** — verify reliable bookings and cancellation | Helped build isolated concurrency tests, check replay after reconnecting and repair the browser verification page. | Reported earlier PowerShell tests and a build, then personally created and cancelled tourist reservations. | The final agent-run suite passed 30 tests. The browser walkthrough remains separate. |

## Known limitations

- The data and scoring weights are illustrative. They have no official ecological validation or government endorsement.
- A voluntary plan does not grant entry. The application does not measure physical attendance in real time.
- Updates to several documents can require reconciliation after interruption. A slot with a full ledger cannot accept new bookings even after cancellations.
- Browser screenshots capture selected views. They cannot establish that every role and screen size has passed acceptance.

See [limitations](limitations.md), the [interview and demonstration guide](INTERVIEW_GUIDE.md) and the [submission checklist](SUBMISSION.md).

## Future enhancements

Interactive maps, verified business accounts and group reservations, notifications, advisories, favourites, feedback, analytics, exports, issue intelligence and audit logs are deferred. Forecasting, QR references, PDF reports, translations and offline support are also outside this release.

## Developer

**K. M. Varsha** · Frigga Cloud Software Developer Internship assessment
[EcoCapacity repository](https://github.com/varsha4242/EcoCapacity)
