'use strict';

/**
 * Pure US Federal FLSA & State Overtime + Tip Credit Audit Engine (2026 baselines).
 * Zero DOM dependencies — runs identically in browser, offline.html, and Node tests.
 */
const US_OT_DAYS = Object.freeze(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);

const US_OT_JURISDICTIONS = Object.freeze({
  federal: {
    id: 'federal',
    name: 'Federal FLSA (Standard)',
    shortName: 'Federal FLSA',
    minWage: 7.25,
    minCashTipped: 2.13,
    maxTipCredit: 5.12,
    weeklyOT: 40,
    dailyOT: null,
    dailyDT: null,
    seventhDay: false,
    mealPenalty: false,
    dailyOTRateCap: null,
    citation: '29 U.S.C. §§ 203(m), 207; 29 CFR §§ 531.60, 778.209'
  },
  ca: {
    id: 'ca',
    name: 'California (CA — 8h/12h/7th-Day + Meals)',
    shortName: 'California (CA)',
    minWage: 16.90,
    minCashTipped: 16.90,
    maxTipCredit: 0,
    weeklyOT: 40,
    dailyOT: 8,
    dailyDT: 12,
    seventhDay: true,
    mealPenalty: true,
    dailyOTRateCap: null,
    citation: 'CA Lab. Code §§ 351, 510, 1182.12 (2026), 226.7; Ferra v. Loews'
  },
  ny_downstate: {
    id: 'ny_downstate',
    name: 'New York — NYC, Long Island & Westchester',
    shortName: 'NY (NYC/LI/West.)',
    minWage: 17.00,
    minCashTipped: 11.35,
    maxTipCredit: 5.65,
    weeklyOT: 40,
    dailyOT: null,
    dailyDT: null,
    seventhDay: false,
    mealPenalty: false,
    dailyOTRateCap: null,
    citation: 'NY Labor Law § 652; 12 NYCRR § 146 (2026 Hospitality Food Service)'
  },
  ny_upstate: {
    id: 'ny_upstate',
    name: 'New York — Upstate (Remainder of NY)',
    shortName: 'NY (Upstate)',
    minWage: 16.00,
    minCashTipped: 10.70,
    maxTipCredit: 5.30,
    weeklyOT: 40,
    dailyOT: null,
    dailyDT: null,
    seventhDay: false,
    mealPenalty: false,
    dailyOTRateCap: null,
    citation: 'NY Labor Law § 652; 12 NYCRR § 146 (2026 Hospitality Food Service)'
  },
  co: {
    id: 'co',
    name: 'Colorado (CO — 12h Daily / 40h Weekly)',
    shortName: 'Colorado (CO)',
    minWage: 15.16,
    minCashTipped: 12.14,
    maxTipCredit: 3.02,
    weeklyOT: 40,
    dailyOT: 12,
    dailyDT: null,
    seventhDay: false,
    mealPenalty: false,
    dailyOTRateCap: null,
    citation: 'CO COMPS Order #39 (2026 baseline)'
  },
  nv: {
    id: 'nv',
    name: 'Nevada (NV — 8h Daily if < $18/hr)',
    shortName: 'Nevada (NV)',
    minWage: 12.00,
    minCashTipped: 12.00,
    maxTipCredit: 0,
    weeklyOT: 40,
    dailyOT: 8,
    dailyDT: null,
    seventhDay: false,
    mealPenalty: false,
    dailyOTRateCap: 18.00,
    citation: 'NRS 608.016, 608.018 (2026 $12.00 floor; 1.5x = $18.00)'
  },
  ak: {
    id: 'ak',
    name: 'Alaska (AK — 8h Daily / 40h Weekly)',
    shortName: 'Alaska (AK)',
    minWage: 14.00,
    minCashTipped: 14.00,
    maxTipCredit: 0,
    weeklyOT: 40,
    dailyOT: 8,
    dailyDT: null,
    seventhDay: false,
    mealPenalty: false,
    dailyOTRateCap: null,
    citation: 'AS 23.10.060, 23.10.065 (Eff. Jul 1, 2026 $14.00 floor)'
  }
});

