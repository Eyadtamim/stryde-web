# STRYDE

A multi-brand footwear and apparel store, built as a self-initiated concept project: an Angular storefront on top of a Node/Express + MongoDB API.

**Live demo:** https://stryde-web-kappa.vercel.app/
**API:** https://stryde-07g7.onrender.com/api (health check at `/api/health`)

![STRYDE home page](docs/home.webp)

## About

STRYDE sells other brands' sneakers, tees and hoodies from one storefront. The idea is one system across several labels: the same type scale, grid, product card and checkout for every brand on the shelf, so the shop reads as one shop instead of a list of shops.

I designed it as a UI/UX case study first, then built it to check the interaction model actually holds: the bag, the shipping and payment steps, the order summary that stays on screen through checkout, and the empty and error states. The first version kept everything in the browser. This one has a real API behind it, with accounts, a server-side cart, orders and an admin area.

This is a self-initiated concept project, not a client commission. Product imagery belongs to the brands shown. The catalogue, prices and copy are illustrative.

## Stack

**Storefront** (repository root)

- Angular 22 with standalone components, and signals for state
- TypeScript, Angular Router with every page lazy loaded, route guards on checkout, profile and admin
- Plain CSS, split by concern under `src/styles/`, no UI framework
- Calls the API through `src/app/core/api.config.ts`, with an HTTP interceptor that attaches the JWT and a token store behind it

**API** (`server/`)

- Node.js and Express 4, MongoDB through Mongoose 8
- JWT auth with bcrypt password hashing, roles `customer` and `admin`
- Request validation with express-validator, helmet, a CORS allowlist and rate limits (900 requests per 15 minutes overall, 30 auth attempts per 15 minutes per IP)
- Product image uploads with multer, admin only, JPEG / PNG / WebP / AVIF / GIF up to 5 MB
- A seed script for the catalogue and the demo accounts

## What is in it

**Storefront pages** (route in brackets)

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

**Admin** (`/admin`, admin role only)

- Product list, create and edit forms with image upload
- Orders list with status updates (Confirmed, Packed, Shipped, Delivered, Cancelled)

**Shopping rules** (server side, in `server/src/utils/pricing.js`)

- Delivery: standard $7.95, express $12, free standard over $75
- Promo codes: `STRYDE10` (10% off), `WELCOME15` (15% off), `RUN20` (20% off)
- Up to 10 per line; totals, stock and size availability are recalculated on the server when an order is placed
- Order numbers (`STR-xxxxx`), order history, and a tracking view on the confirmation page

**API endpoints**

- `auth`: register, login, `GET` and `PATCH /me`, Google sign-in, forgot and reset password
- `products`: list and read by slug, plus create, update and delete for admins
- `categories`: list, plus create and update for admins
- `cart`: read, replace, merge and clear, per signed-in user
- `orders`: create (guests allowed), list mine, admin list all, read by order number, admin status update
- `uploads`: product image upload, admin only

## Repository layout

```
src/            Angular storefront (app core, pages, shared, styles)
public/         fonts, icons, product images
docs/           README screenshot
server/
  src/
    config/     env loading, Mongo connection
    controllers/route handlers
    middleware/ auth, validation, rate limits, uploads, errors
    models/     User, Product, Category, Cart, Order
    routes/     one router per resource
    seed/       catalog.json and the seed script
    utils/      pricing, JWT, serialization, slugify
```

## Run it locally

You need Node 24.x for the storefront (as declared in `engines`) and Node 20 or newer for the API, plus a MongoDB instance: a local `mongod` or a free Atlas cluster.

### 1. API

```bash
cd server
cp .env.example .env      # then set MONGO_URI and a long random JWT_SECRET
npm install
npm run seed              # writes the 14 demo products, categories and the demo accounts
npm run dev               # http://localhost:5000, health check at /api/health
```

`npm start` runs the same server without the file watcher. `npm run seed -- --reset` clears products, categories, orders and carts before reseeding.

### 2. Storefront

```bash
npm install
npm start                 # http://localhost:4200
```

The dev build reads `src/environments/environment.ts`, which points at `http://localhost:5000/api`. For a production build, Angular swaps in `src/environments/environment.production.ts` (see `fileReplacements` in `angular.json`); that file currently points at the deployed API, so change it to your own before you deploy.

```bash
npm run build             # production bundle in dist/
```

## Environment variables

All of them live in `server/.env.example`; copy it to `server/.env`. `.env` is gitignored, and no real secrets are committed.

| Variable | What it does |
| --- | --- |
| `PORT`, `PUBLIC_URL` | Port the API listens on, and the public origin used to build upload URLs |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Token signing secret (required in production) and lifetime |
| `CORS_ORIGINS` | Comma-separated list of allowed storefront origins |
| `UPLOAD_DIR`, `MAX_UPLOAD_BYTES` | Where uploaded images go, and the size cap |
| `ALLOW_DEMO_GOOGLE` | Enables the demo Google sign-in route (on by default outside production) |
| `EXPOSE_RESET_CODES` | Returns the password reset code in the API response instead of emailing it (on by default outside production) |
| `SEED_*` | Email, password and names for the seeded admin and customer accounts |

## Seeded accounts

From the defaults in `.env.example`, which you should change before deploying anywhere public:

- Admin: `admin@stryde.local` / `Admin123!`
- Customer: `ziad@example.com` / `stryde123`

## Notes and limitations

- **Payments are simulated.** No payment provider is wired up. The card fields are validated in the browser, the order request carries them, and the API keeps only the card's last four digits with the order. Nothing is charged.
- **Google sign-in is a demo unless you add a client id.** `googleClientId` is empty in both environments, so the picker falls back to a sample account. The API's `/auth/google` route does verify a real Google access token when you configure one, and `/auth/google-demo` is the development shortcut.
- **No email service.** Password reset codes are generated in memory and, outside production, returned in the API response so the flow can be tested. With production settings they are not delivered anywhere, so wire an email provider before relying on it.
- **Uploads sit on local disk** (`server/uploads`). On a host with an ephemeral filesystem, like Render's free tier, uploaded images disappear on redeploy; an object store would fix that.
- **The catalogue is seeded demo data**, not a live feed. Stock, sizes and prices only change through the admin area or the seed script.
- **The AI stylist is a local rule-based builder** in the storefront. No external model, no API call.
- **No automated tests yet.** There are no spec files, so `npm test` has nothing to run.

## Deploy

The live demo runs the storefront on Vercel (`vercel.json` is in the repo) and the API on Render. To run your own: deploy `server/` somewhere that keeps a persistent disk or an external Mongo, set the environment variables above, then point `environment.production.ts` at that API and add the storefront's origin to `CORS_ORIGINS`.

Built as a portfolio piece, alongside the written case study. Feedback is welcome.
