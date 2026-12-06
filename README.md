# Developer portfolio

A server-rendered Next.js portfolio and publishing studio. PostgreSQL owns editorial data and media metadata. Redis caches published content on demand, limits requests and holds short-lived passkey challenges. RustFS holds the file bytes. The app creates an empty schema and private bucket on startup.

## Run on a VPS

1. Install Docker Engine and the Compose plugin. Copy `.env.example` to `.env`. Set `NEXTAUTH_URL` to the final HTTPS origin. Generate separate secrets for `NEXTAUTH_SECRET`, `POSTGRES_PASSWORD` and `S3_SECRET_KEY` with `openssl rand -hex 32`. Use `openssl rand -hex 12` for the RustFS access key. Use hexadecimal database passwords with the supplied connection URL. Restrict the environment file with `chmod 600 .env`.
2. Populate either or both comma-separated allowlists. Google requires a verified email in `ADMIN_EMAILS`. GitHub accepts an allowed username or a verified allowed email. Configure at least one OAuth provider for first login. Register callback URLs under the same origin ending in `/api/auth/callback/google` and `/api/auth/callback/github`.
3. Start the empty platform with `docker compose up -d --build`. Follow startup with `docker compose logs -f web`. The app binds to loopback on `APP_PORT`. Behind Nginx or another HTTPS reverse proxy, preserve the Host header and set X-Forwarded-Proto to https. Allow a 13 MB request body for the 12 MB upload limit. PostgreSQL, Redis and RustFS use the internal Compose network.
4. Open `/admin/` to author content from scratch. To load the prepared portfolio once, run `docker compose exec web node scripts/import.mjs` after startup. The importer copies covers and all 15 original certificate PDFs into RustFS, then commits the portfolio. It refuses to replace an existing portfolio and deduplicates uploaded bytes on retry. Certificate migration requires outbound HTTPS to raw.githubusercontent.com.
5. Add a passkey in the studio after OAuth login. A passkey is bound to the configured domain. To revoke one, delete its row from the passkeys table. Update allowlists and recreate the web container to change account access.

## Publishing content

Open `/admin/` and choose Projects, Pages or Blog. Click the add button below the list. Enter a unique lowercase slug with hyphens, add content, then preview it. New entries start in draft. Set the status to published and click Save changes to publish. Project URLs use `/projects/slug/`, blog posts use `/blog/slug/`, and standalone pages use `/slug/` and appear in the footer. Only blog posts trigger subscriber notifications.

## Editing

The studio manages profile and terminal details, projects and their ordering, experience, education, certificates, skills, articles and SEO. The first three projects appear on the homepage. For an article, add paragraph, heading, list, quote, code or image blocks, change their order, preview, and save a draft or publish. Publishing replaces the public Redis cache and checks the content revision to prevent overwriting another editor's changes. Files uploaded to Media receive shareable, content-addressed URLs. Use only files intended for public sharing. PDF résumés are generated from current content and stored in RustFS.

## Operations

Back up both the PostgreSQL database and RustFS object volume together. Use a tested RustFS image tag or digest in RUSTFS_IMAGE for repeatable upgrades. A single RustFS volume supplies local persistence. Keep separate off-host backups. Redis is disposable.

Run `npm ci`, `npm run lint`, `npm test` and `npm run build` with Node 24. For local development outside Compose set DATABASE_URL, REDIS_URL, S3_ENDPOINT and the credentials, run `node scripts/setup.mjs`, then `npm run dev`.

## Sites preview

`npm run snapshot` writes an owner-review static export using the prepared import content. The VPS serves database content. The export has no admin APIs or secrets. The earlier portfolio and public framework repository are credited in data/legacy.json.

## Upgrade, sign in and configure integrations

From the existing Compose project directory, preserve the local .env, append the new entries from .env.example and run `docker compose up -d --build`. The web container initializes the additional tables on startup. Startup preserves existing content. The optional sample import requires an empty portfolio. The private Sites preview uses exported content, local portfolio search, an email draft contact form and prebuilt document samples.

