# Architecture

The submission has a public guide and tourist, administrator and community views. The Vite-only browser checker loads the same-origin application in a preview frame. It reads public responses and does not submit bookings. The production entry is index.html.

The Alternatives form keeps edited inputs separate from the last submitted search. Search requests detailed recommendations through the same-origin API. The server evaluates current observations and matching inventory. Plan visit carries the returned slot and group size into booking, which checks availability again. A public read never triggers the separate local demonstration refresh.

The browser loads client/main.jsx. App.jsx routes hash URLs without a server rewrite. Common.jsx holds presentation components. Visits.jsx owns plans, history and pressure displays. Management.jsx uses separate inventory and reporting forms. api.js uses same-origin fetch, passes the in-memory CSRF value on writes and signals session expiry. A reload rebuilds the session from GET /api/auth/me. The JWT stays in an HTTP-only cookie.

```mermaid
flowchart LR
 Browser[React] -->|/api via Vite| Express
 Express --> Auth[Origin, session, roles and CSRF]
 Auth --> Routes[Destination, reporting and slot handlers]
 Routes --> Scores[Pure scoring and ranking]
 Routes --> Models[Mongoose schemas]
 Models --> DB[(Standalone MongoDB)]
```

The development launcher imports the API, connects to the configured local database and waits for indexes before serving. Vite proxies API calls to loopback port 3000. Set a strong JWT_SECRET before starting. Production static hosting additionally requires NODE_ENV=production, APP_ORIGIN set to the public HTTPS origin, a fresh dist build and HTTPS termination. Deployment has not been verified.

Passwords use Node scrypt with random salts. Login verifies the derived bytes with a timing-safe comparison. HS256 sessions last one hour. The server verifies the signature and expiry and loads the current database role and tokenVersion on each protected request. Logout increments that version across sessions. State-changing requests require the configured origin. Authenticated writes additionally require the CSRF header. The server applies Helmet, rate limits, a 32 KB JSON limit, strict input schemas and a central error responder.

Public views request projections of slots that exclude the ledger. Tourist history filters by owner before and after unwinding. Residents see their own reports. Admin reservation projections omit keys, fingerprints and user details. The UI uses server-provided pressure, confidence and factor contributions. Updating an observation also writes a separate snapshot. These two writes can fail independently.
