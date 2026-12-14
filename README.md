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
npx prisma migrate dev          # creates tables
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

## Images

There is no photo shoot yet, so the seed points every image at `frontend/app/media/[kind]` —
a route that draws on-brand SVG illustrations (models, folded sarees, hangers, fabric tiles,
jewellery, editorial photos). The Phase 4 admin will replace them with Cloudinary uploads.
