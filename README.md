# RESHAM — Luxury Saree Boutique

| Folder | Stack |
| --- | --- |
| `backend/` | Node 20+ · Express · TypeScript · Prisma · PostgreSQL |
| `frontend/` | Next.js 14 (App Router) · Tailwind · GSAP · Framer Motion · R3F · Lenis · Zustand · TanStack Query |

## Run locally

```bash
# 1. Database (Postgres 16 in Docker, host port 54330)
cd backend
cp .env.example .env            # first time only
npm install
npm run db:up                   # docker compose up -d
npx prisma migrate deploy       # creates / updates tables (restart the API after a new migration)
npm run db:seed                 # 33 products, 8 looks, 8 stories, admin user
npm run dev                     # → http://localhost:4000/api/v1

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env.local      # first time only
npm install
npm run dev                     # → http://localhost:3000
```

The curtain intro plays once per browser session. To see it again, clear sessionStorage
(`resham:intro-seen`) or open a new tab.

## Public API (`/api/v1`)

`GET /health · /categories · /products · /products/facets · /products/:slug · /looks · /looks/:slug · /stories · /muse · /marquee · /weave-offer`

`POST /bridal-requests` (name, phone, weddingDate?, budget?, message?) · `POST /newsletter` (email): Zod-validated, 10 requests per 15 min per IP.

`/products` also accepts `hasHanger=true` (The Rack).

`/products` query: `category, type, fabric, color, tag, q, bridal, hasCutout, hasTexture, minPrice, maxPrice, sort (featured|newest|price-asc|price-desc), page, limit`.
Every response is `{ success, data, message }` (+ `meta` for paginated lists).

Also public: `GET /products/filters` (shop filter options) · `GET /products/:slug/related` · `POST /orders/quote` (prices a bag on the server).

## Shop API (`/api/v1`)

Every non-GET request must send the header `x-resham-client: web` (a CSRF guard; the frontend's axios client does this). SSLCommerz callbacks are exempt.

| Area | Endpoints |
| --- | --- |
| Auth (20 req / 15 min) | `POST /auth/register · /auth/login · /auth/refresh · /auth/logout` · `GET`/`PATCH /auth/me` |
| Addresses (signed in) | `GET`/`POST /account/addresses` · `PATCH`/`DELETE /account/addresses/:id` |
| Cart (signed in) | `GET`/`POST`/`PUT`/`DELETE /cart` · `POST /cart/merge` · `PATCH`/`DELETE /cart/:id` |
| Wishlist (signed in) | `GET`/`POST`/`PUT /wishlist` · `DELETE /wishlist/:productId` |
| Orders (15 req / 10 min) | `POST /orders` (guest or signed in) · `GET /orders/my` · `GET /orders/:id` (owner, admin, or `?key=` access key) |
| Payments | `POST /payments/sslcommerz/init` · `POST /payments/sslcommerz/success · fail · cancel · ipn` |

- **Sessions:** JWT access and refresh tokens in httpOnly cookies. Logging out signs the account out on every device.
- **Prices:** `POST /orders` re-prices everything on the server (look bundles, the 10% weave discount, delivery ৳80 Dhaka / ৳150 elsewhere) and checks stock. Client prices are never trusted.
- **Stock:** cash-on-delivery orders take stock when placed; online orders take it once the payment is validated.
- **Payment test mode:** with `SSLCOMMERZ_STORE_ID`/`SSLCOMMERZ_STORE_PASSWORD` empty (and not in production), checkout uses a local mock gateway page with Pay / Fail / Cancel buttons. Add sandbox credentials to use the real SSLCommerz sandbox.
- **Email:** with `SMTP_HOST` empty, order emails are printed to the API log (`✉ [dev mail]`) instead of sent.

New backend env vars: `API_URL` (public API origin, used for payment callbacks), `COOKIE_SAMESITE` (`lax` by default; `none` when the API and site are on different domains, which also needs HTTPS), and `SMTP_*`. `JWT_*` secrets must be at least 32 characters.

## Images

There is no photo shoot yet, so the seed points every image at `frontend/app/media/[kind]` —
a route that draws on-brand SVG illustrations (models, folded sarees, hangers, fabric tiles,
jewellery, editorial photos). Replace them with real photos from the admin (below).

## Admin (`/admin`)

Sign in at `/account` with the seeded admin (`ADMIN_EMAIL` / `ADMIN_PASSWORD` in `backend/.env`), then open `/admin`.
Customer accounts see "no admin access"; the API refuses them too (403).

| Screen | What it does |
| --- | --- |
| Dashboard | Revenue, orders today, pending orders, low stock, revenue for 14 days, top products for 90 days |
| Orders | Filter by status, payment, method; search by order no, name, phone or email. Detail view sets the status and (optionally) emails the customer. Cancelling puts stock back; confirming an order that has not taken stock takes it; delivering a cash order marks it paid. |
| Customers · Bridal requests | Accounts with order count and spend · consultation requests, mark handled |
| Products | Full editor: gallery (drag to reorder), model cut-out, hanger image, fabric texture, card colour with a live Pick-a-Silk card preview, publish and bridal switches |
| Categories · Looks | Looks: add pieces, drag (or use the arrows) to order them |
| Stories · The Muse · Testimonials · Announcements | Home page content. **Testimonials** feed the "Kind words" section; the seed adds three placeholder quotes: replace them with real customer words. |
| Weave & settings | Weave size and discount (checkout prices weaves with these), newsletter sign-ups |

**Photo checks:** each image slot knows the shape and size the site needs (`frontend/lib/media-spec.ts`, matching the photoshoot brief). An upload that is the wrong shape, too small, or a cut-out without a transparent background shows a warning; it still uploads.

**Uploads:** with `CLOUDINARY_*` set, files go to Cloudinary (folder `resham`). Without them (development only) they are saved in `backend/uploads` and served at `API_URL/uploads/…`. Images up to 10 MB; video (MP4, WebM, MOV) up to 60 MB.

Admin API (`/api/v1/admin`, signed-in ADMIN only): `GET /stats` · `POST /upload` · `GET /orders`, `GET /orders/:id`, `PATCH /orders/:id/status` · `GET /customers` · CRUD `/products`, `/looks`, `/categories`, `/stories`, `/muse`, `/marquee`, `/testimonials` · `GET`/`PUT /weave-offer` · `GET /bridal-requests`, `PATCH /bridal-requests/:id` · `GET /subscribers`. Public: `GET /testimonials`.

> Running `npm run db:seed` again wipes and recreates the catalogue, looks, stories and testimonials, including anything edited in the admin.
