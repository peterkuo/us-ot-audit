# LAW-SPEC: US FLSA Federal & California Overtime Pay Rules (`us-ot-audit`)

## 1. Metadata & Effective Window
- **App Slug**: `us-ot-audit`
- **Jurisdiction**: United States (US — Federal DOL FLSA & California DIR)
- **Statute / Scheme**: Fair Labor Standards Act (1.5× Over 40 Hrs/Week; $684/Week / $35,568/Year EAP Exempt Floor) & California Labor Code § 510 (1.5× Daily >8–12 Hrs, 2.0× Daily >12 Hrs, 1.5× Weekly >40 Hrs)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: USD ($); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `DRAFT`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | U.S. Department of Labor (DOL — Wage and Hour Division) | Fact Sheet #17A & FLSA Overtime Pay (1.5× Over 40 Hours/Week & $684/Week Exempt Salary Threshold) | https://www.dol.gov/agencies/whd/overtime |
| S2 | California Department of Industrial Relations (DIR) | Overtime — Daily 1.5× (>8 to 12 Hours), Daily 2.0× (>12 Hours), & 7th Consecutive Day Rules | https://www.dir.ca.gov/dlse/faq_overtime.htm |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `jurisdiction` | enum | `FEDERAL` \| `CA` | `FEDERAL` | `FEDERAL` uses weekly >40h 1.5× only; `CA` adds daily >8h 1.5× and >12h 2.0×. |
| `hourlyRateUsd` | number | `> 0` | `20` | Regular hourly rate of pay in USD. |
| `weeklyHours` | number | `>= 0` | `45` | Total hours worked in a workweek (`FEDERAL` mode). |
| `singleDayHours` | number | `0..24` | `10` | Hours worked in a single workday (`CA` daily overtime mode). |
| `weeklySalaryUsd` | number | `>= 0` | `684` | Weekly salary tested against `$684/week` (`$35,568/yr`) federal EAP exempt floor. |

### 3.2 Core Statutory Constants (2026, S1, S2)
1. **Federal FLSA (S1)**: `regularHours = min(weeklyHours, 40)`, `ot15Hours = max(0, weeklyHours - 40)`, `pay = regularHours * rate + ot15Hours * rate * 1.5`. Federal exempt salary floor = **`$684/week`** (`$35,568/year`).
2. **California Daily (S2)**: `regular = min(h, 8)`, `ot15 = max(0, min(h, 12) - 8)`, `ot20 = max(0, h - 12)`.

### 3.3 Exact Calculation Algorithm
```text
fedWeeklyPayUsd = round2(min(weeklyHours, 40) * hourlyRateUsd + max(0, weeklyHours - 40) * hourlyRateUsd * 1.5)
fedExemptSalaryMet = (weeklySalaryUsd >= 684)
caDailyPayUsd = round2(min(singleDayHours, 8) * hourlyRateUsd + max(0, min(singleDayHours, 12) - 8) * hourlyRateUsd * 1.5 + max(0, singleDayHours - 12) * hourlyRateUsd * 2.0)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Federal: $20/hr, 45 hrs/wk -> 40×20 + 5×30 = $950.00)**: `jurisdiction=FEDERAL, hourlyRateUsd=20, weeklyHours=45, fedWeeklyPayUsd=950` (S1).
2. **Case 2 (Federal exempt floor: $600/wk < $684/wk -> non-exempt OT eligible)**: `weeklySalaryUsd=600, fedExemptSalaryMet=false` (S1).
3. **Case 3 (CA single day: $20/hr, 10 hrs -> 8×20 + 2×30 = $220.00)**: `jurisdiction=CA, hourlyRateUsd=20, singleDayHours=10, caDailyPayUsd=220` (S2).
4. **Case 4 (CA single day: $20/hr, 14 hrs -> 8×20 + 4×30 + 2×40 = $360.00)**: `jurisdiction=CA, hourlyRateUsd=20, singleDayHours=14, caDailyPayUsd=360` (S2).
5. **Case 5 (Federal: $20/hr, 40 hrs/wk -> $800.00, $0 overtime)**: `jurisdiction=FEDERAL, hourlyRateUsd=20, weeklyHours=40, fedWeeklyPayUsd=800` (S1).

## 5. Uncertainties & Open Questions
- Runtime audit (`MISMATCH`, `MED`): `audit-engine.js` (lines 14-36, 174-335) matches Cases 1, 3, 4, 5 (`$950` Fed 45h, `$220` CA 10h, `$360` CA 14h, `$800` Fed 40h), but omits the `$684/wk` (`$35,568/yr`) federal EAP exempt salary floor check (Case 2).

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified US FLSA ($684/wk exempt floor, 1.5x >40h) and California DIR daily overtime (1.5x >8h, 2x >12h) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `implementation-bug` | R0 runtime audit found MISMATCH (MED): audit-engine.js matches FLSA and CA overtime pay (Cases 1,3,4,5) but omits $684/wk federal EAP exempt salary floor check (Case 2). | S1, S2 |
