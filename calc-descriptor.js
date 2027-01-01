'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "us-ot-audit",
  "revision": "1.1.0",
  "mode": "production",
  "templates": [
    "A",
    "B"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "US",
    "jurisdiction": "United States — Federal DOL FLSA & California DIR",
    "taxYear": 2026,
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-15",
    "authority": "U.S. Department of Labor (WHD) & California Department of Industrial Relations (DIR)",
    "officialUrl": "https://www.dol.gov/agencies/whd/overtime",
    "checkedAt": "2027-01-01",
    "timeZone": "America/Los_Angeles",
    "sources": [
      "U.S. DOL Wage and Hour Division — FLSA Overtime Pay (29 U.S.C. § 207: 1.5× >40h/week; 29 CFR § 541.600: $684/week / $35,568/year EAP exempt salary floor; $7.25/hr federal minimum wage).",
      "California DIR — Labor Code §§ 510, 515, 1182.12 (Daily 1.5× >8–12h, Daily 2.0× >12h, 7th Consecutive Day 1.5× first 8h & 2.0× >8h with ≤30h/≤6h exemption, 2026 $16.90/hr minimum wage & $1,352/week CA exempt salary floor)."
    ],
    "exclusions": [
      "Does not evaluate EAP job-duties tests (salary basis + duties are both required for exemption), city/county local minimum wages (e.g., SF, LA, NYC), or sector-specific floors (e.g., CA fast-food/healthcare).",
      "California mode audits single-day / 7th-day overtime pay and also shows Federal FLSA weekly >40h baseline; multi-day non-pyramiding weekly schedules and meal-break penalties require full paystub review."
    ],
    "assumptions": [
      "All USD amounts are computed in exact integer cents (1 USD = 100 cents) with HALF_UP rounding to 2 decimal places.",
      "Hours are entered in decimal hours (up to 2 decimal places, 0.00–168.00/week and 0.00–24.00/day)."
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "ruleSets": [
    {
      "id": "us-ot-audit-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "us2026"
    }
  ],
  "format": {
    "currency": "USD",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "jurisdiction",
      "type": "enum",
      "options": [
        "FEDERAL",
        "CA"
      ],
      "default": "FEDERAL",
      "privacy": "private",
      "required": true
    },
    {
      "id": "hourlyRateUsd",
      "type": "money",
      "min": "1",
      "max": "1000000",
      "default": "20.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "weeklyHours",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "16800",
      "default": "45.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "singleDayHours",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "2400",
      "default": "10.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "seventhDayWorked",
      "type": "enum",
      "options": [
        "no",
        "yes"
      ],
      "default": "no",
      "privacy": "private",
      "required": true
    },
    {
      "id": "weeklySalaryUsd",
      "type": "money",
      "min": "0",
      "max": "100000000",
      "default": "684.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "paystubPaidUsd",
      "type": "money",
      "min": "0",
      "max": "100000000",
      "default": "0.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    }
  ],
  "params": {
    "us2026": {
      "zero": "0",
      "one": "1",
      "two": "2",
      "fifteen": "15",
      "fiftyTwo": "52",
      "hundred": "100",
      "thousand": "1000",
      "fedWeeklyCapHrs": "4000",
      "caDailyOtHrs": "800",
      "caDailyDtHrs": "1200",
      "caSeventhWeekMinHrs": "3000",
      "caSeventhDayMinHrs": "600",
      "fedExemptFloorWeeklyCents": "68400",
      "caExemptFloorWeeklyCents": "135200",
      "fedMinWageCents": "725",
      "caMinWageCents": "1690",
      "validJurisdictionTable": {
        "FEDERAL": "1",
        "CA": "1"
      },
      "isCaTable": {
        "FEDERAL": "0",
        "CA": "1"
      },
      "validSeventhTable": {
        "no": "1",
        "yes": "1"
      },
      "isSeventhTable": {
        "no": "0",
        "yes": "1"
      }
    }
  },
  "nodes": [
    {
      "id": "guardJurisdiction",
      "op": "lookup.exact",
      "args": [
        "$p.validJurisdictionTable",
        "$in.jurisdiction"
      ],
      "errorField": "jurisdiction"
    },
    {
      "id": "guardRate",
      "op": "round.clamp",
      "args": [
        "$in.hourlyRateUsd"
      ],
      "hardMin": "1",
      "hardMax": "1000000",
      "errorField": "hourlyRateUsd"
    },
    {
      "id": "guardWeeklyHours",
      "op": "round.clamp",
      "args": [
        "$in.weeklyHours"
      ],
      "hardMin": "0",
      "hardMax": "16800",
      "errorField": "weeklyHours"
    },
    {
      "id": "guardSingleDayHours",
      "op": "round.clamp",
      "args": [
        "$in.singleDayHours"
      ],
      "hardMin": "0",
      "hardMax": "2400",
      "errorField": "singleDayHours"
    },
    {
      "id": "guardSeventhDay",
      "op": "lookup.exact",
      "args": [
        "$p.validSeventhTable",
        "$in.seventhDayWorked"
      ],
      "errorField": "seventhDayWorked"
    },
    {
      "id": "guardWeeklySalary",
      "op": "round.clamp",
      "args": [
        "$in.weeklySalaryUsd"
      ],
      "hardMin": "0",
      "hardMax": "100000000",
      "errorField": "weeklySalaryUsd"
    },
    {
      "id": "guardPaystub",
      "op": "round.clamp",
      "args": [
        "$in.paystubPaidUsd"
      ],
      "hardMin": "0",
      "hardMax": "100000000",
      "errorField": "paystubPaidUsd"
    },
    {
      "id": "isCaFlag",
      "op": "lookup.exact",
      "args": [
        "$p.isCaTable",
        "$in.jurisdiction"
      ],
      "requires": [
        "$n.guardJurisdiction",
        "$n.guardRate",
        "$n.guardWeeklyHours",
        "$n.guardSingleDayHours",
        "$n.guardSeventhDay",
        "$n.guardWeeklySalary",
        "$n.guardPaystub"
      ]
    },
    {
      "id": "isCA",
      "op": "logic.eq",
      "args": [
        "$n.isCaFlag",
        "$p.one"
      ]
    },
    {
      "id": "isSeventhFlag",
      "op": "lookup.exact",
      "args": [
        "$p.isSeventhTable",
        "$in.seventhDayWorked"
      ]
    },
    {
      "id": "isSeventhInput",
      "op": "logic.eq",
      "args": [
        "$n.isSeventhFlag",
        "$p.one"
      ]
    },
    {
      "id": "fedRegularHours",
      "op": "math.min",
      "args": [
        "$n.guardWeeklyHours",
        "$p.fedWeeklyCapHrs"
      ]
    },
    {
      "id": "fedExcessRaw",
      "op": "math.sub",
      "args": [
        "$n.guardWeeklyHours",
        "$p.fedWeeklyCapHrs"
      ]
    },
    {
      "id": "fedOt15Hours",
      "op": "math.max",
      "args": [
        "$p.zero",
        "$n.fedExcessRaw"
      ]
    },
    {
      "id": "fedRegularPayUsd",
      "op": "math.mulDivRound",
      "args": [
        "$n.fedRegularHours",
        "$n.guardRate",
        "$p.hundred"
      ]
    },
    {
      "id": "fedOt15Hours15",
      "op": "math.mul",
      "args": [
        "$n.fedOt15Hours",
        "$p.fifteen"
      ]
    },
    {
      "id": "fedOt15PayUsd",
      "op": "math.mulDivRound",
      "args": [
        "$n.fedOt15Hours15",
        "$n.guardRate",
        "$p.thousand"
      ]
    },
    {
      "id": "fedWeeklyPayUsd",
      "op": "math.add",
      "args": [
        "$n.fedRegularPayUsd",
        "$n.fedOt15PayUsd"
      ]
    },
    {
      "id": "weekGt30",
      "op": "logic.gt",
      "args": [
        "$n.guardWeeklyHours",
        "$p.caSeventhWeekMinHrs"
      ]
    },
    {
      "id": "dayGt6",
      "op": "logic.gt",
      "args": [
        "$n.guardSingleDayHours",
        "$p.caSeventhDayMinHrs"
      ]
    },
    {
      "id": "ca7thNotExempt",
      "op": "logic.or",
      "args": [
        "$n.weekGt30",
        "$n.dayGt6"
      ]
    },
    {
      "id": "isCaAndSeventh",
      "op": "logic.and",
      "args": [
        "$n.isCA",
        "$n.isSeventhInput"
      ]
    },
    {
      "id": "isCa7thActive",
      "op": "logic.and",
      "args": [
        "$n.isCaAndSeventh",
        "$n.ca7thNotExempt"
      ]
    },
    {
      "id": "caStdRegHours",
      "op": "math.min",
      "args": [
        "$n.guardSingleDayHours",
        "$p.caDailyOtHrs"
      ]
    },
    {
      "id": "caCap12",
      "op": "math.min",
      "args": [
        "$n.guardSingleDayHours",
        "$p.caDailyDtHrs"
      ]
    },
    {
      "id": "caStdOt15Raw",
      "op": "math.sub",
      "args": [
        "$n.caCap12",
        "$p.caDailyOtHrs"
      ]
    },
    {
      "id": "caStdOt15Hours",
      "op": "math.max",
      "args": [
        "$p.zero",
        "$n.caStdOt15Raw"
      ]
    },
    {
      "id": "caStdOt20Raw",
      "op": "math.sub",
      "args": [
        "$n.guardSingleDayHours",
        "$p.caDailyDtHrs"
      ]
    },
    {
      "id": "caStdOt20Hours",
      "op": "math.max",
      "args": [
        "$p.zero",
        "$n.caStdOt20Raw"
      ]
    },
    {
      "id": "ca7Ot15Hours",
      "op": "math.min",
      "args": [
        "$n.guardSingleDayHours",
        "$p.caDailyOtHrs"
      ]
    },
    {
      "id": "ca7Ot20Raw",
      "op": "math.sub",
      "args": [
        "$n.guardSingleDayHours",
        "$p.caDailyOtHrs"
      ]
    },
    {
      "id": "ca7Ot20Hours",
      "op": "math.max",
      "args": [
        "$p.zero",
        "$n.ca7Ot20Raw"
      ]
    },
    {
      "id": "caRegularHoursRaw",
      "op": "logic.if",
      "args": [
        "$n.isCa7thActive",
        "$p.zero",
        "$n.caStdRegHours"
      ]
    },
    {
      "id": "caRegularHours",
      "op": "math.add",
      "args": [
        "$n.caRegularHoursRaw",
        "$p.zero"
      ]
    },
    {
      "id": "caOt15Hours",
      "op": "logic.if",
      "args": [
        "$n.isCa7thActive",
        "$n.ca7Ot15Hours",
        "$n.caStdOt15Hours"
      ]
    },
    {
      "id": "caOt20Hours",
      "op": "logic.if",
      "args": [
        "$n.isCa7thActive",
        "$n.ca7Ot20Hours",
        "$n.caStdOt20Hours"
      ]
    },
    {
      "id": "caRegularPayUsd",
      "op": "math.mulDivRound",
      "args": [
        "$n.caRegularHours",
        "$n.guardRate",
        "$p.hundred"
      ]
    },
    {
      "id": "caOt15Hours15",
      "op": "math.mul",
      "args": [
        "$n.caOt15Hours",
        "$p.fifteen"
      ]
    },
    {
      "id": "caOt15PayUsd",
      "op": "math.mulDivRound",
      "args": [
        "$n.caOt15Hours15",
        "$n.guardRate",
        "$p.thousand"
      ]
    },
    {
      "id": "caOt20Hours2",
      "op": "math.mul",
      "args": [
        "$n.caOt20Hours",
        "$p.two"
      ]
    },
    {
      "id": "caOt20PayUsd",
      "op": "math.mulDivRound",
      "args": [
        "$n.caOt20Hours2",
        "$n.guardRate",
        "$p.hundred"
      ]
    },
    {
      "id": "caOtTotalPayUsd",
      "op": "math.add",
      "args": [
        "$n.caOt15PayUsd",
        "$n.caOt20PayUsd"
      ]
    },
    {
      "id": "caDailyPayUsd",
      "op": "math.add",
      "args": [
        "$n.caRegularPayUsd",
        "$n.caOtTotalPayUsd"
      ]
    },
    {
      "id": "fedExemptSalaryMet",
      "op": "logic.gte",
      "args": [
        "$n.guardWeeklySalary",
        "$p.fedExemptFloorWeeklyCents"
      ]
    },
    {
      "id": "caExemptSalaryMet",
      "op": "logic.gte",
      "args": [
        "$n.guardWeeklySalary",
        "$p.caExemptFloorWeeklyCents"
      ]
    },
    {
      "id": "fedShortfallRaw",
      "op": "math.sub",
      "args": [
        "$p.fedExemptFloorWeeklyCents",
        "$n.guardWeeklySalary"
      ]
    },
    {
      "id": "fedExemptShortfallWeeklyUsd",
      "op": "math.max",
      "args": [
        "$p.zero",
        "$n.fedShortfallRaw"
      ]
    },
    {
      "id": "annualizedSalaryUsd",
      "op": "math.mul",
      "args": [
        "$n.guardWeeklySalary",
        "$p.fiftyTwo"
      ]
    },
    {
      "id": "activeExemptFloorWeeklyRaw",
      "op": "logic.if",
      "args": [
        "$n.isCA",
        "$p.caExemptFloorWeeklyCents",
        "$p.fedExemptFloorWeeklyCents"
      ]
    },
    {
      "id": "activeExemptFloorWeeklyUsd",
      "op": "math.add",
      "args": [
        "$n.activeExemptFloorWeeklyRaw",
        "$p.zero"
      ]
    },
    {
      "id": "activeExemptSalaryMet",
      "op": "logic.if",
      "args": [
        "$n.isCA",
        "$n.caExemptSalaryMet",
        "$n.fedExemptSalaryMet"
      ]
    },
    {
      "id": "auditedPayDueUsd",
      "op": "logic.if",
      "args": [
        "$n.isCA",
        "$n.caDailyPayUsd",
        "$n.fedWeeklyPayUsd"
      ]
    },
    {
      "id": "auditedRegularPayUsd",
      "op": "logic.if",
      "args": [
        "$n.isCA",
        "$n.caRegularPayUsd",
        "$n.fedRegularPayUsd"
      ]
    },
    {
      "id": "auditedOtPayUsd",
      "op": "logic.if",
      "args": [
        "$n.isCA",
        "$n.caOtTotalPayUsd",
        "$n.fedOt15PayUsd"
      ]
    },
    {
      "id": "auditedOt15Hours",
      "op": "logic.if",
      "args": [
        "$n.isCA",
        "$n.caOt15Hours",
        "$n.fedOt15Hours"
      ]
    },
    {
      "id": "auditedOt20HoursRaw",
      "op": "logic.if",
      "args": [
        "$n.isCA",
        "$n.caOt20Hours",
        "$p.zero"
      ]
    },
    {
      "id": "auditedOt20Hours",
      "op": "math.add",
      "args": [
        "$n.auditedOt20HoursRaw",
        "$p.zero"
      ]
    },
    {
      "id": "minWageFloorRaw",
      "op": "logic.if",
      "args": [
        "$n.isCA",
        "$p.caMinWageCents",
        "$p.fedMinWageCents"
      ]
    },
    {
      "id": "minWageFloorUsd",
      "op": "math.add",
      "args": [
        "$n.minWageFloorRaw",
        "$p.zero"
      ]
    },
    {
      "id": "belowMinWage",
      "op": "logic.lt",
      "args": [
        "$n.guardRate",
        "$n.minWageFloorUsd"
      ]
    },
    {
      "id": "hasPaystub",
      "op": "logic.gt",
      "args": [
        "$n.guardPaystub",
        "$p.zero"
      ]
    },
    {
      "id": "underRaw",
      "op": "math.sub",
      "args": [
        "$n.auditedPayDueUsd",
        "$n.guardPaystub"
      ]
    },
    {
      "id": "underPos",
      "op": "math.max",
      "args": [
        "$p.zero",
        "$n.underRaw"
      ]
    },
    {
      "id": "underpaymentRaw",
      "op": "logic.if",
      "args": [
        "$n.hasPaystub",
        "$n.underPos",
        "$p.zero"
      ]
    },
    {
      "id": "underpaymentUsd",
      "op": "math.add",
      "args": [
        "$n.underpaymentRaw",
        "$p.zero"
      ]
    },
    {
      "id": "overRaw",
      "op": "math.sub",
      "args": [
        "$n.guardPaystub",
        "$n.auditedPayDueUsd"
      ]
    },
    {
      "id": "overPos",
      "op": "math.max",
      "args": [
        "$p.zero",
        "$n.overRaw"
      ]
    },
    {
      "id": "overpaymentRaw",
      "op": "logic.if",
      "args": [
        "$n.hasPaystub",
        "$n.overPos",
        "$p.zero"
      ]
    },
    {
      "id": "overpaymentUsd",
      "op": "math.add",
      "args": [
        "$n.overpaymentRaw",
        "$p.zero"
      ]
    }
  ],
  "outputs": [
    {
      "id": "fedRegularHours",
      "ref": "$n.fedRegularHours",
      "type": "integer"
    },
    {
      "id": "fedOt15Hours",
      "ref": "$n.fedOt15Hours",
      "type": "integer"
    },
    {
      "id": "fedRegularPayUsd",
      "ref": "$n.fedRegularPayUsd",
      "type": "money"
    },
    {
      "id": "fedOt15PayUsd",
      "ref": "$n.fedOt15PayUsd",
      "type": "money"
    },
    {
      "id": "fedWeeklyPayUsd",
      "ref": "$n.fedWeeklyPayUsd",
      "type": "money"
    },
    {
      "id": "caRegularHours",
      "ref": "$n.caRegularHours",
      "type": "integer"
    },
    {
      "id": "caOt15Hours",
      "ref": "$n.caOt15Hours",
      "type": "integer"
    },
    {
      "id": "caOt20Hours",
      "ref": "$n.caOt20Hours",
      "type": "integer"
    },
    {
      "id": "caRegularPayUsd",
      "ref": "$n.caRegularPayUsd",
      "type": "money"
    },
    {
      "id": "caOt15PayUsd",
      "ref": "$n.caOt15PayUsd",
      "type": "money"
    },
    {
      "id": "caOt20PayUsd",
      "ref": "$n.caOt20PayUsd",
      "type": "money"
    },
    {
      "id": "caDailyPayUsd",
      "ref": "$n.caDailyPayUsd",
      "type": "money"
    },
    {
      "id": "isCa7thActive",
      "ref": "$n.isCa7thActive",
      "type": "boolean"
    },
    {
      "id": "fedExemptSalaryMet",
      "ref": "$n.fedExemptSalaryMet",
      "type": "boolean"
    },
    {
      "id": "caExemptSalaryMet",
      "ref": "$n.caExemptSalaryMet",
      "type": "boolean"
    },
    {
      "id": "fedExemptShortfallWeeklyUsd",
      "ref": "$n.fedExemptShortfallWeeklyUsd",
      "type": "money"
    },
    {
      "id": "annualizedSalaryUsd",
      "ref": "$n.annualizedSalaryUsd",
      "type": "money"
    },
    {
      "id": "activeExemptFloorWeeklyUsd",
      "ref": "$n.activeExemptFloorWeeklyUsd",
      "type": "money"
    },
    {
      "id": "activeExemptSalaryMet",
      "ref": "$n.activeExemptSalaryMet",
      "type": "boolean"
    },
    {
      "id": "auditedPayDueUsd",
      "ref": "$n.auditedPayDueUsd",
      "type": "money"
    },
    {
      "id": "auditedRegularPayUsd",
      "ref": "$n.auditedRegularPayUsd",
      "type": "money"
    },
    {
      "id": "auditedOtPayUsd",
      "ref": "$n.auditedOtPayUsd",
      "type": "money"
    },
    {
      "id": "auditedOt15Hours",
      "ref": "$n.auditedOt15Hours",
      "type": "integer"
    },
    {
      "id": "auditedOt20Hours",
      "ref": "$n.auditedOt20Hours",
      "type": "integer"
    },
    {
      "id": "minWageFloorUsd",
      "ref": "$n.minWageFloorUsd",
      "type": "money"
    },
    {
      "id": "belowMinWage",
      "ref": "$n.belowMinWage",
      "type": "boolean"
    },
    {
      "id": "underpaymentUsd",
      "ref": "$n.underpaymentUsd",
      "type": "money"
    },
    {
      "id": "overpaymentUsd",
      "ref": "$n.overpaymentUsd",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "advanced"
      },
      {
        "type": "kpi"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ]
  },
  "oracles": {
    "file": "tools/oracles/index.json"
  },
  "acceptance": {
    "desktopMaxWidth": 1280,
    "mobileMinWidth": 360,
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ]
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
