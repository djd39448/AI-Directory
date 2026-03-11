# AI Tools Directory

## Overview
A production-quality AI tools directory website where users can browse, search, and discover AI tools by category, pricing, and platform. Includes an AI-powered crawler that discovers new tools (with smart category targeting and daily scheduling), a Learn page for blog posts/reviews/news/digital products, a reviews/ratings system (community + organic), tool screenshots gallery, and affiliate link support for monetization. Built with Express + React + PostgreSQL.

## Architecture
- **Frontend**: React with Vite, Tailwind CSS, shadcn/ui components, wouter routing, TanStack Query
- **Backend**: Express.js API server
- **Database**: PostgreSQL with Drizzle ORM
- **AI Integration**: OpenAI (Replit AI integration, `gpt-5-mini`) for tool extraction
- **Fonts**: Inter (sans), JetBrains Mono (mono)

## Pages
- `/` - Homepage with hero, featured tools, categories, CTA
- `/browse` - Browse all tools with search, category/pricing/platform filters
- `/tool/:slug` - Tool detail page (affiliate URL, screenshots gallery, reviews section)
- `/learn` - Learn page: articles, reviews, news, digital products (tabs)
- `/learn/:slug` - Individual post detail page
- `/submit` - Submit a new tool form
- `/admin` - Admin dashboard: drafts, published tools, content, products, reviews, crawl logs

## Data Model
- `categories` - Tool categories (12 seeded: text-writing, image-design, code-development, audio-music, video, data-analytics, productivity, marketing, chatbots, education, ai-agents, agent-frameworks)
- `tools` - AI tool listings with `status`, `discoveredFrom`, `affiliateUrl`, `logoUrl` (scraped from real website HTML — og:image, apple-touch-icon, favicon), `screenshots` (text[], auto-populated via thum.io rendering) fields
- `submissions` - User-submitted tool suggestions with optional `submitterEmail`, `status` (pending/approved/rejected)
- `crawl_logs` - Crawler run history
- `posts` - Blog posts, reviews, news articles (type: article/review/news)
- `digital_products` - Products with external sale URLs
- `reviews` - User reviews with `toolSlug`, `authorName`, `authorEmail` (optional), `rating` (1-5), `content`, `source` (community/organic), `sourceUrl`, `status` (pending/approved/rejected)

## API Endpoints
### Public
- `GET /api/categories` - List all categories
- `GET /api/tools` - List published tools (`?featured=true` supported)
- `GET /api/tools/:slug` - Get published tool by slug
- `POST /api/submissions` - Submit a new tool
- `GET /api/posts` - List published posts (`?type=` filter supported)
- `GET /api/posts/:slug` - Get published post by slug
- `GET /api/products` - List published products
- `GET /api/reviews/:toolSlug` - Get approved reviews for a tool
- `POST /api/reviews` - Submit a community review (goes to pending)

### Admin
- `GET /api/admin/submissions` - List all submissions
- `POST /api/admin/submissions/:id/approve` - Approve submission (creates draft tool, only works on pending)
- `PATCH /api/admin/submissions/:id` - Update submission status (approved/rejected)
- `DELETE /api/admin/submissions/:id` - Delete a submission
- `GET /api/admin/crawl-status` - Get live status of both crawlers (isRunning, currentItem, progress, startedAt)
- `POST /api/admin/crawl` - Trigger async crawl (409 if already running)
- `POST /api/admin/crawl-sync` - Trigger synchronous crawl (409 if already running)
- `POST /api/admin/crawl-stop` - Stop a running crawl
- `POST /api/admin/enrich` - Trigger async enrichment (409 if already running)
- `POST /api/admin/enrich-sync` - Trigger synchronous enrichment (409 if already running)
- `POST /api/admin/enrich-stop` - Stop a running enrichment
- `GET /api/admin/drafts` - List draft tools
- `PATCH /api/admin/drafts/:id` - Edit a draft
- `POST /api/admin/drafts/bulk-publish` - Bulk publish drafts (body: `{ids: [...]}`)
- `POST /api/admin/drafts/:id/publish` - Publish a draft
- `DELETE /api/admin/drafts/:id` - Delete a draft
- `GET /api/admin/published-tools` - List published tools
- `PATCH /api/admin/published-tools/:id` - Edit a published tool (name, description, affiliate URL, screenshots, featured, etc.)
- `GET /api/admin/logs` - View crawl history
- `GET/POST /api/admin/posts` - List/create posts
- `PATCH/DELETE /api/admin/posts/:id` - Update/delete posts
- `GET/POST /api/admin/products` - List/create products
- `PATCH/DELETE /api/admin/products/:id` - Update/delete products
- `GET /api/admin/reviews` - List all reviews
- `POST /api/admin/reviews` - Add organic review (auto-approved)
- `PATCH /api/admin/reviews/:id/approve` - Approve a review
- `PATCH /api/admin/reviews/:id/reject` - Reject a review
- `DELETE /api/admin/reviews/:id` - Delete a review

