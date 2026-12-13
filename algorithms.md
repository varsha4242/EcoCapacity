# Interpreting the scores

Distinguish observed visitors from planned seats. The first is an input to pressure. The second determines whether a party can reserve. A cancellation restores seats without changing the observation or pressure score.

A selected day begins at midnight in India and ends just before the next midnight. Only future starts qualify. The whole party must fit into one open slot with fewer than 2,000 ledger entries. A district or required category filters results. A preference only affects points. Exclusion counts can overlap, so adding them does not give a unique number of places.

```mermaid
flowchart LR
 Observations --> Ratios[Demand divided by configured limits]
 Ratios --> Pressure[Weighted environmental pressure]
 Observations --> Confidence[Completeness, freshness, source]
 Pressure --> Eligibility
 Confidence --> Eligibility
 Inventory --> Eligibility
 Eligibility --> Ranking
```

## Environmental pressure

Each raw percentage is 100 times demand divided by its limit. Visitors use destination capacity. Water uses litres, waste uses kilograms, and traffic and parking use counts. When amounts are omitted the seed configuration assumes 5 litres and 0.3 kg per visitor. Missing or unusable denominators make a score unavailable. Raw crowd utilization can exceed 100%. Each input contributes at most 100% of its weight.

| Input | Weight | Baga example | Points |
|---|---:|---:|---:|
| Crowd | 40% | 4,200 / 3,500 = 120% | 40 |
| Water | 20% | 8,000 / 10,000 L | 16 |
| Waste | 20% | 750 / 1,000 kg | 15 |
| Traffic | 10% | 85 / 100 | 8.5 |
| Parking | 10% | 85 / 100 | 8.5 |

Total **88, CRITICAL** with 700 excess visitors. The unrounded boundaries are 40 for MODERATE, 60 for HIGH and 80 for CRITICAL. Below 40 is LOW. The example uses explicit demonstration inputs. It is not the default Baga seed value.

## Confidence and alternatives

Confidence weights completeness 40%, freshness 30% and source quality 30%. Completeness counts usable ratios. Freshness decreases linearly to zero over the configured decay period, initially 24 hours. Admin observations have quality 100 and the default synthetic quality is 60. A complete new synthetic observation therefore scores 88 for confidence. This is independent of pressure.

Only open places with a future usable slot, complete pressure below 80, crowd below 100%, positive freshness and sufficient confidence qualify. The seed minimum is 50. The engine can exclude the original slug or require a category. Ranking adds up to 30 points for the best remaining seat fraction, 30 for low pressure, 20 for category match, 10 for straight-line proximity and 10 for preference match. Distance falls from 10 points at zero km to zero at 100 km. Missing optional matches earn no points. A half-empty slot, pressure 30, both matches and 20 km give 15 + 21 + 20 + 8 + 10 = 74. Ties use slug order. No road routing is implied.

These are transparent demonstration heuristics. They have not been calibrated against ecological damage or official carrying capacities.
