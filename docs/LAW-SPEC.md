# LAW-SPEC: US FLSA Federal & California Overtime Pay Rules (`us-ot-audit`)

## 1. Metadata & Effective Window
- **App Slug**: `us-ot-audit`
- **Jurisdiction**: United States (US — Federal DOL FLSA & California DIR)
- **Statute / Scheme**: Fair Labor Standards Act (29 U.S.C. § 207 1.5× Over 40 Hrs/Week; 29 CFR § 541.600 $684/Week / $35,568/Year EAP Exempt Salary Floor; $7.25/hr Federal Min Wage) & California Labor Code §§ 510, 515, 1182.12 (1.5× Daily >8–12 Hrs, 2.0× Daily >12 Hrs, 1.5× Weekly >40 Hrs, 7th Consecutive Day Rule, 2026 $16.90/hr Min Wage & $1,352/Week / $70,304/Year CA EAP Exempt Floor)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: USD ($); exact integer cents (1 USD = 100 cents), rounded HALF_UP to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | U.S. Department of Labor (DOL — Wage and Hour Division) | Fact Sheet #17A & FLSA Overtime Pay (1.5× Over 40 Hours/Week & $684/Week / $35,568/Year Exempt Salary Threshold) | https://www.dol.gov/agencies/whd/overtime |
| S2 | California Department of Industrial Relations (DIR) | Overtime — Daily 1.5× (>8 to 12 Hours), Daily 2.0× (>12 Hours), 7th Consecutive Day Rules, & 2026 Minimum Wage / Exempt Salary Floor | https://www.dir.ca.gov/dlse/faq_overtime.htm |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `jurisdiction` | enum | `FEDERAL` \| `CA` | `FEDERAL` | `FEDERAL` applies FLSA weekly >40h 1.5× and $684/wk EAP floor; `CA` applies California daily >8h 1.5×, >12h 2.0×, 7th-day rule, and $1,352/wk CA EAP floor. |
| `hourlyRateUsd` | money (USD) | `0.01` to `10,000.00` | `20.00` | Regular hourly rate of pay in USD (`> 0`, ungrouped, ≤ 2 decimals). Flagged if below $7.25/hr (Federal) or $16.90/hr (CA 2026). |
| `weeklyHours` | decimal (hrs) | `0.00` to `168.00` | `45.00` | Total hours worked in the workweek (`FEDERAL` overtime base and CA 7th-day >30h threshold). |
| `singleDayHours` | decimal (hrs) | `0.00` to `24.00` | `10.00` | Hours worked in a single workday (`CA` daily overtime and 7th-day base). |
| `seventhDayWorked` | enum | `no` \| `yes` | `no` | Whether `singleDayHours` is a 7th consecutive workday in the workweek (`CA` Lab. Code § 510; exempt if `weeklyHours <= 30` and `singleDayHours <= 6`). |
| `weeklySalaryUsd` | money (USD) | `0.00` to `1,000,000.00` | `684.00` | Weekly salary tested against `$684.00/wk` (`$35,568/yr`) federal EAP exempt floor (S1) and `$1,352.00/wk` (`$70,304/yr`) 2026 CA exempt floor (S2). |
| `paystubPaidUsd` | money (USD) | `0.00` to `1,000,000.00` | `0.00` | Optional paystub gross wages paid for the audited period (`0.00` = estimate only; `> 0` computes exact underpayment or overpayment vs. audited pay due). |

### 3.2 Core Statutory Constants (2026, S1, S2)
1. **Federal FLSA (S1)**:
   - `fedRegularHours = min(weeklyHours, 40)`, `fedOt15Hours = max(0, weeklyHours - 40)`.
   - `fedWeeklyPayUsd = round2(fedRegularHours * hourlyRateUsd) + round2(fedOt15Hours * hourlyRateUsd * 1.5)`.
   - Federal EAP exempt salary floor = **`$684.00/week`** (**`$35,568/year`**) under 29 CFR § 541.600. Salary `< $684.00/wk` is **non-exempt (OT eligible)** regardless of job title.
   - Federal minimum wage floor = **`$7.25/hr`**.
