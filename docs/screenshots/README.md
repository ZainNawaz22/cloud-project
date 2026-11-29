# Deployment Screenshots Directory

After pushing this repository to GitHub and deploying via AWS Amplify Hosting (see `DEPLOYMENT.md`), save these four screenshots here and update `docs/submission_config.json` (`githubRepoUrl`, `liveAppUrl`, and `"isDraft": false`):

1. `01-amplify-pipeline.png` — AWS Amplify Hosting console showing automatic build & deployment connected to your GitHub `main` branch (Provision -> Build -> Deploy succeeded).
2. `02-github-actions-ci.png` — GitHub Actions workflow run showing all required CI checks passing (ESLint, Prettier, Gitleaks secret scanning, CodeQL static analysis, Trivy/npm audit vulnerability scanning, and Tests/Build).
3. `03-live-app-gallery.png` — Live deployed CloudVault application signed in with Google through Amazon Cognito, showing S3 uploaded images and Cognito groups (`Users` / `Admins`).
4. `04-cloudwatch-monitoring.png` — Amazon CloudWatch Dashboard (`CloudVault-Operations-Dashboard`) and/or Lambda log stream + alarms showing live telemetry.

Then run:

```bash
python scripts/build_submission_pdf.py
```

This generates `i221085_FinalProject.pdf` in the project root with clickable links, the embedded architecture diagram, all deployment screenshots, and the 1-page findings report.
