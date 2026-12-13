# EcoCapacity interview guide · K. M. Varsha

## Two-minute introduction to practise

My project is EcoCapacity, a sustainable tourism planning prototype for Goa. A visitor might see a popular beach on a travel site without knowing that the local water supply, parking or waste collection is under pressure. A resident might see an overflowing bin without knowing who will respond. EcoCapacity connects both experiences.

A tourist can compare destinations, see why a site has a particular pressure score, choose a quieter alternative and make a voluntary visit plan. Community members can report a problem, track its progress and confirm a resolution. Administrators can enter observations, manage inventory and respond to reports.

The frontend uses React. Express routes on Node validate requests and read or update MongoDB through Mongoose. A design constraint was standalone MongoDB. I keep each time slot and its reservation ledger in one document. The server checks room and updates the count and the ledger together. A retry key helps when a network failure leaves the user unsure whether a booking succeeded.

The Baga example shows the difference between a measurement and a score. Utilization can be 120 percent while environmental pressure is 88 out of 100. The confidence score explains how recent and complete the inputs are. The prototype cannot count everyone entering a public beach. Its figures are demonstrations and its plans are voluntary.

CodeZero with Codex assisted with development and tests. I can explain the code, show the actual test log and distinguish automated results from the manual checks still needed.

## Five-minute recording script

Use the [walkthrough](user-guide.md) for setup. Rehearse with disposable users after browser acceptance. Avoid credentials on camera.

| Time | Action and narration |
|---|---|
| 0:00–0:30 | Show the homepage. Explain crowding, resource pressure and the community feedback gap. Identify the synthetic data label. |
| 0:30–0:55 | Open the README diagram. Trace a React request through the API, validation and MongoDB. |
| 0:55–1:30 | Search Baga, filter by district and show the crowd comparison. Point out raw utilization and the configured capacity. |
| 1:30–2:05 | Explain the five contributions using the figures on screen. Use the 4,200 / 3,500 example only when presenting the isolated test. |
| 2:05–2:35 | Open an eligible alternative. Expand its explanation and distinguish straight-line distance from driving distance. |
| 2:35–3:25 | Show a voluntary plan and its status after reload. Keep the reference private. Cancel and check restored availability. Show the automated last-seat race instead of changing shared inventory. |
| 3:25–4:15 | Submit a waste report. Switch to the admin dashboard, explain counts, verify and resolve. Return to the community account and confirm. |
| 4:15–4:40 | Show the reservation filter, bounded ledger and race tests. Explain why the counter stays consistent. |
| 4:40–5:00 | Show testing.md and the five CodeZero activities. Explain the demonstration limits and outstanding verification. |

## Questions about the latest changes

**Why can an open beach with free seats disappear?** The visit time and reading time are separate. Slots must be in the future. The latest reading must still have positive freshness. A previous search found 15 expired observations. The explicit demo refresh added synthetic samples without replacing any earlier ones.

**Why can a group of four fail when six seats are free?** Two slots with three seats each cannot hold the whole party. Booking rechecks one slot atomically.

**What was independently verified?** Varsha confirmed startup, tourist reservations, cancellation and history. The agent ran the database race tests. Browser checks for the other roles remain open.

**How should I present the Baga calculation?** Use the 4,200 / 3,500 figures as a worked example from the test suite. Use the actual current readings on screen. Do not change a seeded site just to force an example.

## Technical questions

### 1. What does EcoCapacity do?

It helps visitors compare crowding, environmental demand and available visit slots in Goa.

### 2. Who benefits?

Visitors can choose quieter places, residents can follow reports and destination teams can review conditions.

### 3. Who would operate it?

An authorized destination management team could run it. This prototype has no government operator.

### 4. What is distinctive here?

The same workflow explains environmental strain, checks data confidence and limits competing bookings.

### 5. Why use MERN?

React builds the interface, Express handles HTTP, Node runs JavaScript services and MongoDB stores documents.

### 6. What is a React component?

A reusable part of a screen, such as a destination card or pressure panel.

### 7. What is state?

A value that changes a view, such as the selected date, account or current page.

### 8. How does navigation work?

Hash changes select a React view. Sensitive API requests still require authorization.

### 9. What is a REST endpoint?

A URL and HTTP method for a resource, for example GET /api/destinations.

### 10. How does data reach React?

The shared fetch helper sends requests through the Vite proxy and renders returned JSON.

