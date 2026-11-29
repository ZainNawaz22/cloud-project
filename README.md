# CloudVault — Serverless Photo Gallery on AWS Amplify Gen 2

CloudVault is a serverless photo gallery and photo-sharing web application built for **Introduction to Cloud Computing (BCS 9A, Fall 2026)** using **AWS Amplify Gen 2**, **React 19 + TypeScript + Vite**, and **AWS CDK**.

## Architecture & Requirements Coverage

| Requirement                     | Implementation                                                                                                                                                                                                                          | Key Files                                                                                                  |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **1. Google Authentication**    | Amazon Cognito User Pool with Google OAuth 2.0 federation + email fallback                                                                                                                                                              | `amplify/auth/resource.ts`, `src/components/AuthPanel.tsx`                                                 |
| **2. Cognito Groups & Trigger** | `Admins` and `Users` groups; `postConfirmation` Lambda assigns new email users to `Users`, and `postAuthentication` Lambda idempotently assigns first-time Google OAuth users to `Users`                                                | `amplify/auth/post-confirmation/`, `amplify/auth/post-authentication/`, `amplify/auth/group-assignment.ts` |
| **3. Two Serverless APIs**      | **GraphQL API**: AWS AppSync (`Photo` & `Comment` models with Cognito User Pool auth). **REST API**: Amazon API Gateway + Lambda with `CognitoUserPoolsAuthorizer` (`/health`, `/profile`, `/stats`, `/photos/analyze`, `/admin/audit`) | `amplify/data/resource.ts`, `amplify/functions/gallery-rest-api/`, `amplify/backend.ts`                    |
| **4. Amazon S3 Storage**        | `cloudVaultPhotos` S3 bucket (`photos/*` and `private/{entity_id}/*`) for authenticated image upload/view + owner/Admin delete                                                                                                          | `amplify/storage/resource.ts`, `src/components/UploadModal.tsx`                                            |
| **5. CI/CD Deployment**         | AWS Amplify Gen 2 Hosting pipeline spec auto-building backend & frontend on pushes to `main`                                                                                                                                            | `amplify.yml`, `DEPLOYMENT.md`                                                                             |
| **6. CI Pipeline Checks**       | GitHub Actions workflow running **ESLint**, **Prettier**, **Gitleaks**, **CodeQL**, **Trivy + npm audit (+ optional Snyk)**, plus Typecheck, Vitest, and Build                                                                          | `.github/workflows/ci.yml`, `.gitleaks.toml`, `eslint.config.js`                                           |
| **7. CloudWatch Monitoring**    | AWS CDK `monitoring-stack` creating `CloudVault-Operations-Dashboard`, 3 Free-Tier Alarms, and structured JSON/EMF Lambda logging                                                                                                       | `amplify/backend.ts`, `src/components/CloudWatchPanel.tsx`                                                 |
| **8. Submission Deliverables**  | High-res architecture diagram, 1-page findings report, security/quality scan report, PDF injection audit, and automated submission PDF builder                                                                                          | `docs/`, `scripts/`                                                                                        |

## Running Locally (No AWS Account Needed)

When `amplify_outputs.json` is absent, CloudVault automatically boots in **Local Demo Mode**, simulating Google OAuth, Cognito group triggers, AppSync GraphQL, API Gateway REST + RBAC (`Users` vs `Admins` switcher), S3 uploads, and CloudWatch structured logs.

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Running All Quality, Security & Test Checks Locally

```bash
npm run lint           # ESLint
npm run format:check   # Prettier
npm run typecheck      # TypeScript strict check (frontend + amplify backend)
npm test               # Vitest unit & integration tests
npm run build          # Production Vite build
npm audit --audit-level=high
```

Or run the entire local verification suite in one command:

```bash
npm run check
```

## Deploying to AWS Amplify

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the step-by-step cloud deployment checklist (Google OAuth Console, GitHub repository connection, AWS Amplify Hosting secrets, CloudWatch verification, and rebuilding the final `i221085_FinalProject.pdf` with live screenshots).