## Key Files
- `shared/schema.ts` - Drizzle schema + Zod types (tools, posts, products, reviews, etc.)
- `server/routes.ts` - API routes (public + admin)
- `server/storage.ts` - Database storage layer
- `server/crawler.ts` - Smart AI crawler with daily scheduling and category targeting
- `server/search-helper.ts` - OpenAI-based research helper
- `server/seed.ts` - Seed data (39 real AI tools across 12 categories, incremental seeding for new entries)
- `server/index.ts` - Server startup (includes `scheduleDaily()`)
- `client/src/pages/Admin.tsx` - Admin: submissions, drafts, published tools, content, products, reviews, crawl logs (7 tabs)
- `client/src/pages/ToolDetail.tsx` - Tool detail with screenshots gallery, reviews section
- `client/src/pages/Learn.tsx` - Learn page with tabs for articles/reviews/news/products
- `client/src/pages/PostDetail.tsx` - Individual post view

## Monetization
- **Affiliate URLs**: Each tool has an optional `affiliateUrl` field. When set, "Visit Website" buttons use the affiliate link. Editable in admin for both draft and published tools.
- **Digital Products**: Products with external `saleUrl` shown on Learn page.

## Reviews System
- **Community reviews**: Visitors submit reviews from the tool detail page; they go to `pending` status and must be approved by admin.
- **Organic reviews**: Admin can add reviews collected from external sources (G2, Capterra, etc.) with optional `sourceUrl`; these are auto-approved and shown with a "Verified" badge.
- Reviews display: average rating, star ratings, reviewer avatars, dates. Approved reviews only shown publicly.

## Screenshots
- Tools have a `screenshots` text array field for image URLs
- Displayed as a thumbnail grid on the tool detail page with a lightbox viewer (prev/next navigation)
- Editable in admin (one URL per line)

## Crawler
- Smart category targeting: analyzes category tool counts, prioritizes empty/low categories
- Daily scheduled crawl via `setInterval` (24h), starts on server boot
- Manual crawl via Admin dashboard
- Crawl logs distinguish `manual` vs `scheduled` vs `enrichment` source
- Concurrency lock prevents duplicate runs; returns 409 if already running
- Live status tracking: current item, processed/total progress, start time
- Abort mechanism: cooperative stop (finishes current item then exits), marks log as "stopped"

## Enrichment Crawler
- Separate crawler (`server/enrichment-crawler.ts`) that finds screenshots and reviews for published tools
- Scans all published tools missing screenshots or with fewer than 5 reviews
- Uses AI to find 2 screenshot URLs and up to 50 reviews per tool
- Reviews are added as "organic" source and auto-approved
- Triggered from admin via "Enrich Tools" button, runs in the background
- Progress tracked in crawl logs as "enrichment" source
- Same concurrency lock, live status, and abort mechanism as the main crawler
- Admin UI: live status panel with elapsed time, progress counter, current tool; red Stop button; adaptive polling (2s when active, 15s when idle)

## Bulk Approve
- Admin drafts tab has checkboxes for multi-select
- "Approve Selected" button publishes only checked drafts
- "Approve All" button publishes every draft at once
- Select-all checkbox at the top toggles all drafts

## Environment
- `DATABASE_URL` - PostgreSQL connection
- `SESSION_SECRET` - Session secret
- `AI_INTEGRATIONS_OPENAI_API_KEY` / `AI_INTEGRATIONS_OPENAI_BASE_URL` - Auto-set by Replit AI integration

## Running
- `npm run dev` starts Express + Vite dev server on port 5000
- `npm run db:push` pushes Drizzle schema to PostgreSQL

## Notes
- Public endpoints only return tools/posts/products with `status = "published"`
- Only approved reviews are shown publicly
- Crawler saves discovered tools as `status = "draft"` for admin review
- Seeding is idempotent and incremental (adds new categories and tools to existing databases)
- `apiRequest(method, url, data)` is the client-side fetch wrapper
