# ProfitPilot BD Deployment Guide

ProfitPilot BD is a 100% static React, TypeScript and Vite application. The
recommended host is GitHub Pages. No server, database subscription, paid API or
environment secret is required.

## Hosting and edition policy

GitHub Pages is the selected host for this edition. Do not move it to
Cloudflare Pages, Netlify, Vercel or another provider without DARK IBRAHIM's
explicit instruction.

This initial edition is a free, non-commercial project showcase and
local-first application. It must not add commercial SaaS subscriptions, paid
transactions or an online business checkout on GitHub Pages. If a commercial
SaaS edition is approved later, it will need a separate suitable hosting
platform and a new architecture/security review.

Deployment is manual-only. Pushing code does not publish the site. DARK
IBRAHIM must explicitly authorize deployment and run the GitHub Actions
workflow himself or give clear permission for that exact deployment.

## Before uploading

- Keep `package.json` and `package-lock.json` in the repository.
- Keep `.github/workflows/deploy.yml` and `.github/workflows/ci.yml`.
- Do not upload `node_modules/`, `dist/`, `dist-preview/` or `test-results/`;
  `.gitignore` already excludes them.
- The Vite base path is `./`, so assets work from a repository sub-path without
  hardcoding a GitHub username or repository name.
- Hash routing and a generated `404.html` support refreshes on static hosting.

## Upload with Git

Create an empty GitHub repository first. Do not add a README, license or
`.gitignore` on GitHub if you will push this complete project.

```bash
git init
```

```bash
git add .
```

```bash
git commit -m "Add ProfitPilot BD"
```

```bash
git branch -M main
```

Replace `USERNAME` and `REPOSITORY` with the real GitHub values:

```bash
git remote add origin https://github.com/USERNAME/REPOSITORY.git
```

```bash
git push -u origin main
```

## Enable GitHub Pages

1. Open the repository on GitHub.
2. Open **Settings**.
3. Open **Pages** in the left sidebar.
4. Under **Build and deployment**, set **Source** to **GitHub Actions**.
5. Open the **Actions** tab.
6. Open **Deploy ProfitPilot BD to GitHub Pages**.
7. If it has not run automatically, choose **Run workflow**.
8. Wait for both the `build` and `deploy` jobs to pass.
9. Open the deployment URL shown by the completed workflow.

The normal project-site address is:

```text
https://USERNAME.github.io/REPOSITORY/
```

## What the deployment workflow does

1. Checks out the repository.
2. Installs Node.js 22 dependencies with `npm ci`.
3. Runs the unit and integration tests.
4. Builds the production site into `dist/`.
5. Copies `index.html` to `404.html` for static-host fallback.
6. Uploads the Pages artifact.
7. Deploys it to GitHub Pages.

The separate CI workflow also runs Playwright desktop and mobile browser tests.

## Updating the live site

Commit and push changes to `main` to run CI. Publishing still requires
DARK IBRAHIM to explicitly authorize and manually run the deployment workflow.

## Local production check

```bash
npm ci
```

```bash
npm run test:unit
```

```bash
npm run build
```

```bash
npm run preview -- --host 127.0.0.1 --port 4173
```

Then open `http://127.0.0.1:4173`.

## Data and privacy after deployment

Publishing the app does not publish any seller's business data. Each visitor's
records stay in that visitor's browser IndexedDB database. Data does not sync
between phones or computers automatically. Users should download JSON backups
from **Settings** regularly.
