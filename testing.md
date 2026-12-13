# EcoCapacity acceptance log

**Latest verification · 13 December.** The regression rerun passed 19 unit and frontend cases, 11 MongoDB integration cases, lint and the production build. The persistence case now closes the isolated HTTP listener and MongoDB connection, opens both again, checks the reservation history and replays the original booking. The reference was unchanged, seats were counted once and cancellation restored capacity. This remained in the same Node process. The development services stayed online.

Open [the six-width browser check](http://127.0.0.1:5173/tests/viewport.html) with Vite running. It reads public data without making reservations. At 1024 px expect three filter columns and two card columns. The former inline module returned an import-analysis error when a client requested its HTML-escaped proxy URL literally. The checker now uses a plain inline script. Vite served it with HTTP 200, the script parsed, and the page no longer requested an HTML module proxy. Windows blocked the isolated Chrome launch, so the six measurements, native picker and independent desktop and phone checks still require browser evidence.

## 13 December 2026 · Current checkpoint

On main, npm.cmd test passed 7 unit and 12 frontend tests. npm.cmd run test:integration passed 11 isolated MongoDB cases. All 30 passed with no failed or skipped cases. npm.cmd run lint, npm.cmd run build (22 modules) and git diff --check passed. The diff check covers tracked changes. npm.cmd run storage reported 11.28 GiB available.

An initial React smoke check timed out waiting for Search while session data loaded. A separate frontend destinations request took 42 seconds. A timed rerun with a longer wait for the HTTP smoke check received the destinations in 1.5 seconds. No project test timeouts were changed. The native loader commands below are fallbacks.

**Live evidence.** Both local ports returned 15 destinations and 11 eligible places for two visitors on the first available IST day, 14 December. React in jsdom used the running API. Beach returned eight cards, North Goa five and South Goa three. A party of 150 returned eight beaches, 201 returned none. Reset restored one visitor and the earliest day. Change date focused the input. A date 30 days later showed no results. Native picker display and layout still need a browser.

**Database.** 120 unique destination/start pairs, 105 future open slots, 30 synthetic readings and two cancelled entries. Active quantities matched each reserved count. No over-capacity slots, repeated ledger keys or ledgers above 2,000 entries. Existing unique indexes were present. No refresh was needed.

**Independent evidence.** K. M. Varsha reported website startup and tourist reservation creation and cancellation, including cancelled Colva and Agonda entries with references. These checks do not cover the remaining roles.

**Remaining evidence.** In a browser run /tests/viewport.html through Vite. Record its six results and separately check native picking, date and count handoff, keyboard navigation and footer. Confirm full desktop and phone role workflows, restart persistence and restored capacity. Tasks b52b4ced and 54b4e083 remain open until the required checks pass.

## Historical runs · 12 December 2026

Run from the repository root. The plain npm.cmd test and npm.cmd run test:integration commands encountered EPERM while writing node_modules/.vite-temp. These equivalent native-loader runs actually passed on Windows.

```powershell
$env:NATIVE_UI = '1'
npm.cmd test -- --configLoader native --no-cache --experimental.viteModuleRunner=false
npm.cmd run test:integration -- --configLoader native --no-cache --experimental.viteModuleRunner=false
Remove-Item Env:NATIVE_UI
npm.cmd run lint
npm.cmd run storage
```

| Suite | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Database guard, scoring, ranking, BSON ledger | 4 | 0 | 0 |
| React Testing Library with jsdom and mocked HTTP | 10 | 0 | 0 |
| HTTP against ephemeral Express and isolated standalone MongoDB collections | 9 | 0 | 0 |

The native UI test path uses the installed Rolldown JSX transform. Lint exited cleanly. Storage reported 13.65 GiB. The ledger validates asynchronously and the earlier Mongoose warning was absent. A detail test originally assumed a single critical badge. The corrected assertion checks both the summary and detail breakdown.

Integration coverage includes the 88-point scenario, eligible alternative, over-capacity 409, re-reading history, cancellation and restoration, conflict races, 12 matching retries, eight cancellation calls, 24 mixed party requests against a capacity change, ownership and a full ledger of 2,000. Report tests include competing verification, rejection, resolution note and confirmation. Two development seed executions completed. A subsequent proxy read returned 15 destinations.

### Additional diagnostic attempts

After the 23 passing checks, an experimental combined browser simulation and local HTTP test stalled. An HTTP-only restart diagnostic also stalled. Their test workers did not exit normally. The experimental harness was withdrawn and the earlier UI setup restored. These attempts do not establish a browser pass or persistence after restart. Check for lingering workers and isolated test collections before another run. Do not clear a database or an unidentified collection. The counts above refer to the last completed suite, with no subsequent rerun claimed.

### Recovery and verification · 13 December 2026

**Current result** — 6 unit tests, 10 React UI tests and 9 real MongoDB integration tests passed with no skipped cases. The earlier table is the 12 December baseline.

The Express dependency trace stopped at router 2.3.0 loading ./symbols from lib/layer.js. A separate read of the installed path also stalled. No specific Windows driver or file corruption was established. Replacing only those module resolutions with the verified implementation allowed Express to load. The router archive in npm's cache matched the SHA-512 integrity value in package-lock.json. The compatibility loader is limited to the two import sites on Windows with router 2.3.0 and unregisters after loading Express.

MongoDB inspection found no pending EcoCapacity operation or conflicting schema index. Automatic collection and index creation were enabled. The database contained the unique user email, two unique slugs, unique sparse seed ID, unique configuration version, unique destination/start and reservation owner/start indexes. All eight model.init() calls remain awaited. The final integration run reported connection in 252 ms and all models ready within 796 ms.

Use the native-loader commands above. The 5-second default timed out on five scenarios on a busy machine. A 30-second per-case limit passed all nine with assertions unchanged and is now the integration script default. The isolated test database retains uniquely prefixed records and collections. No cleanup or database reset is part of the test command. An additional isolated HTTP check created a two-seat plan, closed and reopened the HTTP listener and database connection, re-read history, verified the retry returned the same reference, then cancelled and verified reservedCount was zero. MongoDB itself was never restarted.

npm.cmd run dev bound 127.0.0.1 ports 3000 and 5173. GET /api/health returned 200 and ready true through both. GET /api/destinations returned 200 with 15 destinations on both. The frontend served the page and both assets with HTTP 200 and correct MIME types. With cache writes unavailable it used a Vite in-memory build. Restart after source edits in that mode. ESLint exited 0. Available storage was 14.09 GiB.

Varsha independently reported a successful standard build, lint and 14 earlier unit/UI cases. My rebuild with npm.cmd run build -- --emptyOutDir false transformed 21 modules but Windows denied writing dist/assets/index-DFcqmaqt.js. The existing dist HTML, CSS and JS were compared byte-for-byte with the freshly served in-memory output and all three matched. No new disk build is claimed for the agent.

### Pending acceptance

1. The current standard commands passed. Repeat after any further code change and review the staged diff.
2. The README includes 13 reviewed desktop screenshots. These document selected screens. The automated browser launch was blocked on Windows, so record the six viewport results separately.
3. Follow user-guide.md at desktop and phone widths. Reload the reservation page, restart the server with the same secret and verify persistence before cancelling. Check the issue timeline in separate accounts. Capture real screenshots and record the reviewer and date. The HTTP checks and jsdom tests alone do not establish a passed browser walkthrough.
4. P1 and P2 are deferred outside this submission. The older run logs above are historical.
