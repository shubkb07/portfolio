# Portfolio performance and AI integration notes

## Choosing the VPS stack

Keep public rendering and the admin studio in Next.js. PostgreSQL stores the editable portfolio, publication revision, credential records and media metadata. Redis can absorb repeated content reads and enforce short-lived rate windows. RustFS is the S3-compatible service for binary assets. Moving the web server to Rust would leave image downloads, network distance, storage latency and upstream model generation in the request path. A faster handler would improve only the part of latency spent inside that handler.

The public route currently reads the published content on the server and the cache lasts five minutes. Each cold read retrieves the portfolio's JSON document. As the blog grows, measure the document size, SQL time, HTML bytes and SSR cost together. Split posts into indexed rows and select only the fields for the current route if that read or the resulting payload becomes expensive. A Redis content hit still requires HTML rendering. A warm browser, service worker or CDN cache can produce a different result from a warm Redis cache. [Next.js self-hosting](https://nextjs.org/docs/app/guides/self-hosting) · [PostgreSQL query plans](https://www.postgresql.org/docs/17/using-explain.html)

Consider a Rust service for a measured CPU-heavy job such as bulk media transformation. Compare it with the existing native media tooling and a Node worker using identical inputs, output quality, CPU limits and concurrency. Include serialization, queue wait and process memory in the comparison. PostgreSQL already serves relational queries in a separate native process. A Rust database client still performs those queries on PostgreSQL. Record a measured latency or resource improvement before accepting the added runtime and release pipeline.

## Benchmark on staging

1. Publish representative content on a staging VPS. Record the application commit, image versions, instance size, region, dataset size, proxy settings and tester location. Warm the production build and use its actual HTTPS origin. Keep the duration and concurrency fixed between builds.
2. Measure the homepage, project index, an individual case study, blog index, one published article and résumé separately. For an origin baseline, run the following command from the VPS after setting the local web port. It reports status, response body bytes, time to first byte and total time in seconds.

   ```sh
   PORTFOLIO_ORIGIN=http://127.0.0.1:3000
   for route in / /projects/ /blog/ /resume/; do
     curl --silent --show-error --output /dev/null --compressed \
       --write-out "$route %{http_code} %{size_download} %{time_starttransfer} %{time_total}\n" \
       "$PORTFOLIO_ORIGIN$route"
   done
   ```

3. Record the first request after the content-cache TTL expires and the immediately following request. Confirm actual cache activity with Redis hit/miss counters during an isolated staging run. Record application startup separately. Run the same requests through HTTPS from a second machine, without cookies, and record redirect count and the actual cache headers.
4. From a separate machine, use a fixed load tool and repeat three runs per path and concurrency. Example with ApacheBench installed and the staging host set in the shell. Use the smallest load first.

   ```sh
   for clients in 1 5 15; do
     ab -k -n 150 -c "$clients" "$STAGING_ORIGIN/projects/"
   done
   ```

   Save throughput, p50, p95, non-2xx and failed counts. Capture container CPU and memory using `docker stats` over the run. Inspect slow SQL with `EXPLAIN (ANALYZE, BUFFERS)` on staging read queries. Confirm the returned title and project count separately so a fast error page cannot pass.
