/* Auto-generated single-engine calc.js by webapp-kit/tools/compile-calc.mjs (v1.2).
 * Source of truth: tools/calculator-kit/descriptor.json -> calc-descriptor.js + calc-kit.js.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.usOtAuditCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, (root) => {
  'use strict';

  const CK = (typeof module === 'object' && module.exports)
    ? require('./calc-kit.js')
    : root.CalculatorKit;
  const DESC = (typeof module === 'object' && module.exports)
    ? require('./calc-descriptor.js')
    : root.CalculatorDescriptor;

  if (!CK || !DESC) {
    throw new Error('us-ot-audit: calc-kit.js and calc-descriptor.js must be loaded before calc.js');
  }

  const engine = CK.createCalculatorEngine(DESC);

  const LAW_META = Object.freeze({
    ruleSetId: "us-ot-audit-2026",
    region: "US",
    taxYear: 2026,
    effectiveFrom: "2026-01-01",
    effectiveTo: "2026-12-31",
    reviewDue: "2027-01-15",
    authority: "U.S. Department of Labor (WHD) & California Department of Industrial Relations (DIR)",
    officialUrl: "https://www.dol.gov/agencies/whd/overtime",
    currency: "USD",
    timeZone: "America/Los_Angeles"
  });

  const STORAGE_KEYS = Object.freeze({
    stateV2: 'us-ot-audit-state-v2',
    mirrorV2: 'us-ot-audit-mirror-v2',
    optIn: 'us-ot-audit-optin-v2',
    optInGen: 'us-ot-audit-optingen-v2',
    lang: 'us-ot-audit-lang-v1'
  });

  const DEFAULTS = Object.freeze({
  "jurisdiction": "FEDERAL",
  "hourlyRateUsd": "20.00",
  "weeklyHours": "45.00",
  "singleDayHours": "10.00",
  "seventhDayWorked": "no",
  "weeklySalaryUsd": "684.00",
  "paystubPaidUsd": "0.00"
});

  const PRESETS = Object.freeze({
  "fed45h": {
    "jurisdiction": "FEDERAL",
    "hourlyRateUsd": "20.00",
    "weeklyHours": "45.00",
    "singleDayHours": "10.00",
    "seventhDayWorked": "no",
    "weeklySalaryUsd": "684.00",
    "paystubPaidUsd": "900.00"
  },
  "fedExemptCheck": {
    "jurisdiction": "FEDERAL",
    "hourlyRateUsd": "20.00",
    "weeklyHours": "45.00",
    "singleDayHours": "9.00",
    "seventhDayWorked": "no",
    "weeklySalaryUsd": "600.00",
    "paystubPaidUsd": "600.00"
  },
  "caDaily14h": {
    "jurisdiction": "CA",
    "hourlyRateUsd": "20.00",
    "weeklyHours": "50.00",
    "singleDayHours": "14.00",
    "seventhDayWorked": "no",
    "weeklySalaryUsd": "1200.00",
    "paystubPaidUsd": "300.00"
  },
  "caSeventh10h": {
    "jurisdiction": "CA",
    "hourlyRateUsd": "22.00",
    "weeklyHours": "48.00",
    "singleDayHours": "10.00",
    "seventhDayWorked": "yes",
    "weeklySalaryUsd": "1400.00",
    "paystubPaidUsd": "0.00"
  }
});

  const DEFAULT_EVAL_DATE = '2026-06-01';

  function createDefaultRuntimeState() {
    return { ...DEFAULTS };
  }

  function normalizeOutputVal(v) {
    if (typeof v === 'bigint') {
      const n = Number(v);
      return Number.isSafeInteger(n) ? n : v.toString();
    }
    return v;
  }

  function evaluate(input, options) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      return { ok: false, reason: 'invalid-input', errorField: null, errors: [] };
    }
    const evalDate = (options && Object.prototype.hasOwnProperty.call(options, 'evaluationDate') && options.evaluationDate !== undefined)
      ? options.evaluationDate
      : DEFAULT_EVAL_DATE;

    const res = engine.evaluate(input, { evaluationDate: evalDate });
    if (!res || !res.actionsAllowed) {
      const firstErr = Array.isArray(res?.errors) && res.errors.length ? res.errors[0] : null;
      return {
        ok: false,
        reason: res?.reason || firstErr?.code || 'validation-error',
        errorField: res?.errorField || firstErr?.field || (res?.reason === 'invalid-evaluation-date' ? 'evaluationDate' : null),
        errors: res?.errors || []
      };
    }

    const out = {
      ok: true,
      ruleSetId: res.snapshot.ruleSetId,
      evaluationDate: res.snapshot.evaluationDate
    };
    for (const [k, v] of Object.entries(res.snapshot.outputs || {})) {
      out[k] = normalizeOutputVal(v);
    }
    return out;
  }

  function evaluateRuntimeWithDrafts(state, drafts, options) {
    const merged = { ...(state || DEFAULTS), ...(drafts || {}) };
    return evaluate(merged, options);
  }

  function isValidStateV2(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
    for (const k of Object.keys(DEFAULTS)) {
      if (!Object.prototype.hasOwnProperty.call(raw, k)) return false;
      if (typeof raw[k] !== 'string' && typeof raw[k] !== 'number') return false;
    }
    return evaluate(raw).ok === true;
  }

  return Object.freeze({
    LAW_META,
    STORAGE_KEYS,
    DEFAULTS,
    PRESETS,
    DEFAULT_EVAL_DATE,
    createDefaultRuntimeState,
    isValidStateV2,
    compute: evaluate,
    computeUsOtAudit: evaluate,
    evaluateRuntimeWithDrafts
  });
});
