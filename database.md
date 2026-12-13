# Database and consistency

For the submission check, compare reservedCount with the sum of active party sizes, including zero when only cancelled entries remain. Check capacity, unique keys within each ledger and unique destination/start pairs. Keep cancelled entries for replay and history.

A sparse unique seedId protects demonstration samples. The destination and start pair is unique for each slot. Refresh inserts missing inventory and appends expired synthetic samples only for recognized demo histories. Its schedule and history checks run separately from insertion, so finish manual edits before running the command.

Local development uses mongodb://127.0.0.1:27017/ecocapacity. Tests use mongodb://127.0.0.1:27017/ecocapacity_test with a unique collection prefix. The URI guard rejects unexpected hosts and names. Tests await index creation and retain their uniquely prefixed test collections and records for inspection. Repeated runs consume storage. No database reset is required.

```mermaid
erDiagram
 Region ||--o{ Destination : contains
 Destination ||--o{ VisitSlot : schedules
 VisitSlot ||--o{ ReservationEntry : embeds
 User ||--o{ ReservationEntry : owns
 Destination ||--o{ EnvironmentalObservation : receives
 EnvironmentalObservation ||--o| PressureSnapshot : informs
 SystemConfiguration ||--o{ PressureSnapshot : versions
 User ||--o{ CommunityReport : submits
 Destination ||--o{ CommunityReport : concerns
```

ReservationEntry exists only inside VisitSlot. The eight models are in server/models. User holds unique normalized email, hash, role and token version. Region and Destination use unique slugs. Destination also holds approximate coordinates, limits and status. Observations store the source, time, counts and optional measured demand. Configuration versions contain per-visitor assumptions and confidence settings. Snapshots retain the observation ID, source, timestamp, version and scores. Reports store the reporter, destination, category, details, reported severity and status timestamps.

## Last-seat guarantee

```mermaid
flowchart TD
 Request --> Check{One guarded slot update}
 Check -->|Matched| Save[Push entry and increment count together]
 Check -->|Miss| Read[Read key in same slot]
 Read -->|Same owner and fingerprint| Replay[Return stored state]
 Read -->|Otherwise| Conflict[Conflict or missing slot]
```

A unique destination and UTC start pair identifies inventory. The booking filter requires an open future slot, unused slot-scoped key, fewer than 2,000 entries and sufficient room. The SHA-256 fingerprint covers the slot, authenticated owner and normalized integer party size. A replay may return a cancelled plan. Retaining cancelled entries prevents key reuse. At 2,000 the ledger is full even after cancellations.

Cancellation reads the immutable quantity and rechecks owner, ID, active status and quantity in the same array element. A positional update marks cancellation and decrements the count together. Competing requests cannot restore seats twice. Capacity edits check reservedCount in the slot write. Destination monitoring capacity and each slot quota are separate controls. Dates for visit filters use IST.

A popular slot can become a write bottleneck. Archival changes several documents and does not have transaction-wide isolation. Reconcile partially closed schedules before reopening. Ledger tests check BSON size and entry limits. Monitor document size and contention before scaling.