### 11. What is middleware?

A handler that runs during a request. Examples include JSON parsing and role checks.

### 12. How are inputs validated?

Zod parses strict request bodies and Mongoose validates fields when storing documents.

### 13. Why use a database index?

An index supports lookups or enforces uniqueness. One destination and start time can identify only one slot.

### 14. What are the main models?

User, Region, Destination, VisitSlot, EnvironmentalObservation, PressureSnapshot, CommunityReport and SystemConfiguration.

### 15. What is authentication?

Checking identity. Login compares a derived password value against the saved hash.

### 16. What is authorization?

Checking what an authenticated user can do. A tourist cannot edit a destination.

### 17. Why salt passwords?

A random salt makes equal passwords produce different derived values. Node scrypt derives the stored value.

### 18. What is a JWT?

A signed set of claims. The server checks the signature and expiry, then reads the current user.

### 19. Where is the token kept?

The browser sends an HTTP-only cookie. React keeps the separate CSRF value in memory.

### 20. What does logout do?

It increments the user token version and clears the cookie, revoking older sessions.

### 21. What protects writes?

Origin validation, CSRF checks on authenticated changes, role checks, strict fields and owner matching.

### 22. Can someone register as admin?

No. The seed provisions a new administrator using private local configuration.

### 23. How is crowd utilization measured?

Divide estimated visitors by configured capacity and multiply by 100.

### 24. Why show more than 100%?

The raw ratio reveals overload. A display capped at 100% would hide its extent.

### 25. How do you get 88 at Baga?

Add 40 crowd points, 16 water, 15 waste, 8.5 traffic and 8.5 parking.

### 26. What does confidence mean?

It measures completeness, freshness and source quality. A very busy site can still have high confidence.

### 27. What happens when a reading is missing?

The pressure panel reports insufficient information and the site cannot qualify as an alternative.

### 28. How do recommendations work?

First exclude unsuitable options. Then score seat fraction, pressure, category, proximity and preferences.

### 29. Is distance a route?

No. It is a straight-line estimate from approximate coordinates.

### 30. Are reservations attendance measurements?

No. They record intended visits. Observations are separate records.

### 31. Why embed reservations?

MongoDB can change the count and the entry in one document atomically on a standalone deployment.

### 32. What does atomic mean here?

The guarded counter change and ledger append succeed together or neither happens.

### 33. What if two people request the last seat?

Once one update consumes it, the other no longer matches the available-capacity condition.

### 34. What is idempotency?

Retrying an identical booking with the same key returns the recorded result without consuming more seats.

### 35. What if a key is reused with a different party size?

The fingerprint differs and the server returns HTTP 409.

### 36. Why keep cancelled records?

They preserve history and stop an old retry from creating a second plan.

### 37. How is cancellation safe?

The write checks the same active entry, owner and stored quantity before decrementing once.

### 38. Why stop at 2,000 entries?

It bounds ledger growth and document work. A full ledger remains closed to new entries after cancellations.

### 39. Can administrators lower capacity indefinitely?

Slot updates cannot lower the quota below reservedCount. The monitoring capacity on a destination is separate.

### 40. What is the main scaling limit?

Many simultaneous writes to a popular slot contend on one document. Large histories and paged reads also need monitoring.

### 41. How does a complaint progress?

A resident submits, an admin verifies or rejects, the admin resolves verified reports and the author confirms.

### 42. How do you prevent unrelated users seeing reports?

The query includes the authenticated reporter ID unless an administrator is authorized.

### 43. How was concurrency tested?

Parallel HTTP calls competed for a test slot, followed by checks that active party sizes sum to the stored count.

### 44. How do you protect development data?

The integration suite checks the exact test URI, generates isolated collection names and cleans only its own collections.

### 45. What does a jsdom test prove?

It checks rendering and DOM behavior with controlled responses. It cannot prove browser layout or the production build.

### 46. What did CodeZero help with?

It assisted with workspace recovery, API implementation, race tests, frontend integration and debugging. Personal review must be documented separately.

### 47. What failed during development?

Earlier Windows restrictions blocked temporary files. Native loading allowed testing to continue. The final standard regression and production build passed.

### 48. What remains before submission?

Complete outstanding independent browser checks, collect real screenshots and review the staged diff.

### 49. What would you improve next?

The submission is limited to the existing P0 application. Advanced and optional features are deferred.
