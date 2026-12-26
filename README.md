# FLSA & State Overtime Audit (`us-ot-audit`)

**Region Scope:** United States (`US` — Category A region-locked labor compliance tool, `v001 · Beta`).

Audit weekly and daily timecards against **Federal FLSA** (40h 1.5×, weighted regular rate with non-discretionary bonuses, 29 CFR § 531.60 tipped overtime & tip make-up rules) and **strict US state overtime rules** (**California** 8h/12h/7th-day & Labor Code § 226.7 meal period penalties, **New York** NYC/LI/Westchester & Upstate hospitality tip credits, **Colorado** 12h/40h COMPS Order, **Nevada** 8h daily OT threshold, **Alaska** 8h daily + 40h weekly) 100% locally in your browser.

- **Live site:** https://peterkuo.github.io/us-ot-audit/
- **Public directory:** https://peterkuo.github.io/webApps/

> **Disclaimer:** Calculations run locally for estimation and educational auditing only and do not constitute formal legal, payroll, or tax advice. Local municipal ordinances (e.g., San Francisco, Los Angeles, Seattle, Denver) or industry-specific floors may mandate higher minimum wages.

## Key Features

- **100% Offline & Zero Upload:** All timecard data stays in memory and local browser storage (`localStorage`); nothing is ever transmitted to a server.
- **Federal + 6 State Presets (2026 baselines):** Federal FLSA ($7.25 / $2.13 tipped), California ($16.90, $0 tip credit, 8h/12h/7th-day & meal penalties), NY Downstate ($17.00 / $11.35 tipped), NY Upstate ($16.00 / $10.70 tipped), Colorado ($15.16 / $12.14 tipped, >12h daily or >40h weekly), Nevada ($12.00 / <$18 daily OT), Alaska ($14.00 eff. Jul 1, 2026, 8h/40h).
- **Hidden Wage Theft Detection:** Catches illegal $2.13×1.5=$3.20 tipped overtime calculations, tip credit shortfalls, non-discretionary bonus omission from the Regular Rate, and missed California meal break penalties (*Ferra v. Loews*).
- **Shareable Scenario Links & Audit Copy:** Copy a plain-text audit breakdown or share a `#` hash URL (without server storage).

## Page Views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/us-ot-audit/`. The request uses a fixed title and a random cache buster, excluding URL parameters, fragments, and user inputs. Local previews, offline launches, and downloaded HTML files skip counting.

## Updates and Offline Use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy and updates via **? → Check for updates and install**. With the page focused, press `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a self-contained `us-ot-audit.html` file that works offline indefinitely.

## Development

Use Node.js 22.15+ or 24+ and Git from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/state-test.mjs
node tools/preview.mjs
```

## Author and License

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
