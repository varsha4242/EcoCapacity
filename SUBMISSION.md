# Submission checklist

### 13 December 2026 · K. M. Varsha

Recommendation improvements 6b1e3319cefa7ecc436711bf have three tasks complete. Task b52b4ced remains open for six viewport checks. See testing.md for the regression evidence.

Original implementation 6b1ceeb6cefa7ecc4366a056 has seven of thirteen tasks complete. Varsha verified browser startup, booking and cancellation, including Colva and Agonda history. P0 acceptance 54b4e083 still requires independent desktop and mobile evidence.

**Final scope decision by K. M. Varsha.** Submit the existing three-role P0 prototype. Defer P1 tasks b322faec, 6a2b0193, 76d7c8c1 and b0c3193e and P2 task 2cd1f931. Leave their completion boxes unchecked. No advanced feature is a deliverable for this submission.

Review against the supplied Frigga Cloud assessment criteria. No grade or selection outcome is implied. Confirm the original assessment notice and submission deadline separately.

| Criterion | Evidence | Remaining review |
|---|---|---|
| MERN implementation · 25% | React screens, Express handlers, real MongoDB integration | Rendered browser walkthrough on desktop and phone |
| Code quality · 20% | Modular UI, strict request schemas, role checks, lint | Review changes, sensitive fields and deployment controls |
| Problem solving · 15% | Explainable scores, capacity races, owner-confirmed resolution | Rehearse the worked example |
| AI tool usage · 15% | Five documented CodeZero activities | Explain the design decisions and reproduce the remaining role checks |
| Functionality and testing · 10% | Core suite and live recommendation checks in testing.md | Complete responsive and role checks |
| GitHub and documentation · 10% | README, 13 reviewed screenshots, setup, technical guides and the development log | Inspect the staged diff and verify public access after publication |
| Independent understanding · 5% | Two-minute introduction and interview questions | Explain the score and contention guard without notes |

## Before publishing

With the local Vite server running, open [the six-width check](http://127.0.0.1:5173/tests/viewport.html). Keep the tab visible until the summary appears. This read-only page checks the actual React app and API. Save the result with the browser and date. Independently check the native picker, booking handoff and role workflows in testing.md. A served HTML page alone does not establish a pass.

- Follow testing.md. Do not treat a stale dist folder as a passing build.
- The README embeds 13 desktop captures from screenshots/. The populated login capture is ignored and excluded from staging. Use the screenshot checklist in user-guide.md for any additional evidence. Never include real credentials, account identifiers or unredacted reservation references.
- Keep README links, file names and capitalization aligned. The four Code0 topics in the README summarize the five dated activities preserved in CODE0_EXPERIENCE.md.
- Check the existing remote, branch and public visibility. Resolve any upstream changes before pushing. Do not force-push.
- Replace the pending entries in the verification log only after performing the checks. The commands below assume the current root layout. Run each group only after reviewing its output.

```powershell
Set-Location 'C:\Users\91738\Desktop\eco'
git status --short --branch --untracked-files=all
git remote -v | ForEach-Object { $_ -replace 'https://[^/]*@','https://' }
git diff
git diff --stat
git diff --cached
git check-ignore .env .env.local node_modules/ dist/ coverage/ .npm-cache/ uploads/ exports/
```

Check the following candidate files individually for local credentials and private data. Keep .env and personal exports out of Git. The .env.example file must contain only blank credential fields.

```powershell
git add -- .gitignore .env.example package.json package-lock.json index.html vite.config.js eslint.config.js
git add -- scripts/dev.js scripts/seed.js scripts/storage.js scripts/demo-data.js scripts/refresh-demo.js
git add -- server/app.js server/auth.js server/config.js server/db.js server/destinations.js server/index.js server/reports.js server/reservations.js server/scores.js server/http-framework.js server/router-symbols.cjs server/startup.js
git add -- server/models/CommunityReport.js server/models/Destination.js server/models/EnvironmentalObservation.js server/models/PressureSnapshot.js server/models/Region.js server/models/SystemConfiguration.js server/models/User.js server/models/VisitSlot.js server/models/fields.js server/models/index.js
git add -- client/App.jsx client/Common.jsx client/Management.jsx client/Scene.jsx client/Visits.jsx client/api.js client/logo.svg client/main.jsx client/styles.css client/responsive.css
git add -- tests/setup.js tests/integration.test.js tests/ui.test.js tests/unit/database.test.js tests/unit/ledger.test.js tests/unit/scores.test.js tests/unit/startup.test.js tests/viewport.html
git diff --cached --check
git diff --cached --stat
git diff --cached
```

After reviewing and correcting any unexpected changes, use these suggested commits. Stop if verification fails.

```powershell
git commit -m "Implement EcoCapacity core portals, environmental scoring and atomic visit plans with regression tests"
git add -- README.md CODE0_EXPERIENCE.md INTERVIEW_GUIDE.md SUBMISSION.md algorithms.md api.md architecture.md database.md limitations.md testing.md user-guide.md
git add -- 'screenshots/01 Home page.png' 'screenshots/02.1 Explore Page.png'
git add -- 'screenshots/02.2 Explore Page.png' 'screenshots/03.1 Crowd Monitor.png'
git add -- 'screenshots/03.2 Crowd Monitor.png' 'screenshots/04.1 Destination details.png'
git add -- 'screenshots/04.2 Destination Details.png' 'screenshots/04.3 Destination Details.png'
git add -- 'screenshots/04.4 Destination Details.png' 'screenshots/05 Sustainable Tourism.png'
git add -- 'screenshots/06 Community.png' 'screenshots/07 About.png'
git add -- 'screenshots/Register Page.png'
git diff --cached --check
git diff --cached --stat
git diff --cached
git commit -m "Document EcoCapacity setup, acceptance evidence and assessment walkthrough"
git status --short --branch
```

Only after developer approval and a final branch and remote check, publish with `git push origin main`. Verify the public repository in a signed-out browser and check that the README renders. No commit or push was performed by the agent.
