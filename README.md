# STRYDE

A multi-brand footwear and apparel storefront, built as a self-initiated concept project in Angular.

**Live demo:** https://stryde-web-kappa.vercel.app/

![STRYDE home page](docs/home.webp)

## About

STRYDE sells other brands' sneakers, tees and hoodies from one storefront. The idea is one system across four brands: the same type scale, grid, product card and checkout for every label on the shelf, so the store reads as one shop instead of a list of shops.

I designed it as a UI/UX case study, then built it to check the interaction model actually holds: the bag, the shipping and payment steps, the order summary that stays on screen through checkout, and the empty and error states.

This is a self-initiated concept project, not a client commission. Product imagery belongs to the brands shown. The catalogue, prices, copy and order figures are illustrative. There is no backend and no real payment: the catalogue is local data, and everything a shopper does (bag, favourites, account, orders) is stored in the browser.

## Stack

- **Angular** with standalone components and signals for state
- **TypeScript**, strict compiler settings
- **Angular Router**, every page lazy loaded, route guards on checkout and profile
- **Plain CSS**, split by concern under `src/styles/`, no UI framework
- **No backend and no API keys**: the catalogue lives in `src/app/data/catalog.data.ts`, user state in `localStorage`

## What is in it

**Pages** (route in brackets)

- Home (`/`): hero, shop by category, product rows
- Category (`/category/:slug`): women, men, kids, sport, new arrivals, sale, with sort and filter controls
- Search (`/search`): query, suggestions and a results grid
- Product (`/product/:slug`): gallery, colour and size pick, size guide, add to bag, favourite
- Bag (`/bag`): quantity and size edits, promo code, delivery choice, totals
- Favourites (`/favorites`)
- Checkout: shipping (`/checkout/shipping`), payment (`/checkout/payment`), confirmation (`/confirmation/:id`)
- Profile (`/profile`): details, orders, addresses, payment methods, favourites
- AI stylist (`/ai-stylist`): a chat that builds outfits from the catalogue
- Account screens: welcome, join, login, signup, forgot password, verify email, reset password
- Footer pages (`/footer`) and a 404 page

**Shopping**

- 14 products across women, men, kids and sport, plus new arrivals, best sellers and sale views
- Bag and favourites survive a reload
- Delivery: standard $7.95, express $12, free over $75
- Promo codes, for example `STRYDE10` for 10% off
- Checkout guards: no payment with an empty bag, no payment without shipping details, and no skipping a step by typing a URL
- Order numbers, order history and a tracking view after the confirmation

**Account**

- Sign up, log in, forgot and reset password, email verification screen, welcome flow
- Accounts are local, kept in `localStorage`, with a seeded demo account in `src/app/core/auth.service.ts`
- Google sign-in is a simulated flow with a sample account picker. `src/app/core/google-config.ts` holds an empty client id, so no real OAuth is configured

**Interface**

- Toasts, empty states, error states, icon buttons labelled for screen readers
- One type scale and one grid, light interface with a red accent, responsive down to phone widths

## Run it locally

Node 24.x, as declared in `engines` in `package.json`.

```bash
npm install
npm start
```

Then open http://localhost:4200.

Demo account: `ziad@example.com` / `stryde123`.

## Build

```bash
npm run build   # production bundle in dist/
npm test        # unit tests
```

## Project layout

```
src/
  app/
    core/     services: cart, catalog, checkout, orders, favorites, auth, toasts, guards, storage
    data/     catalog.data.ts, the local product catalogue
    models/   shared types
    pages/    one folder per route, each a standalone component
    shared/   header, footer, product card, order summary, size guide, icons, toasts
  styles/     base, chrome, home, catalog, commerce, pages, account, responsive
public/       fonts, icons, product images
```

## Notes

- The catalogue is static data, so prices, stock and images are not live.
- Payments are simulated. No card details leave the page and nothing is charged.
- The AI stylist is a local rule-based builder. No external model, no API call.
- Built as a portfolio piece, alongside the written case study. Feedback is welcome.
