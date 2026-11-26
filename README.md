# VIKAS HANDLOOM - E-commerce catalogue & virtual showroom
# deployed url:https://vikas-handloom.pages.dev/
# for Demo experience admin password: PLeXCbutVZYiTzglH7jhvGIx

Free/open-source stack, runs fully on a local computer: **React + TypeScript + Tailwind (Vite)**, **Spring Boot 3 / Java 21**, **Spring Security + JWT + BCrypt**, **MySQL** (or the built-in H2 file DB), local image storage. No paid service is required anywhere.

```
vikas-handloom/
  backend/    Spring Boot API (auth, catalogue, media, admin, access management)
  frontend/   React app (public pages, shop, virtual showroom, admin dashboard)
  scripts/    start-backend.ps1, smoke-test.ps1 (security tests)
```

## 1. Requirements
Java 21, Node 20+, and either MySQL 8 (default) or nothing (H2 mode). Maven is bundled via `mvnw`.

## 2. Run locally
**Backend** (terminal 1)
```powershell
cd backend
copy .env.example .env        # edit: DB_PASSWORD, JWT_SECRET, ADMIN_PASSWORD
cd ..
./scripts/start-backend.ps1        # MySQL (database `vikas_handloom` is auto-created)
./scripts/start-backend.ps1 -H2    # OR: no MySQL needed, data in backend/data
```
**Frontend** (terminal 2)
```powershell
cd frontend
npm install
npm run dev        # http://localhost:5173  (proxies /api -> http://localhost:8080)
```

## 3. Admin login
The public website needs no account: anyone can browse the shop, categories, products and the virtual preview.
Only the admin signs in, at `/admin/login` (not linked from the public site). The admin account is created on first start. Username = `ADMIN_USERNAME` (default `admin`). Password = `ADMIN_PASSWORD`; if empty, a random one is **printed once** in the backend console. `ADMIN_PASSWORD` keeps resetting the password on each start **until** the admin changes it from the dashboard; after that the dashboard password wins.

## 4. Admin password reset (email code)
On `/admin/login` click **Forgot password?**, or go to Admin -> **Shop settings** -> *Change admin password*. Steps: enter the admin email -> enter the 6-digit code -> set a new password (10+ characters, a letter and a number). All admin sessions are signed out afterwards.
- Codes go only to `ADMIN_EMAIL`, are stored hashed, expire after 10 minutes, work once, allow 5 wrong tries, and can be re-sent after 60 seconds (max 5 per hour).
- Email is sent with **Resend** when `RESEND_API_KEY` is set (HTTPS, works on Render's free plan), otherwise with SMTP (`MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`). Render's free plan blocks SMTP ports, so use Resend there. `MAIL_FROM` is the sender address (with Resend it must be on a domain you verified, or `onboarding@resend.dev` for testing, which only delivers to your own Resend account email).

## 5. Security design
- BCrypt (strength 11) password hashes; no plain-text passwords stored.
- JWT (HS256) with `jti`; expiry = earliest of account expiry / usage window (max 24 h per token, 8 h for admin).
- **Every request** also checks the server-side `access_sessions` row + account state (enabled, start date, expiry), so revoke/disable/logout/expiry work instantly - not just in the frontend.
- Only `ADMIN` accounts can log in. Catalogue, search, preview rooms and images are public (read-only `GET`); `/api/admin/**` is admin-only.
- Secrets only via environment variables (`JWT_SECRET`, DB creds, admin password). If `JWT_SECRET` is unset a random one is generated at startup (sessions then don't survive a restart).
- Login brute-force limiter (8 failures / 15 min per username+IP). Upload validation (real JPG/PNG only, 8 MB).
- The token is kept in `sessionStorage` (cleared when the tab closes). This is a deliberate trade-off vs. cookies; it avoids CSRF, but any XSS bug could read it - there is no user-generated HTML in the app.
- Run `./scripts/smoke-test.ps1 -AdminPassword <pw>` against a running backend to verify: guests can read the catalogue, guests and bad tokens are blocked from admin APIs (401), wrong OTPs and fake reset tokens are rejected, logout invalidates the admin token.

## 6. Image / screenshot protection (honest limits)
Implemented deterrents: images are served through `/api/media/{id}`, visitors receive a **downscaled, watermarked** copy (originals only for admin), images are fetched as blobs (no shareable direct URLs), right-click/drag/long-press disabled on media, print hidden for previews, watermark overlay on the showroom.
**A website cannot prevent screenshots, screen recording, browser developer tools, or photographing the screen with another phone.** These measures only discourage casual copying.

## 7. Virtual showroom
`/showroom` has working previews for **bedsheets (single/double bed), comforters, pillow covers, sofa covers (1/2/3-seater, L-shaped), cushions, curtains (window/door), carpets, table covers**. Designs come from your real catalogue products (their pattern + colour, or their uploaded photo as texture) plus a free colour/pattern builder.
- The scenes are **drawn illustrations (SVG)**, not photographs - no stock photos were bundled because none were supplied.
- **Our rooms**: in Admin -> *Preview rooms* upload real room photos and outline the fabric area; customers can then apply fabrics to *your* photos.
- **Upload my room**: customer uploads a photo (stays in the browser), outlines the area, and the fabric is tiled inside the outline and blended (multiply keeps original light/shadow). **Limits:** it is flat 2D - no perspective, folds or occlusion; edge quality depends on the outline. No AI is used; `RoomCompositor` is the single place to swap in an AI placement service later.

## 8. Products & demo data
First start seeds 17 categories (all those you listed) and 51 **DEMO** products (no real prices -> "Price on request"; generated fabric swatches). Delete them or edit them in Admin. Set `SEED_DEMO_DATA=false` to start empty. Prices are optional; product pages use WhatsApp/call enquiry (there is no cart/payment - it is a catalogue for a physical shop). Shop timings are blank until you enter them in Admin -> *Shop settings*.

## 9. Database
Schema is created automatically by JPA (`ddl-auto=update`). Main tables: `app_users`, `access_sessions`, `categories`, `products` (+ `products_image_ids`, `products_variants`), `media_files`, `preview_templates`, `site_settings`. For MySQL, create a dedicated DB user instead of root for real use.

## 10. Free deployment options (not required - local works without any)
| Part | Free-tier option | Watch out for |
|---|---|---|
| Frontend (`npm run build` -> `dist/`) | Cloudflare Pages, Netlify, GitHub Pages | Set `VITE_API_URL` to the backend URL; add that origin to `CORS_ORIGINS`. |
| Backend (JAR) | Render, Fly.io, Railway free/trial tiers, or a home PC + Cloudflare Tunnel | Free tiers sleep/limit hours and may change or end; Render free disk is ephemeral. |
| MySQL | Aiven free MySQL, TiDB Cloud Serverless free tier, or H2 file DB on a persistent disk | Storage/row quotas, idle shutdown. |
| Image storage | Local disk (default) or Cloudflare R2 free tier (10 GB) via a new `MediaService` adapter | Free quotas; ephemeral disks on free hosts lose uploads. |
| Domain | Free `*.pages.dev` / `*.onrender.com` subdomain | A custom domain costs money - not needed. |
Quotas and prices change - check each provider before relying on them. Always use HTTPS in production.

## 11. Known limitations
Showroom scenes are illustrations; room-upload compositing is basic; no online cart/checkout; no automated frontend tests; Google Fonts and the Google Maps embed need internet (the site works without them, with fallback fonts and a map link).