const US_OT_SAMPLES = Object.freeze({
  ca_meal: {
    id: 'ca_meal',
    label: 'CA 10h×5 + Missed Meal',
    jurisdiction: 'ca',
    baseRate: 20,
    tipped: false,
    tips: 0,
    bonus: 0,
    paidGross: 1000,
    hours: [10, 10, 10, 10, 10, 0, 0],
    meals: [1, 0, 0, 0, 0, 0, 0]
  },
  tipped_trap: {
    id: 'tipped_trap',
    label: 'Tipped $2.13 (46h)',
    jurisdiction: 'federal',
    baseRate: 2.13,
    tipped: true,
    tips: 180,
    bonus: 0,
    paidGross: 104.37,
    hours: [8, 8, 10, 10, 10, 0, 0],
    meals: [0, 0, 0, 0, 0, 0, 0]
  },
  ca_seventh_bonus: {
    id: 'ca_seventh_bonus',
    label: 'CA 7th-Day + Bonus',
    jurisdiction: 'ca',
    baseRate: 22,
    tipped: false,
    tips: 0,
    bonus: 150,
    paidGross: 1200,
    hours: [6, 6, 6, 6, 6, 8, 10],
    meals: [0, 0, 0, 0, 0, 0, 1]
  }
});

function sanitizeNumber(value, min = 0, max = 1000000) {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function roundCents(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function formatMoney(value) {
  const v = roundCents(value);
  const abs = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return v < 0 ? '-$' + abs : '$' + abs;
}

function formatHours(value) {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0$/, '');
}

function normalizeInput(raw = {}) {
  const rule = US_OT_JURISDICTIONS[raw.jurisdiction] || US_OT_JURISDICTIONS.ca;
  const tipped = Boolean(raw.tipped);
  const defaultRate = tipped ? rule.minCashTipped : Math.max(20, rule.minWage);
  const baseRate = raw.baseRate === undefined || raw.baseRate === null || raw.baseRate === ''
    ? defaultRate
    : sanitizeNumber(raw.baseRate, 0, 10000);
  const tips = tipped ? sanitizeNumber(raw.tips, 0, 1000000) : 0;
  const bonus = sanitizeNumber(raw.bonus, 0, 1000000);
  const hasPaidGross = raw.paidGross !== '' && raw.paidGross !== null && raw.paidGross !== undefined &&
    Number.isFinite(Number(raw.paidGross)) && Number(raw.paidGross) >= 0;
  const paidGross = hasPaidGross ? sanitizeNumber(raw.paidGross, 0, 10000000) : null;

  const hours = US_OT_DAYS.map((_, idx) =>
    sanitizeNumber(Array.isArray(raw.hours) ? raw.hours[idx] : 0, 0, 24)
  );
  const meals = US_OT_DAYS.map((_, idx) =>
    rule.mealPenalty ? Math.trunc(sanitizeNumber(Array.isArray(raw.meals) ? raw.meals[idx] : 0, 0, 2)) : 0
  );

  return { jurisdiction: rule.id, baseRate, tipped, tips, bonus, paidGross, hours, meals };
}

function auditTimecard(rawInput = {}) {
  const input = normalizeInput(rawInput);
  const rule = US_OT_JURISDICTIONS[input.jurisdiction];
  const flags = [];

  const totalHours = input.hours.reduce((sum, h) => sum + h, 0);
  const activeDays = input.hours.filter(h => h > 0).length;
  const maxDayHours = Math.max(0, ...input.hours);
  const mealPenaltyCount = rule.mealPenalty ? input.meals.reduce((sum, m) => sum + m, 0) : 0;

  // Determine applicable base wage floor & tip credit compliance first
  let effectiveBaseRate = input.baseRate;
  let minCashRequired = input.tipped ? rule.minCashTipped : rule.minWage;
  let tipCreditClaimedPerHr = 0;
  let illegalTipCreditShortfall = 0;
  let minWageShortfall = 0;
  let fullHourlyRate = input.baseRate;

  if (input.tipped) {
    if (input.baseRate < minCashRequired && totalHours > 0) {
      illegalTipCreditShortfall = (minCashRequired - input.baseRate) * totalHours;
      if (rule.maxTipCredit === 0) {
        flags.push({
          severity: 'warn',
          code: 'no-tip-credit-state',
          text: `${rule.shortName} bans tip credits ($0.00 max). Direct cash wage must be at least ${formatMoney(rule.minWage)}/hr, not ${formatMoney(input.baseRate)}/hr.`
        });
      } else {
        flags.push({
          severity: 'warn',
          code: 'below-min-cash-wage',
          text: `Cash wage ${formatMoney(input.baseRate)}/hr is below ${rule.shortName} tipped minimum cash floor of ${formatMoney(minCashRequired)}/hr (max tip credit ${formatMoney(rule.maxTipCredit)}/hr).`
        });
      }
    }
    effectiveBaseRate = Math.max(input.baseRate, minCashRequired);
    tipCreditClaimedPerHr = Math.max(0, Math.min(rule.maxTipCredit, rule.minWage - effectiveBaseRate));
    fullHourlyRate = Math.max(rule.minWage, effectiveBaseRate + tipCreditClaimedPerHr);
  } else {
    if (input.baseRate < rule.minWage && totalHours > 0) {
      minWageShortfall = (rule.minWage - input.baseRate) * totalHours;
      flags.push({
        severity: 'warn',
        code: 'below-min-wage',
        text: `Hourly rate ${formatMoney(input.baseRate)}/hr is below ${rule.shortName} minimum wage (${formatMoney(rule.minWage)}/hr). Audit uses ${formatMoney(rule.minWage)}/hr floor.`
      });
    }
    effectiveBaseRate = Math.max(input.baseRate, rule.minWage);
    fullHourlyRate = effectiveBaseRate;
  }

  // Regular rate includes non-discretionary bonuses across total hours worked (29 CFR 778.209)
  const regularRate = totalHours > 0
    ? (totalHours * fullHourlyRate + input.bonus) / totalHours
    : fullHourlyRate;

  // Daily, 7th-day, and weekly overtime breakdown (non-pyramiding)
  let straightHours = 0;
  let dailyOT15 = 0;
  let dailyOT20 = 0;
  let weeklyOT15 = 0;
  let seventh15 = 0;
  let seventh20 = 0;

  const dailyOtEnabled = rule.dailyOT !== null &&
    (rule.dailyOTRateCap === null || fullHourlyRate < rule.dailyOTRateCap);

  if (rule.dailyOTRateCap !== null && totalHours > 0) {
    if (fullHourlyRate < rule.dailyOTRateCap) {
      flags.push({
        severity: 'info',
        code: 'nv-daily-ot-active',
        text: `NV daily OT (>8h) applies because hourly rate is under ${formatMoney(rule.dailyOTRateCap)}/hr (1.5× min wage).`
      });
    } else {
      flags.push({
        severity: 'info',
        code: 'nv-daily-ot-exempt',
        text: `NV daily OT (>8h) is exempt at ${formatMoney(fullHourlyRate)}/hr (≥ ${formatMoney(rule.dailyOTRateCap)}/hr); weekly >40h OT still applies.`
      });
    }
  }

  if (rule.id === 'co') {
    // Colorado COMPS Order: greater of weekly >40h or daily >12h
    let sumDaily12 = 0;
    for (const h of input.hours) {
      if (h > 12) sumDaily12 += h - 12;
    }
    const weeklyExcess = Math.max(0, totalHours - rule.weeklyOT);
    if (sumDaily12 > weeklyExcess) {
      dailyOT15 = sumDaily12;
      straightHours = totalHours - dailyOT15;
      flags.push({
        severity: 'info',
        code: 'co-daily-12-greater',
        text: `Colorado >12h daily OT (${formatHours(dailyOT15)}h) exceeds weekly >40h OT (${formatHours(weeklyExcess)}h); higher payout applies.`
      });
    } else {
      weeklyOT15 = weeklyExcess;
      straightHours = totalHours - weeklyOT15;
    }
  } else {
    // Standard daily + 7th-day + non-pyramiding weekly straight-time cap (Federal, CA, NY, NV, AK)
    const seventhQualifies = rule.seventhDay && activeDays === 7 && (totalHours > 30 || maxDayHours > 6);
    if (rule.seventhDay && activeDays === 7 && !seventhQualifies) {
      flags.push({
        severity: 'info',
        code: 'ca-seventh-small-week-exempt',
        text: 'Worked all 7 days, but total ≤ 30h and every shift ≤ 6h (CA IWC 7th-day exemption applies).'
      });
    }

    const dailyBreakdown = [];
    for (let i = 0; i < 7; i++) {
      const h = input.hours[i];
      if (seventhQualifies && i === 6) {
        const s7_15 = Math.min(h, 8);
        const s7_20 = Math.max(0, h - 8);
        seventh15 += s7_15;
        seventh20 += s7_20;
        dailyBreakdown.push({ day: US_OT_DAYS[i], hours: h, straight: 0, ot15: s7_15, ot20: s7_20, seventh: true });
        continue;
      }
      let dStraight = h;
      let d15 = 0;
      let d20 = 0;
      if (dailyOtEnabled && h > rule.dailyOT) {
        if (rule.dailyDT !== null && h > rule.dailyDT) {
          dStraight = rule.dailyOT;
          d15 = rule.dailyDT - rule.dailyOT;
          d20 = h - rule.dailyDT;
        } else {
          dStraight = rule.dailyOT;
          d15 = h - rule.dailyOT;
        }
      }
      straightHours += dStraight;
      dailyOT15 += d15;
      dailyOT20 += d20;
      dailyBreakdown.push({ day: US_OT_DAYS[i], hours: h, straight: dStraight, ot15: d15, ot20: d20, seventh: false });
    }

    if (straightHours > rule.weeklyOT) {
      weeklyOT15 = straightHours - rule.weeklyOT;
      straightHours = rule.weeklyOT;
    }

    if (seventhQualifies) {
      flags.push({
        severity: 'info',
        code: 'ca-seventh-day',
        text: `CA 7th consecutive day triggered on Sun: ${formatHours(seventh15)}h @ 1.5×` +
          (seventh20 > 0 ? ` + ${formatHours(seventh20)}h @ 2.0×.` : '.')
      });
    }
    if (dailyOT15 > 0 || dailyOT20 > 0) {
      flags.push({
        severity: 'info',
        code: 'daily-ot',
        text: `Daily overtime triggered: ${formatHours(dailyOT15)}h @ 1.5×` +
          (dailyOT20 > 0 ? ` + ${formatHours(dailyOT20)}h @ 2.0×.` : '.')
      });
    }
    if (weeklyOT15 > 0) {
      flags.push({
        severity: 'info',
        code: 'weekly-ot',
        text: `Weekly overtime (>40 straight-time hrs): ${formatHours(weeklyOT15)}h @ 1.5×.`
      });
    }
  }

  const ot15Hours = dailyOT15 + weeklyOT15 + seventh15;
  const ot20Hours = dailyOT20 + seventh20;

  // Tip make-up calculation
  const totalTipCreditClaimed = tipCreditClaimedPerHr * totalHours;
  const tipMakeUpDue = input.tipped ? Math.max(0, totalTipCreditClaimed - input.tips) : 0;
  if (input.tipped && tipMakeUpDue > 0.005) {
    flags.push({
      severity: 'warn',
      code: 'tip-makeup-shortfall',
      text: `Reported tips (${formatMoney(input.tips)}) fall short of the ${formatMoney(totalTipCreditClaimed)} tip credit claimed. Employer owes ${formatMoney(tipMakeUpDue)} tip make-up pay.`
    });
  }

  // Tipped overtime cash rate notice (29 CFR 531.60)
  if (input.tipped && tipCreditClaimedPerHr > 0 && (ot15Hours > 0 || ot20Hours > 0)) {
    const tippedOtCashRate = (1.5 * regularRate) - tipCreditClaimedPerHr;
    flags.push({
      severity: 'info',
      code: 'tipped-ot-rate',
      text: `29 CFR § 531.60 Tipped OT cash rate is ${formatMoney(tippedOtCashRate)}/hr (1.5× ${formatMoney(regularRate)} − ${formatMoney(tipCreditClaimedPerHr)} credit), never 1.5× ${formatMoney(effectiveBaseRate)} cash.`
    });
  }

  if (input.bonus > 0 && (ot15Hours > 0 || ot20Hours > 0 || mealPenaltyCount > 0)) {
    flags.push({
      severity: 'info',
      code: 'bonus-regular-rate',
      text: `Non-discretionary bonus (${formatMoney(input.bonus)}) increases Regular Rate from ${formatMoney(fullHourlyRate)}/hr to ${formatMoney(regularRate)}/hr for OT & meal premiums.`
    });
  }

  // Employer cash wages owed (excluding tips received directly from customers)
  const baseCashForHours = totalHours * effectiveBaseRate;
  const ot15Premium = 0.5 * regularRate * ot15Hours;
  const ot20Premium = 1.0 * regularRate * ot20Hours;
  const mealPenaltyPay = mealPenaltyCount * regularRate;

  if (mealPenaltyCount > 0) {
    flags.push({
      severity: 'warn',
      code: 'ca-meal-penalty',
      text: `${mealPenaltyCount} missed/late CA meal period(s) add ${formatMoney(mealPenaltyPay)} (1 hr @ ${formatMoney(regularRate)} regular rate each under Lab. Code § 226.7).`
    });
  }

  const lawfulCashDueRaw = baseCashForHours + input.bonus + ot15Premium + ot20Premium + tipMakeUpDue + mealPenaltyPay;
  const lawfulGrossDue = roundCents(lawfulCashDueRaw);
  const deltaRaw = input.paidGross !== null ? lawfulCashDueRaw - input.paidGross : null;
  const delta = deltaRaw !== null ? roundCents(deltaRaw) : null;

  if (delta !== null) {
    if (delta > 0.01) {
      flags.unshift({
        severity: 'warn',
        code: 'underpayment-detected',
        text: `Potential underpayment of ${formatMoney(delta)} vs. paystub wages paid (${formatMoney(input.paidGross)}).`
      });
    } else if (delta < -0.01) {
      flags.unshift({
        severity: 'ok',
        code: 'overpaid-or-compliant',
        text: `Paystub wages (${formatMoney(input.paidGross)}) exceed statutory floor by ${formatMoney(Math.abs(delta))}.`
      });
    } else {
      flags.unshift({
        severity: 'ok',
        code: 'compliant',
        text: `Compliant — paystub wages (${formatMoney(input.paidGross)}) match audited lawful pay due.`
      });
    }
  }

  return {
    input,
    rule,
    totalHours: Math.round(totalHours * 100) / 100,
    straightHours: Math.round(straightHours * 100) / 100,
    ot15Hours: Math.round(ot15Hours * 100) / 100,
    ot20Hours: Math.round(ot20Hours * 100) / 100,
    dailyOT15: Math.round(dailyOT15 * 100) / 100,
    weeklyOT15: Math.round(weeklyOT15 * 100) / 100,
    seventh15: Math.round(seventh15 * 100) / 100,
    seventh20: Math.round(seventh20 * 100) / 100,
    mealPenaltyCount,
    effectiveBaseRate: roundCents(effectiveBaseRate),
    fullHourlyRate: roundCents(fullHourlyRate),
    regularRate: roundCents(regularRate),
    tipCreditClaimedPerHr: roundCents(tipCreditClaimedPerHr),
    totalTipCreditClaimed: roundCents(totalTipCreditClaimed),
    tipMakeUpDue: roundCents(tipMakeUpDue),
    illegalTipCreditShortfall: roundCents(illegalTipCreditShortfall),
    minWageShortfall: roundCents(minWageShortfall),
    baseCashForHours: roundCents(baseCashForHours),
    ot15Premium: roundCents(ot15Premium),
    ot20Premium: roundCents(ot20Premium),
    mealPenaltyPay: roundCents(mealPenaltyPay),
    lawfulGrossDue,
    paidGross: input.paidGross !== null ? roundCents(input.paidGross) : null,
    delta,
    status: delta === null
      ? (flags.some(f => f.severity === 'warn') ? 'warning' : 'estimate')
      : (delta > 0.01 ? 'underpaid' : 'compliant'),
    flags
  };
}

function formatAuditText(result) {
  const r = result;
  const lines = [
    `US Overtime & Tip Credit Audit (${r.rule.shortName})`,
    `Hours: ${formatHours(r.totalHours)}h total (${formatHours(r.straightHours)}h @ 1.0× | ${formatHours(r.ot15Hours)}h @ 1.5× | ${formatHours(r.ot20Hours)}h @ 2.0×)`,
    `Regular Rate: ${formatMoney(r.regularRate)}/hr` + (r.input.tipped ? ` (Cash ${formatMoney(r.effectiveBaseRate)}/hr, Tip Credit ${formatMoney(r.tipCreditClaimedPerHr)}/hr, Tips ${formatMoney(r.input.tips)})` : ''),
    `Lawful Employer Wages Due: ${formatMoney(r.lawfulGrossDue)}`
  ];
  if (r.mealPenaltyCount > 0) {
    lines.push(`CA Meal Penalties: ${r.mealPenaltyCount} × ${formatMoney(r.regularRate)} = ${formatMoney(r.mealPenaltyPay)}`);
  }
  if (r.tipMakeUpDue > 0) {
    lines.push(`Tip Make-Up Owed: ${formatMoney(r.tipMakeUpDue)}`);
  }
  if (r.delta !== null) {
    lines.push(`Paystub Paid: ${formatMoney(r.paidGross)} | Audit Difference: ${r.delta > 0 ? '-' + formatMoney(r.delta) + ' UNDERPAID' : formatMoney(Math.abs(r.delta)) + ' compliant'}`);
  }
  if (r.flags.length) {
    lines.push('Findings:');
    for (const f of r.flags) lines.push(`- ${f.text}`);
  }
  lines.push(`Reference: ${r.rule.citation}`);
  lines.push('Note: Local estimate only — not formal legal or tax advice.');
  return lines.join('\n');
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    US_OT_DAYS,
    US_OT_JURISDICTIONS,
    US_OT_SAMPLES,
    auditTimecard,
    formatAuditText,
    formatMoney,
    formatHours
  };
}
