# PEER Playwright Tests

End-to-end regression tests for PEER, run against a staging environment.

## Prerequisites

- [Node.js](https://nodejs.org) 20 or newer (npm included)
- [Git](https://git-scm.com)
- [Bun](https://bun.sh) (optional — commands below also work with `npx`/`npm`)

## Setup on a new machine

### 1. Get the code

```sh
git clone <your-automation-repo-url>
cd automation/playwright/peer
```

### 2. Install dependencies

```sh
npm install
```

### 3. Install the browser

This project runs on Chromium:

```sh
npx playwright install chromium
```

### 4. Configure the environment

Create the `.env` file from the template:

```sh
Copy-Item .env.example .env
```

Then fill in every value:

```
PLAYWRIGHT_PEER_URL=https://<your-url>.goodsasia.com

PLAYWRIGHT_SUBMITTER_USERNAME=...
PLAYWRIGHT_SUBMITTER_PASSWORD=...
PLAYWRIGHT_SUBMITTER_OTP_KEY=...

PLAYWRIGHT_APPROVER_USERNAME=...
PLAYWRIGHT_APPROVER_PASSWORD=...
PLAYWRIGHT_APPROVER_OTP_KEY=...

PLAYWRIGHT_ENDORSER_USERNAME=...
PLAYWRIGHT_ENDORSER_PASSWORD=...
PLAYWRIGHT_ENDORSER_OTP_KEY=...
```

The OTP key is the Base32 secret used to generate the 2FA code automatically
(via the `otpauth` package), so no manual OTP entry is needed.

### 5. First run

Run the workflow on Chromium:

```sh
npx playwright test --project=case3-workflow-chromium
```

On the first run the setup projects log in automatically (email + password +
auto-generated OTP) and save the session to `test_cache/.auth/`. No manual
login is required.

### 6. Later runs

Sessions are reused from `test_cache/.auth/` for 24 hours, so setup projects
are skipped and tests start already logged in — much faster.

## Run

Full workflow on Chromium:

```sh
npx playwright test --project=case3-workflow-chromium
```

Run a single test, e.g. the submission summary quota export:

```sh
npx playwright test --project=case3-workflow-chromium --grep "Quota Export - Submission Summary"
```

Run every browser (chromium + firefox + webkit):

```sh
npx playwright test
```

## Report

```sh
npx playwright show-report
```

The HTML report is written to `playwright-report/`.

## Session caching & re-login

- Cache TTL: 24 hours by default.
- Force re-login on the next run: `PLAYWRIGHT_AUTH_MAX_AGE_MS=0` (Windows PowerShell: `$env:PLAYWRIGHT_AUTH_MAX_AGE_MS="0"`).
- Delete all cached sessions: remove the `test_cache` folder.
- `test_cache/` is git-ignored, so each machine logs in once on its first run.
