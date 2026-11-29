# Security & Code Quality Scan Report

This report documents the local execution of all pipeline quality and security checks defined in `.github/workflows/ci.yml`, including issues found and fixed as well as upstream build-time advisories assessed and documented per Project Requirement 6.

## Summary of Checks

| Pipeline Check                           | Tool                                                                                 | Local Status                                              | Notes & Remediations                                                                                                                                                                                                                                                                                                                                                                          |
| ---------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Code Linting**                      | ESLint 9 (`typescript-eslint`, `react-hooks`, security rules)                        | **PASS (0 errors, 0 warnings)**                           | Enforces `no-eval`, `no-implied-eval`, `no-new-func`, strict `eqeqeq`, and unused variable hygiene across `src/`, `amplify/`, and `tests/`.                                                                                                                                                                                                                                                   |
| **2. Code Formatting**                   | Prettier 3 (`npm run format:check`)                                                  | **PASS**                                                  | Initial scan flagged 11 files with line-wrapping differences; all fixed via `npm run format`.                                                                                                                                                                                                                                                                                                 |
| **3. Secret Scanning**                   | Gitleaks (`.gitleaks.toml`, `.gitleaksignore`) + Local Pattern Audit                 | **PASS (0 leaked secrets)**                               | Gitleaks flagged 2 high-entropy synthetic JWT preview strings in `src/services/localMockBackend.ts` (`generic-api-key`). Replaced both with explicit non-secret demo placeholders and recorded the historical commit fingerprints in `.gitleaksignore`. Google OAuth credentials use AWS Amplify Secrets Manager (`secret('GOOGLE_CLIENT_ID')`, `secret('GOOGLE_CLIENT_SECRET')`).            |
| **4. Static Code Analysis**              | CodeQL (`javascript-typescript`, `security-and-quality`) + Strict TypeScript (`tsc`) | **PASS**                                                  | Proactively addressed potential static-analysis issues: replaced `Math.random()` log IDs with deterministic counters, XML-escaped SVG data URLs in `localMockBackend.ts`, added `URL.revokeObjectURL` cleanup in `UploadModal.tsx`, and added `src/vite-env.d.ts` for Vite type safety. Both frontend (`tsconfig.json`) and Amplify CDK backend (`tsconfig.amplify.json`) pass with 0 errors. |
| **5. Dependency Vulnerability Scanning** | `npm audit`, Trivy FS, optional Snyk                                                 | **PASS (0 production vulnerabilities, 0 critical total)** | Fixed Critical `tinypool` and Moderate `@vitest/mocker` advisories by upgrading `vitest` to `^5.1.2`; fixed Critical `handlebars` and High `immutable` advisories via `package.json` `overrides`. Remaining upstream build-only advisories documented below.                                                                                                                                  |
| **6. Unit & Integration Tests + Build**  | Vitest + Vite 7                                                                      | **PASS (12/12 tests, clean bundle)**                      | Verified Post Confirmation trigger, Post Authentication Google OAuth trigger, all 5 REST API routes (including 401/403/415/200 RBAC checks), and Local Demo end-to-end flow. Split vendor chunks via `vite.config.ts` (`react`, `amplify`, `icons`).                                                                                                                                          |

## Dependency Vulnerability Remediation & Triage Details

### Production Runtime Dependencies (`npm audit --omit=dev`)

- **Result:** `0 vulnerabilities` across all production packages shipped to end users (`aws-amplify`, `react`, `react-dom`, `lucide-react`).
- **CI Enforcement:** `.github/workflows/ci.yml` fails the build (`exit-code: 1`) on any `high` or `critical` production runtime vulnerability via `npm audit --omit=dev --audit-level=high`.

### Fixes Applied to DevDependencies

1. **`tinypool` (Critical — GHSA-5gmw-xhrv-c9v3, GHSA-85c8-ppgw-ccpr) & `@vitest/mocker` (Moderate — GHSA-82fw-gwwq-j7x9, GHSA-qxg6-89mg-rqv8):** Upgraded `vitest` from `^3.2.4` to `^5.1.2`, eliminating both advisories.
2. **`handlebars` (Critical — GHSA-xw65-4hp5-5hc7, GHSA-8r5x-fm3f-whwj, GHSA-p8wg-vrv2-v86f):** Added `"handlebars": ">=4.7.10"` in `package.json` `overrides`.
3. **`immutable` (High — GHSA-wf6x-7x77-mvgw, GHSA-xvcm-6775-5m9r, GHSA-v56q-mh7h-f735):** Added `"immutable": ">=5.2.1"` in `package.json` `overrides`.

### Documented Upstream Build-Only Advisories (No Upstream Fix Available)

The remaining advisories reported by full `npm audit` reside strictly inside transitive `devDependencies` bundled by AWS's own `@aws-amplify/backend` / `@aws-amplify/data-construct` CDK synthesis CLI. None of these packages execute in the browser bundle or inside AWS Lambda runtime handlers:

| Transitive Package     | Severity | Advisory                                     | Upstream Chain                                                              | Risk Assessment                                                                  |
| ---------------------- | -------- | -------------------------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `@graphql-tools/utils` | High     | `GHSA-7mx3-vvmw-hjmv`                        | `@aws-amplify/backend` -> `@aws-amplify/graphql-generator`                  | Build-time schema codegen only; no untrusted runtime input reaches `mergeDeep`.  |
| `lodash`               | High     | `GHSA-r5fr-rjxr-66jc`, `GHSA-f23m-r3pf-42rh` | `@graphql-codegen/plugin-helpers` (via `@aws-amplify/backend`)              | Build-time codegen only; not present in production bundle.                       |
| `zod` (`<4.6.6`)       | High     | `GHSA-mrhx-c7xc-m3w5`                        | Bundled inside `@aws-amplify/data-construct` & `@aws-amplify/platform-core` | Build-time schema validation for trusted local Amplify config files only.        |
| `glob` / `minimatch`   | Moderate | `GHSA-3g3m-2fjr-6pw4`, `GHSA-g3hv-75wg-m249` | `@aws-amplify/backend-cli` / `@aws-cdk/toolkit-lib`                         | Developer CLI & CI synthesis only; never exposed to user-controlled glob inputs. |

These advisories will resolve automatically once AWS publishes updated `@aws-amplify/backend` releases with bumped bundled dependencies.
