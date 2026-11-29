# AWS Cloud Deployment & Final Submission Guide

Everything in this repository is built, verified, and tested locally. Follow these steps when you are ready to deploy to AWS Amplify within the **AWS Free Tier** and generate your final submission PDF (`i221085_FinalProject.pdf`).

---

## Step 1: Push Repository to GitHub & Verify CI Pipeline

1. Create a **public** GitHub repository (required so the instructor and TA can inspect it and so GitHub CodeQL runs free of charge):
   ```bash
   git init
   git branch -M main
   git add .
   git commit -m "Initial CloudVault serverless Amplify Gen 2 project"
   git remote add origin https://github.com/<YOUR_USERNAME>/cloudvault-serverless-gallery.git
   git push -u origin main
   ```
2. Open the **Actions** tab on GitHub and wait for **CI Security & Quality Checks** (`.github/workflows/ci.yml`) to complete. Verify all 6 jobs are green:
   - `ESLint Code Linting`
   - `Prettier Format Check`
   - `Gitleaks Secret Scanning`
   - `CodeQL Static Code Analysis`
   - `Dependency Vulnerability Scan` (`npm audit` + Trivy; optionally add a free `SNYK_TOKEN` repository secret to also run Snyk)
   - `Typecheck, Unit Tests & Production Build`
3. Capture screenshot `docs/screenshots/02-github-actions-ci.png` showing all passing checks.

---

## Step 2: Create Google OAuth 2.0 Credentials

1. Open [Google Cloud Console](https://console.cloud.google.com/) -> **APIs & Services** -> **OAuth consent screen**.
   - Choose **External**, set App Name to `CloudVault`, and add your email under Developer Contact & Test Users.
2. Go to **Credentials** -> **Create Credentials** -> **OAuth client ID** -> **Web application**.
3. Save the generated **Client ID** and **Client Secret** (you will add the Cognito redirect URI right after Step 3).

---

## Step 3: Connect GitHub to AWS Amplify Hosting

1. Open **AWS Amplify Console** (`us-east-1` recommended for Free Tier) -> **Create new app** -> **GitHub**.
2. Select your repository and the `main` branch. Amplify automatically detects `amplify.yml`.
3. Before clicking **Save and deploy**, open **Advanced settings** (or **Hosting -> Secrets / Environment variables**):
   - Add **Amplify Secrets** (under _Manage secrets_):
     - `GOOGLE_CLIENT_ID` = your Google OAuth Client ID
     - `GOOGLE_CLIENT_SECRET` = your Google OAuth Client Secret
   - Deploy once to receive your Amplify domain (e.g., `https://main.d1234abcd5678.amplifyapp.com`).
4. Add an **Environment variable**:
   - `AMPLIFY_APP_URL` = `https://main.<YOUR_APP_ID>.amplifyapp.com/`
5. Trigger a redeploy (or push a small commit to `main`) so Cognito registers your Amplify domain in `callbackUrls` and `logoutUrls`.
6. Capture screenshot `docs/screenshots/01-amplify-pipeline.png` showing the Amplify Hosting build and deployment pipeline passing.

---

## Step 4: Link Cognito Redirect URI in Google Cloud Console

1. In **AWS Cognito Console** -> select the User Pool created by Amplify -> **Branding -> Domain** (or **App integration -> Domain**) and copy your Cognito domain (`https://<prefix>.auth.us-east-1.amazoncognito.com`).
2. Back in **Google Cloud Console** -> your OAuth Client ID -> add to **Authorized redirect URIs**:
   ```
   https://<prefix>.auth.us-east-1.amazoncognito.com/oauth2/idpresponse
   ```
3. Add `https://main.<YOUR_APP_ID>.amplifyapp.com` and `http://localhost:5173` under **Authorized JavaScript origins**.

---

## Step 5: Verify Live App, Groups & CloudWatch Monitoring

1. Open your live Amplify URL and click **Continue with Google (Amazon Cognito)**.
2. Verify in the app header (and in **Cognito Console -> Users -> Groups**) that you were automatically placed into the `Users` group.
3. Upload a photo in the **S3 Photo Gallery** tab, view it, like it, and post a comment (verifies S3 + REST `/photos/analyze` + AppSync GraphQL + DynamoDB).
4. Open the **REST & GraphQL APIs** tab and test `/health`, `/profile`, `/stats`, and `/admin/audit` (returns `403 Forbidden` while in `Users`).
5. Optional Admin test: in **Cognito Console -> Groups -> Admins**, add your user to `Admins`, sign out and back in, and re-run `GET /admin/audit` (now returns `200 OK`).
6. Open **Amazon CloudWatch Console**:
   - **Dashboards** -> `CloudVault-Operations-Dashboard`
   - **Alarms** -> verify `CloudVault-RestApi-LambdaErrors`, `CloudVault-RestApi-5XXErrors`, and `CloudVault-AuthTrigger-Errors`
   - **Log groups** -> open `/aws/lambda/gallery-rest-api-*` and `/aws/lambda/post-confirmation-*` to verify structured JSON logs.
7. Capture screenshots:
   - `docs/screenshots/03-live-app-gallery.png`
   - `docs/screenshots/04-cloudwatch-monitoring.png`

---

## Step 6: Build Your Final Submission PDF

1. Edit `docs/submission_config.json`:
   - Set `"githubRepoUrl"` to your GitHub repository URL.
   - Set `"liveAppUrl"` to your live AWS Amplify URL.
   - Set `"isDraft": false`.
2. Regenerate the submission PDF:
   ```bash
   python scripts/build_submission_pdf.py
   ```
3. Verify `i221085_FinalProject.pdf` in the project root: check that both links are clickable, the architecture diagram is crisp, all screenshots appear cleanly, and the findings report fits on one page.

---

## AWS Free Tier Checklist

- **AWS Amplify Hosting**: 1,000 build minutes/month & 15 GB served/month free (first 12 months).
- **Amazon Cognito**: 10,000 MAUs free (always free).
- **AWS Lambda**: 1,000,000 requests/month free (always free).
- **Amazon API Gateway**: 1,000,000 REST calls/month free (first 12 months).
- **AWS AppSync**: 250,000 query/mutation operations/month free (first 12 months).
- **Amazon DynamoDB**: 25 GB storage + 25 WCU/RCU always free.
- **Amazon S3**: 5 GB Standard storage + 20,000 GET / 2,000 PUT free (first 12 months).
- **Amazon CloudWatch**: 10 custom metrics, 10 alarms (we use 3), 3 dashboards (we use 1), and 5 GB log ingestion always free.
- **Do not delete your deployment until grading is complete.**
