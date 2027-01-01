# us-ot-audit — Project Guide

- **Region / Model**: `US` · `M02` · `calculator-kit v1.1.0` (locked `v1.1.0-shell`)
- **Truth Source**: Read [docs/LAW-SPEC.md](docs/LAW-SPEC.md) first before modifying any statutory constant or formula.
- **Locked Shell Files** (DO NOT edit directly): `calc-shell.js`, `sw.js`, `site.js`, `download.js`, `style.css`.
- **Verification**: Run `node C:\projects\webApp\webapp-kit\tools\run-all-gates.mjs us-ot-audit --out-dir <scratch>` after any change.
- **Test Profile**: [tools/test-profile.json](tools/test-profile.json) (`confirmed`, `v004`).
