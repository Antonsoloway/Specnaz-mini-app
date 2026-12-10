# Protected-read optimization — Worker 1.44.0

## Evidence and limits

Owner reported stale team cards and failing original MAYAK media. These failures
pre-date frontend 0.6.21; that frontend and its cache remain selected.
Cloudflare GraphQL analytics for the observed preceding hour reported 233
`exceededResources`, 614 success and 2 client-disconnected invocations. Aggregate
metrics do not identify a particular route or distinguish all resource causes.
Persisted log query access was denied with the current OAuth scope and WSS tail
connections reset. No claim of a real authenticated failing-request trace is made.

The complete Worker wrapper chain was profiled with a controlled 257-participant
CRM fixture. Actual WebCrypto signatures and outbound reads were counted:

| Request | Before | After |
| --- | --- | --- |
| One MAYAK image | 259 signatures; full legacy directory/history projection | 1 signature; access verdict only |
| Own role | 259 signatures; 2 Telegram reads | 1 signature; 1 current Telegram verdict |
| Public game card | 3 signatures; 2 Telegram reads; admin metrics and award registry enrichment | 1 signature; 1 Telegram read; one canonical binding |
| Admin game card | 3 signatures; 2 Telegram reads; full admin response projection | 1 signature; 1 Telegram read; cached authoritative private binding |

These are operation counts, not production latency promises. Avatar and team-photo
allowlist readers also bypass legacy identity/history construction. Avatar source
lookups now reuse the existing raw snapshot cache instead of fetching and decoding
the same CRM again. Normal snapshots still provide their complete public contract.

## Access and data contracts

* The external guard always verifies the signed session and current chat membership.
* Nested read helpers reuse only that exact Request/env/token/secret/chat proof.
  A new external invocation (even reusing a Request in a test) starts a fresh check.
* Only concurrently pending membership probes for the same bot/chat/user coalesce.
  No positive/negative membership result is cached after completion.
* Current CRM membership is still required before protected file delivery.
* Public game cards preserve inactive/empty-team visibility. Admin bindings still
  come from the existing cached private admin snapshot. Game, exact name and ID
  remain server-owned; duplicate identities fail closed. RM and RK remain isolated.
* Cached game data never bypasses a new access/binding check. Owner-only metrics
  still require a currently verified admin with the immutable owner Telegram ID.
* MAYAK/playlist asset allowlists, MIME/range behavior and streamed bodies remain.
  No public media copies or file/body buffering cache is introduced.
* No quota/timeout/account-plan, credential, namespace or migration change.

## Verification

375 application contracts PASS, including 12 complete-pipeline cost/security
checks. Workerd fixture PASS for six protected assets, own role, both card modes,
private-binding read count, cached game reuse, origin/token/exit/demotion denial
and health 1.44.0. The existing battle-base workerd check also runs against the new
bundle. Both workerd checks use controlled outbound services, not real signed
production sessions. Full CI and deployed version/readback are required before
claiming production completion. Follow-up production metrics must be assessed
with request counts and observation windows, not a zero-error count alone.


## 10.12.2026 — Worker 1.44 PUBLISHED and verified

PR #121 merged as ab66ebd1c4df09457b4ce0472bc15ad022bf9b32. All three main workflows (contracts 48582264902, Sosiska 48582265024, Pages 48582265086) completed SUCCESS. Wrangler deployment completed 2026-12-10 18:36:50 MSK, version 4aa4edbe-ca94-40aa-b40c-57586f3298b7, confirmed at 100% by Cloudflare deployment ecfeac7c-69ae-49fc-8c91-443abec829af. Browser readback through production relay /health returns version 1.44.0 and protectedReads=request-scoped-auth+direct-team-binding-v1. Frontend cached startup remains 0.6.21.

375 application contracts and complete CI PASS. Additional controlled benchmark with 257 fictional participants and 433 fictional history rows: MAYAK image / own-role signatures reduced from 692 each to 1 each; this is measured operation count, not a production latency claim. Initial postdeployment analytics since 15:36:51 UTC contains only 3 successful invocations, 0 errors; this small sample does not establish authenticated team/media recovery. Real signed Telegram-account acceptance remains unverified. No access weakening, data mutation, plan/limit/timeout change.

