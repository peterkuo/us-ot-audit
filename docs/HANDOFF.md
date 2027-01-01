# HANDOFF — us-ot-audit

- **Status**: `PUBLISHED_UPGRADED` (`v004` pushed to `origin/main`, `catalog.mjs --add us-ot-audit` updated)
- **Updated**: `2027-01-01`
- **Release**: `v004` (`version.js` & `tools/test-profile.json` aligned)
- **Shell**: `calculator-kit v1.2` / locked `v1.1.0-shell` (`SHELL_VERIFIED: true`)
- **Law Spec**: `docs/LAW-SPEC.md` — `R0-VERIFIED` (`check-law-spec.mjs --require-r0-verified` PASS; T2-MEDIUM #38 resolved: added `$684/wk` / `$35,568/yr` federal EAP exempt salary floor, 2026 CA `$1,352/wk` exempt floor, CA 7th-day rule, and 34 independent hand-calculated Oracles)
- **Test Profile**: `tools/test-profile.json` (`R219 confirmed v004`)
- **Hard Gates**: All **8/8 PASS** via `run-all-gates.mjs us-ot-audit` (0 errors, 0 warnings, `SHELL_VERIFIED: true`, 34 Oracles, `overflow: false`)
- **Independent Jury 2.2 Audit**: **96/100 PASS** (Round 1; 0 P0 / 0 P1 / 2 minor P2)
