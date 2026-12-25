# STRYDE web — latest source

This is the source of the STRYDE storefront (Angular) exactly as it is behind the current production build at https://stryde-web-kappa.vercel.app, including every change made on 25 December 2026.

## What is in here

- `src/` — the app: pages, shared components, services, styles, environments.
- `public/` — static assets (fonts, images, favicon).
- `angular.json`, `package.json`, `package-lock.json`, `tsconfig*.json` — the build setup.
- `vercel.json` — routing config (SPA fallback plus an `/api` proxy to the API as a fallback).

Not included: `node_modules/`, `dist/`, `.angular/`, `.git/`, and any credentials. There is no `.env` in this project; the only configuration values are in `src/environments/` and both are public (the API base URL and the Google OAuth client id).

## Build and run locally

```bash
npm install
npm run build          # production build -> dist/stryde-web/browser
npx ng serve           # dev server on http://localhost:4200
```

The dev build talks to `http://localhost:5000/api` (see `src/environments/environment.ts`); the production build talks to `https://stryde-07g7.onrender.com/api`.

## Deploy

The site is a static Angular build. Any static host works as long as unknown paths fall back to `index.html`.

Vercel (how production is deployed):

```bash
npm install
npm run build
vercel deploy --prod --cwd .   # project root: this folder, framework: angular, output: dist/stryde-web/browser
```

Keep these project settings: framework `angular`, Node 24.x, output directory `dist/stryde-web/browser`, and the SPA rewrite to `/index.html` (already in `vercel.json`).

The API is a separate service (Express + MongoDB, repo folder `server/`) deployed on Render at `https://stryde-07g7.onrender.com`. The storefront expects it to allow the site's origin for CORS.

## Behaviour worth knowing

- A first visit lands on `/login`. From there a visitor can sign in, sign up, use Google, or choose **Continue as guest**.
- The guest choice lives in `sessionStorage` for the tab; storefront pages (home, category, product, search, bag, favorites) work for a guest, while checkout, orders and the profile require an account and send the visitor to `/login` with a return path.
- Admin pages are gated by an admin role and use their own chrome; the storefront shows an **Admin** pill only for an admin session.
- Error text shown to customers is friendly wording from `src/app/core/errors.ts`, never raw API messages.