2. **California Labor Code §§ 510, 515, 1182.12 (S2)**:
   - Standard day: `caRegularHours = min(singleDayHours, 8)`, `caOt15Hours = max(0, min(singleDayHours, 12) - 8)`, `caOt20Hours = max(0, singleDayHours - 12)`.
   - 7th consecutive workday (when `jurisdiction == CA`, `seventhDayWorked == yes`, and `weeklyHours > 30 || singleDayHours > 6`): `caRegularHours = 0`, `caOt15Hours = min(singleDayHours, 8)`, `caOt20Hours = max(0, singleDayHours - 8)`.
   - `caDailyPayUsd = round2(caRegularHours * hourlyRateUsd) + round2(caOt15Hours * hourlyRateUsd * 1.5) + round2(caOt20Hours * hourlyRateUsd * 2.0)`.
   - 2026 CA minimum wage = **`$16.90/hr`**; 2026 CA EAP exempt salary floor (`2 × min wage × 40h`) = **`$1,352.00/week`** (**`$70,304/year`**).

### 3.3 Exact Calculation Algorithm
```text
fedRegularPayUsd = round2(min(weeklyHours, 40) * hourlyRateUsd)
fedOt15PayUsd = round2(max(0, weeklyHours - 40) * hourlyRateUsd * 1.5)
fedWeeklyPayUsd = fedRegularPayUsd + fedOt15PayUsd

fedExemptSalaryMet = (weeklySalaryUsd >= 684.00)
caExemptSalaryMet = (weeklySalaryUsd >= 1352.00)
fedExemptShortfallWeeklyUsd = max(0, 684.00 - weeklySalaryUsd)

isCa7thActive = (jurisdiction == 'CA' && seventhDayWorked == 'yes' && (weeklyHours > 30 || singleDayHours > 6))
if isCa7thActive:
  caRegularHours = 0; caOt15Hours = min(singleDayHours, 8); caOt20Hours = max(0, singleDayHours - 8)
else:
  caRegularHours = min(singleDayHours, 8); caOt15Hours = max(0, min(singleDayHours, 12) - 8); caOt20Hours = max(0, singleDayHours - 12)

caRegularPayUsd = round2(caRegularHours * hourlyRateUsd)
caOt15PayUsd = round2(caOt15Hours * hourlyRateUsd * 1.5)
caOt20PayUsd = round2(caOt20Hours * hourlyRateUsd * 2.0)
caDailyPayUsd = caRegularPayUsd + caOt15PayUsd + caOt20PayUsd

auditedPayDueUsd = (jurisdiction == 'CA') ? caDailyPayUsd : fedWeeklyPayUsd
underpaymentUsd = (paystubPaidUsd > 0) ? max(0, auditedPayDueUsd - paystubPaidUsd) : 0
overpaymentUsd = (paystubPaidUsd > 0) ? max(0, paystubPaidUsd - auditedPayDueUsd) : 0
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Federal: $20/hr, 45 hrs/wk -> 40×20 + 5×30 = $950.00)**: `jurisdiction=FEDERAL, hourlyRateUsd=20, weeklyHours=45, fedWeeklyPayUsd=950` (S1).
2. **Case 2 (Federal exempt floor: $600/wk < $684/wk -> non-exempt OT eligible)**: `weeklySalaryUsd=600, fedExemptSalaryMet=false` (S1).
3. **Case 3 (CA single day: $20/hr, 10 hrs -> 8×20 + 2×30 = $220.00)**: `jurisdiction=CA, hourlyRateUsd=20, singleDayHours=10, caDailyPayUsd=220` (S2).
4. **Case 4 (CA single day: $20/hr, 14 hrs -> 8×20 + 4×30 + 2×40 = $360.00)**: `jurisdiction=CA, hourlyRateUsd=20, singleDayHours=14, caDailyPayUsd=360` (S2).
5. **Case 5 (Federal: $20/hr, 40 hrs/wk -> $800.00, $0 overtime)**: `jurisdiction=FEDERAL, hourlyRateUsd=20, weeklyHours=40, fedWeeklyPayUsd=800` (S1).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified US FLSA ($684/wk exempt floor, 1.5x >40h) and California DIR daily overtime (1.5x >8h, 2x >12h) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `implementation-bug` | R0 runtime audit found MISMATCH (MED): audit-engine.js matches FLSA and CA overtime pay (Cases 1,3,4,5) but omits $684/wk federal EAP exempt salary floor check (Case 2). | S1, S2 |
| 2027-01-01 | antigravity-v12-upgrade | `verified-enacted-in-force` | Resolved T2-MEDIUM #38 in v004 (`calculator-kit v1.2`): added `$684/wk` (`$35,568/yr`) federal EAP exempt salary floor check (`fedExemptSalaryMet`), 2026 CA `$1,352/wk` exempt floor & 7th-day rule, and verified all 5 spot checks + 34 independent Oracles. | S1, S2 |