**Owner login.** Set NEXTAUTH_URL to the final HTTPS origin, NEXTAUTH_SECRET to a random secret, and configure either Google or GitHub OAuth. Add the verified address to ADMIN_EMAILS or the GitHub username to ADMIN_GITHUB_USERS. Register the provider callback at your origin under /api/auth/callback/google or /api/auth/callback/github. Open /admin/, sign in and choose Add passkey. Studio settings control the design, default PDF layout, AI provider/model, Cloudflare and Turnstile. The audit view shows recent login, logout, settings, content revisions, media and database events. Internal jobs appear as system. Raw secrets, prompts and email bodies are excluded from audit detail. Restrict DB access and establish an audit retention policy on the VPS.

**SMTP.** Configure SMTP_HOST, SMTP_PORT, SMTP_FROM, CONTACT_TO, and SMTP_USER/SMTP_PASSWORD as required by the mail provider. Use a verified sender. Port 465 uses TLS and 587 requires STARTTLS. Contact submissions go to CONTACT_TO with Reply-To set to the visitor. Subscribers confirm before receiving blog announcements. Publishing and per-subscriber queue writes commit together. Edits and imports do not resend articles. The worker rechecks publication and subscription state, sends one email per recipient and retries temporary failures up to eight attempts. Inspect the studio queue counts and `docker compose logs mailer`. After correcting an outage, an administrator can requeue exhausted jobs with `docker compose exec db psql -U portfolio -c "UPDATE mail_queue SET attempts=0,due=now() WHERE attempts>=8"`. A crash after SMTP acceptance and before acknowledgment can cause repeat delivery.

**AI and MCP.** Add only the server-side provider keys you use. Set AI_MODEL_PRICES to JSON mapping each approved provider/model to two positive USD prices per million tokens for input and output. Use the highest applicable rates for the selected model, covering any reasoning-token tiers. For the format, `{"openai/YOUR_MODEL_ID":[10,40]}` illustrates the syntax only. Verify live prices before enabling the model. Recreate the web container after environment changes. Select the provider and approved model in Studio and enable paid answers. By default the assistant uses public search. The stateless read-only MCP endpoint is /mcp and advertises search_portfolio via JSON-RPC. Model calls never receive admin records, subscriber data, credentials or unpublished articles. Stream responses from /api/assistant without intermediary buffering.

**Budget.** Defaults allow 3 AI requests per minute and 12 per day per visitor address, plus 25 per day and 150 per calendar month across the site. Before contacting a provider, PostgreSQL reserves a conservative input/output estimate against both USD limits ($0.35/day and $3/month). Each request allows up to 650 question characters and 480 output tokens. Reservations remain consumed after timeouts. Missing model rates, unavailable rate storage and exhausted limits prevent paid calls. Estimates depend on the configured pricing and provider billing semantics. A dedicated provider key and a provider-side hard quota, when available, bound exposure outside this application.

**Cloudflare.** Proxy the DNS record when ready, use Full (strict) TLS, protect the origin with a Tunnel or restricted ingress, and configure an edge request-header rule to overwrite X-Origin-Proof with a random secret matching CF_ORIGIN_TOKEN. Preserve CF-Connecting-IP. The application trusts that address only when proxy mode and the proof both match. TRUST_PROXY_IP is a separate opt-in for an already trusted reverse proxy that overwrites X-Real-IP. Never forward a visitor-supplied proof. Keep admin, API, MCP, newsletter preferences and authenticated routes out of shared cache rules. Public HTML becomes eligible for a 30-second shared cache when enabled. For optional AI verification, configure hostname-bound Turnstile keys and enable the studio toggle. The backend checks Siteverify success, hostname and action before reserving a paid request.

**Discovery and documents.** The website exposes /sitemap.xml, /robots.txt, /feed.xml and /llms.txt. Blog pages include heading links, article structured data, share and breadcrumbs. Visitors can preview three designs and select a one-page résumé or detailed CV in Atlas, Editorial or Classic. PDF content is generated on the VPS and versioned in PostgreSQL, Redis and RustFS. Page counts depend on your content.

## Talking points for an interview

- Walk through a draft becoming a published post. Explain why the publication and outbound jobs share a database transaction, what an unsubscribe cancels, and why SMTP delivery is at least once.
- Demonstrate search with paid AI disabled, then explain retrieval over public documents, the read-only MCP tool, streaming deltas and pre-request budget reservations.
- Change a project and explain how its updated content invalidates a PDF version while unrelated blog edits reuse the existing file.
- Use docs/performance-and-providers.md to benchmark origin response time, browser rendering and upstream model latency separately. Quote production measurements only after running them on the target system.
