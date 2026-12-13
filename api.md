# HTTP reference

### GET /api/recommendations

For a live check request `/api/recommendations?detailed=true&requiredCategory=Beach&partySize=2`. To repeat for a chosen day append `&date=YYYY-MM-DD` using the IST date shown by the form. Compare items with card names and available seats. The default array and detailed object are different response formats.

A valid detailed search with no matches returns HTTP 200, an empty items array, a zero total and aggregate exclusions. A zero, fractional or negative party size returns HTTP 400. The visit date selects inventory. Freshness always uses the reading time and the current clock.

Use `?detailed=true&requiredCategory=Beach&district=North%20Goa&partySize=2` for cards. Optional `date` is YYYY-MM-DD in IST. Only future starts qualify. Party size defaults to one and must be a positive safe integer. Seats cannot be combined across slots. The optional category and preference parameters award ranking points. Only requiredCategory restricts categories.

The default response remains a ranked array capped at ten. Detailed mode returns items, total before limiting, exclusions and overlapping. A place can have multiple exclusion reasons. Each item includes metrics and one fitting slot with its ID, start, end, seats and available fraction. Reservation entries remain private. Recheck availability when booking.

Base URL in development is http://127.0.0.1:5173/api through Vite. Send JSON. Use the browser from the configured origin. All mutations require that Origin. Protected calls use the session cookie and authenticated writes also need X-CSRF-Token from the login, signup or me response. Public reads exclude booking ledgers. Use lowercase 24-character hexadecimal document IDs in place of ID, SLOT and ENTRY. Dates are IST calendar days. Send measurement and slot timestamps as UTC ISO strings.

The examples below are abbreviated request and response shapes. Identifiers and timestamps are placeholders. Ordinary reads and updates return 200. Creates normally return 201.

| Method and path | Access | Example input | Example response |
|---|---|---|---|
| GET /health | Public | none | {"ready":true} |
| POST /auth/signup | Public | {"email":"guest@example.org","password":"<12–256 characters>","role":"tourist"} | {"id":"ID","email":"guest@example.org","role":"tourist","csrf":"…"} |
| POST /auth/login | Public | {"email":"guest@example.org","password":"<password>"} | session profile and cookie |
| GET /auth/me | Signed in | none | session profile with csrf |
| POST /auth/logout | Signed in | {} | {"signedOut":true} |
| GET /regions | Public | none | [{"_id":"ID","name":"North Goa"}] |
| GET /destinations | Public | ?q=Baga&category=Beach&status=open&page=1&limit=20 | {"items":[{"name":"Baga","slots":[],"metrics":{}}],"page":1,"total":1} |
| GET /destinations/ID | Public | ?date=2030-01-01 | {"name":"Baga","slots":[],"metrics":{"pressure":88}} |
| GET /recommendations | Public | ?category=Beach&exclude=baga&preference=Beach | [{"slug":"agonda","total":74,"contributions":{}}] |
| POST /destinations | Admin | destination below | saved destination with _id |
| PATCH /destinations/ID | Admin | {"capacity":3500,"status":"open"} | updated destination |
| DELETE /destinations/ID | Admin | none | {"status":"archived"} |
| POST /destinations/ID/slots | Admin | {"start":"2030-01-01T04:00:00Z","end":"2030-01-01T06:00:00Z","capacity":50} | {"_id":"SLOT","reservedCount":0} |
| PATCH /slots/SLOT | Admin | {"capacity":40} or {"status":"closed"} | updated slot without ledger |
| POST /destinations/ID/observations | Admin | observation below | {"pressure":88,"level":"CRITICAL","crowdPercent":120} |
| POST /slots/SLOT/reservations | Tourist | {"partySize":2} plus Idempotency-Key | {"_id":"ENTRY","partySize":2,"status":"active"} |
| DELETE /slots/SLOT/reservations/ENTRY | Owner tourist | none | {"_id":"ENTRY","status":"cancelled"} |
| GET /reservations | Tourist | ?page=1 | [{"_id":"ENTRY","slotId":"SLOT","partySize":2}] |
| GET /admin/reservations | Admin | ?status=active&destinationId=ID&page=1 | [{"_id":"ENTRY","partySize":2,"reservedCount":2}] |
| POST /reports | Community | {"destinationId":"ID","category":"Excessive waste","description":"Overflowing bin","severity":"medium"} | {"_id":"ID","status":"submitted"} |
| GET /reports | Community owner or admin | ?status=submitted&page=1 | [{"_id":"ID","status":"submitted"}] |
| GET /reports/ID | Community owner or admin | none | report with timestamps |
| PATCH /reports/ID | Admin or confirming owner | {"status":"resolved","resolution":"Bin cleared"} | {"status":"resolved","resolvedAt":"…"} |
| GET /dashboard | Admin | optional ?destinationId=ID | {"destinations":1,"inventory":{"slots":1,"capacity":50,"reserved":2},"reports":{}} |

### Destination example

```json
{"name":"Baga","slug":"baga","category":"Beach","regionId":"<existing region ID>","latitude":15.556,"longitude":73.751,"capacity":3500,"waterLitres":10000,"wasteKg":1000,"parkingSpaces":100,"trafficLimit":100}
```

Use PATCH for existing places. Destination search also accepts regionId, date and sort (name, capacity or -capacity). Page size is at most 50. Recommendation options also include date, requiredCategory and paired latitude and longitude. Results are capped at ten.

### Observation example

```json
{"visitors":4200,"traffic":85,"parked":85,"waterLitres":8000,"wasteKg":750,"observedAt":"2026-12-12T06:00:00Z","method":"Demo"}
```

Use a recent nonfuture timestamp. Counts are nonnegative integers. Amounts are optional. Slot times must be future with increasing end time. Party size is a positive integer. Reuse the same 1–128 character booking key for retries. Allowed characters are letters, numbers, dot, colon, underscore and hyphen. Matching replays return 200.

Signup permits only tourist or community. Reports accept 1–2,000 description characters, a category of 1–60 characters, optional low/medium/high severity, observedAt and supportingInfo. Admin verifies or rejects a submitted report and resolves a verified report. Only its author confirms resolution. Reports and reservation history page in groups of 50.

Errors use an error field. 400 means validation failed, 401 means missing or invalid authentication, 403 means authorization or origin/CSRF failure, 404 means unavailable or hidden record, 409 means conflict, 413 means body too large, 429 indicates rate limiting, 500 is an internal error and 503 indicates unavailability. Health can return 503 with ready false.