5. In a clean browser profile, run at least three mobile Lighthouse navigations per route under the same throttling profile. Record median LCP, CLS, JS transfer and TBT. Test keyboard navigation, the first interaction after load, reduced motion, and an offline revisit separately. Evaluate field INP once interaction traffic exists. The “good” field thresholds are LCP ≤ 2.5 seconds, INP ≤ 200 ms and CLS ≤ 0.1 at the 75th percentile. [Core Web Vitals](https://web.dev/articles/vitals)
6. For AI, use identical prompts and a fixed output cap. Record time to first visible text and completion separately from page speed. Run streaming error and cancellation tests against fixtures. Live tests incur the account's configured provider charges.

## Provider adapters

The shipped adapters use OpenAI Chat Completions and Gemini’s OpenAI-compatible endpoint. The table also documents native alternatives. These reference contracts describe text-generation endpoints and acceptance checks. Check the deployed adapter and selected model before enabling live requests. Model names, account availability, pricing and optional arguments can change independently.

| Provider | HTTPS POST endpoint | Request and display text |
| --- | --- | --- |
| OpenAI | `https://api.openai.com/v1/responses` | Bearer key, `input`, `stream: true`. Read `delta` on `response.output_text.delta` events. Check completed, failed and incomplete events. [Streaming guide](https://developers.openai.com/api/docs/guides/streaming-responses) |
| Anthropic | `https://api.anthropic.com/v1/messages` | Send `x-api-key`, `anthropic-version`, `messages`, `max_tokens` and `stream: true`. Read `delta.text` for `content_block_delta` with `text_delta`. Honor `error` even after a successful HTTP status. [Messages](https://platform.claude.com/docs/en/api/messages/create) · [Streaming](https://platform.claude.com/docs/en/build-with-claude/streaming) |
| Groq | `https://api.groq.com/openai/v1/chat/completions` | Bearer key, `messages`, `stream: true`. Read `choices[0].delta.content` from SSE data frames. [Text generation](https://console.groq.com/docs/text-chat) |
| xAI | `https://api.x.ai/v1/responses` | Bearer key, `input`, `stream: true`. The Responses API emits typed text deltas. Existing Chat Completions adapters use `/v1/chat/completions` and `choices[].delta.content`. xAI labels that endpoint deprecated. [Streaming](https://docs.grok.com/developers/model-capabilities/text/streaming) · [Migration notice](https://docs.grok.com/developers/model-capabilities/legacy/chat-completions) |
| DeepSeek | `https://api.deepseek.com/chat/completions` | Bearer key, `messages`, `stream: true`. Show `choices[].delta.content`. Keep reasoning fields separate from the public response. The stream ends with `[DONE]`. [Chat Completions](https://api-docs.deepseek.com/api/create-chat-completion/) |
| Gemini | `https://generativelanguage.googleapis.com/v1beta/models/{model}:streamGenerateContent?alt=sse` | Send `x-goog-api-key` and `contents[].parts[].text`. Inspect candidate parts for displayable text and check finish reasons and blocked prompts. [GenerateContent API](https://ai.google.dev/api/generate-content) |

OpenAI-compatible Chat Completions also works with selected OpenAI models at `https://api.openai.com/v1/chat/completions`. The Responses and Chat Completions formats use different input fields, token-limit fields and output event shapes. [OpenAI Chat Completions streaming](https://developers.openai.com/api/reference/resources/chat/subresources/completions/streaming-events)

An SSE parser should buffer bytes across packets, decode UTF-8 incrementally, and dispatch complete events separated by blank lines. The HTTP transport can split a character or JSON record across reads. Test empty choices, an unexpected event, provider errors during the stream, timeout, cancellation and final usage without any text. Disable reverse-proxy buffering for the streaming route. Keep API credentials in the server environment.

## Cost controls

Provider request and token quotas control throughput. A financial budget needs separate accounting. Treat a provider's billing alert as a notification. OpenAI documents separate alert thresholds and hard spend controls. Google Cloud billing budgets send notifications and allow automation. Check the account settings before choosing a production policy. [OpenAI spend controls](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform) · [Cloud Billing budgets](https://docs.cloud.google.com/billing/docs/how-to/budgets)

For a strict application budget, reserve a conservative per-request charge against a durable monthly limit before contacting a model. Use an atomic condition on the remaining amount so simultaneous requests cannot overspend it. Include input, maximum billable output, applicable reasoning or tool charges, and any permitted retries. Reject models with unknown prices when operating under a hard monetary cap. Reconcile against provider-reported usage and retain the reservation for an ambiguous timeout until usage is known. Use a deployment-specific provider key to isolate charges from other software. Record the rate-card date and pricing currency. A per-request output cap alone places no limit on monthly cost. Where only a request cap exists, report it as a request cap.

## MCP and model generation

MCP lets a client discover and invoke tools. Chat generation uses the provider APIs above. For an MCP server exposing portfolio search, scope results to public, published records. Keep publishing and configuration operations behind separately authorized owner-only tools if they are ever exposed. Store provider keys on the server. Never forward OAuth tokens issued for a different resource. A desktop client can launch a local server over stdio. A hosted integration can use Streamable HTTP with JSON-RPC and protocol negotiation. Validate the HTTP Origin when present and apply the authentication policy appropriate to the resource. [MCP transports](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) · [MCP authorization](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization)

Use an MCP client to initialize a session, negotiate a supported protocol version, list tools, call a public lookup with a known term, then query a draft-only term and verify it yields no private data. For a protected endpoint, check rejection of missing credentials, an incorrect audience and insufficient scope. Record the client's name and version alongside the negotiated protocol version.

## Local render check

On this build, 50 warmed Node renders of the homepage component with the supplied profile produced a median of 3.01 ms and a p95 of 5.59 ms after ten warmups. The private preview homepage HTML occupied 12,955 bytes before transport compression and 3,899 bytes with gzip. This exercise covers component rendering and HTML weight. It excludes HTTP, database/cache lookups, external assets, browser paint, SMTP and model-provider latency. Production measurements on the deployment host are still needed. The terrain illustration is a separately cacheable asset.
