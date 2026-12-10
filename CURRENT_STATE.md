Warning: truncated output (original token count: 35887)
Total output lines: 1333

## 10.12.2026 — Worker 1.44 PUBLISHED and verified

PR #121 merged as ab66ebd1c4df09457b4ce0472bc15ad022bf9b32. All three main workflows (contracts 48582264902, Sosiska 48582265024, Pages 48582265086) completed SUCCESS. Wrangler deployment completed 2026-12-10 18:36:50 MSK, version 4aa4edbe-ca94-40aa-b40c-57586f3298b7, confirmed at 100% by Cloudflare deployment ecfeac7c-69ae-49fc-8c91-443abec829af. Browser readback through production relay /health returns version 1.44.0 and protectedReads=request-scoped-auth+direct-team-binding-v1. Frontend cached startup remains 0.6.21.

375 application contracts and complete CI PASS. Additional controlled benchmark with 257 fictional participants and 433 fictional history rows: MAYAK image / own-role signatures reduced from 692 each to 1 each; this is measured operation count, not a production latency claim. Initial postdeployment analytics since 15:36:51 UTC contains only 3 successful invocations, 0 errors; this small sample does not establish authenticated team/media recovery. Real signed Telegram-account acceptance remains unverified. No access weakening, data mutation, plan/limit/timeout change.

## 10.12.2026 — Worker 1.44 candidate preparation (historical)

Owner requested identifying expensive Worker requests and optimizing them. Complete-chain profiling with 257 fixture participants reproduced 259 WebCrypto signatures for one original MAYAK asset and for own-role lookup. Public/admin game-card authorization additionally built complete enriched CRM responses. Candidate removes that work from small protected reads, reuses exact-request checks, coalesces only currently pending membership probes, preserves fresh per-invocation access/role decisions and canonical RM/RK bindings. Frontend/cache stays 0.6.21. See docs/WORKER_PROTECTED_READ_OPTIMIZATION_20261210.md for measured operation counts and limits of evidence.

Worker target: src/entry-v1440.js, health 1.44.0 / protectedReads=request-scoped-auth+direct-team-binding-v1. No credential/binding/namespace/migration/plan/timeout changes. 375 app contracts PASS; protected-read workerd fixture PASS. Full CI/deployment/readback pending. Real signed production-account acceptance is not yet claimed.

## 10.12.2026 — Restore v0.6.21; failures PRE-DATE this release

Owner explicitly clarified that live team/media failures already existed before the cached-startup update. The attempted rollback was an incorrect mitigation assumption. Restore the reviewed v0.6.21 application source (release tree from 652fb26), retaining incident history. Do not remove caching or roll back the frontend again on this evidence.

Confirmed backend evidence: Cloudflare aggregate analytics over the preceding hour reported 233 exceededResources invocations, 614 success and 2 clientDisconnected. This does not yet identify the exact failing route or prove CPU versus another resource limit. CRM snapshot is fresh (14:23:31 UTC). Real signed-account team/media requests remain the investigation target; fixture API responses and public static asset checks cannot prove those upstream reads. No speculative backend/security change has been made.

## 10.12.2026 — v0.6.21 incident: rollback to v0.6.20

Owner reported failed live team refreshes (saved game data dated 16 November) and all original MAYAK protected media failing after the v0.6.21 release. The 363 contract tests and public-asset/fixture browser tests did not validate these real authenticated upstream reads. Do not treat those earlier checks as proof of real account functionality.

Mitigation: restore the entire application/test/workflow source tree to ada86c2 (the pre-v0.6.21 v0.6.20 baseline), preserving this incident documentation. MAYAK 2 achievements/project code from that baseline remain. This rolls back cached-startup/deferred-loading changes; it does not claim to repair a confirmed backend root cause. Production deployment and owner acceptance must be checked. CRM source snapshot is fresh: 2026-12-10T14:23:31.169Z. Private original project media exists. Cloudflare script bindings are present; worker observability is enabled. Direct PC network probes time out, live-tail connection resets, and the current OAuth token receives 403 from persisted-observability query API, so no real failing request status/root cause is confirmed. Do not weaken access checks or publish another speculative backend change.

## 10.12.2026 — v0.6.21 PUBLISHED: cached startup

Owner requested complete browser verification and publication. Release source: PR #120, perf/startup-cache-v0621, based on main ada86c2. Both permanent entrypoints preserve Telegram query/hash and select app-v0621.html. Dedicated changelog-v0621.js is loaded; version-v0614 respects an already declared current changelog instead of dynamically overwriting it with 0.6.1.

Fresh Telegram /auth approval remains mandatory. Only then restore the public CRM snapshot from a 24-hour local cache scoped to API + verified user + role + memberships. No session credential or admin-data response is stored. Scope mismatch/corrupt/expired/unavailable storage degrades safely; 401/403 closes access and purges the snapshot. Offline refresh preserves saved content. Compare the last raw server payload, not client-decorated snapshot objects. Equal data retains card/DOM identity. Changed directories preserve search/focus/scroll; detail/project/admin routes keep their local state and read the refreshed snapshot on their next navigation. The own profile updates only when snapshot data changed. All active snapshot wrappers forward forced reload arguments. Ordered deferred scripts download concurrently; MAYAK images are preloaded. Confirmed admin controls survive transient probes, while explicit revocation removes them.

Validation: 363 application contracts PASS locally, including 5 focused cache tests. Complete app browser scenarios PASS on Windows Chromium: normal/slow admin, member, denial; 320/390/768 layouts; cold/warm startup with the network response held; unchanged DOM; background changes/search; offline retention; access denial/cache purge; home, own profile, teams, specnaz menu/heroes/history, guide, both project pages, participant list/back, version history. Requested local assets exist. Original project leaderboard images decode. MAYAK2 browser verifies decoded images, rendered gold pixels, transparent corners/holes, badge ordering and profile/back restoration. Full runtime/browser CI PASS. PR #120 merged as 652fb2656fa341ef0762fc6fe132bb5df1d7c04e. GitHub Pages publish run 48564274413 completed successfully. Production readback: 165/165 entrypoint, JS, CSS and image/media assets match the reviewed bytes. Complete browser suite repeated against the published assets at 320/390/768 PASS, using synthetic intercepted API responses; no real signed Telegram-account acceptance is claimed. Direct browser opening outside Telegram correctly shows version 0.6.21 and rejects missing Telegram initData. Release code/assets are unchanged by this documentation checkpoint.

## 10.12.2026 — MAYAK 2 participant achievements prepared, NOT published

User requested a MAYAK 2 achievement below the other achievements, and one shared participants page reached from the project page and each award. Owner subsequently limited eligibility to current chat members. Private roster reconciliation: 80 unique supplied Telegram IDs; 76 live admin-base records marked in chat, 2 left, 1 unknown membership, 1 missing from CRM. Only the confirmed 76 are selected in the private candidate; all prior award codes are preserved. No live award registry write has been made.

Frontend v0.6.20 is prepared locally: independent mayak2 registry flag, vertical badge reconciliation that preserves MAYAK 1/admin/rank and removes stale badges, project participants button/count, shared list route, original-profile card rendering, correct back restoration. Registry remains the private achievements.json source; no roster personal data is embedded in public frontend.

The exact capsule was recovered from the previously saved source image. Its RGB pixels are unchanged; only the connected navy exterior is transparent. The separate project emblem remains unchanged.

Private candidate/evidence scripts are in O:/chat gpt/Codex/temp/mayak2-awards-20261210 and the dated roster/reconciliation/eligibility files. Re-read membership and fresh private registry before final activation; never grant by name or include unknown/left records. After image receipt: prepare exact plate, run real visual stack/image tests at 320/390/768, complete CI, publish frontend, then merge only the verified recipient award delta into the latest private registry and verify authenticated runtime projection.

## 10.12.2026 — MAYAK 2 transparent emblem correction

Owner compared the first MAYAK transparent emblem with the second project's blue square. The prior crop retained the original navy matte, and CSS added the same navy background. Remove both: ship a separate RGBA PNG with deterministic gold/blue alpha extraction and no resampling/redraw; opaque gold source pixels are unchanged. Blue field and internal holes are transparent, as are all four corners. Remove CSS navy backgrounds and image corner rounding, and apply the same soft gold drop shadow as the original MAYAK.

Cache key: 20261210-mayak2-alpha1. Browser acceptance now checks decoded/painted gold, transparent image corners and holes, transparent CSS background, both project routes/back and 320/390/768 layouts. No participant awards or backend/data changes. Deployment/readback pending.

## 10.12.2026 — MAYAK 2 icon visibility hotfix

Owner's Telegram screenshot showed the navy icon square without the gold emblem. The prior check asserted only SVG element attachment and did not verify decoded/painted raster content. Replace the SVG image reference with a normal img using a lossless 288x242 PNG crop of the same source (966,268,1254,510), with no resampling or generated artwork. Pixel equality against the original crop is verified. Bump active module/style and launch cache keys to 20261210-mayak2-png1.

Browser coverage now requires img.decode(), naturalWidth=288, and more than 8% visible gold pixels in the element screenshot, plus navigation/layout at 320/390/768. Deployment and live readback are pending until the hotfix pipeline completes. No backend/data/award changes.

## 10.12.2026 — Project «МАЯК 2», release v0.6.19 candidate

Adds a separate Projects card and empty detail page for «МАЯК 2», 23 ноября — 7 декабря 2026. Materials and participant achievements are intentionally not populated yet. The original «МАЯК» page/media remain intact.

The icon uses the owner's original PNG byte-for-byte, displayed through a clipped SVG viewport (966,268,288,242). This preserves the lighthouse, three people, hands and dove exactly and excludes the hand-drawn white annotation and left badge. A generated extraction was rejected because it changed details; it is not shipped. SHA-256 integrity is covered by the project regression.

New app-v0619.html retains every previous JS/CSS module, adds the new stylesheet/changelog, and updates both launch redirects/cache keys while preserving Telegram query/hash. Scope is static frontend only: no Worker/GAS/D1/CRM or achievement writes.

Validation: all 356 application checks pass locally and in GitHub CI. The browser check passes at 320/390/768: both project cards, empty detail, no old-media requests, back navigation and no horizontal overflow. Pixel inspection confirms no white annotation in the final viewport. The owner explicitly authorized GitHub publication and deployment on 10 December; PR #116 tracks release. Deployment receipt remains pending until Pages succeeds. Rollback: restore app.html/index.html from cbea6b8; v0.6.18 and its assets remain available.

## 08.11.2026 — Sosiska departed-player profiles, release v0.6.17 (PR candidate)

The main branch advanced while this feature was being prepared: v0.6.16 is already the published Mayak compatibility release. The Sosiska profile feature is therefore prepared as v0.6.17; no existing release number or module is overwritten.

Prepared app-v0617.html and changelog-v0617.js from the current main v0.6.16 entrypoint, preserving the Mayak compatibility loader, admin battle base v0.6.15, Telegram launch routing and all current modules. Both app.html and index.html now target v0.6.17 with a unique releaseBuild cache key. Only the Sosiska JS/CSS cache keys are advanced for this feature. The v0.6.16 Mayak changelog remains loaded before v0.6.17 Sosiska notes.

The feature implementation and browser acceptance remain unchanged: departed-member row opens the exact RM/RK native player profile, displays verified current team/no-team/unknown state, and navigates to the current team roster. RM/RK identities and statistics stay isolated. Browsing does not create monitoring or captures.

Local validation before integration: 206/206 Sosiska/RK/battle-base Node tests; 32/32 admin transport/cache/media tests; 15/15 team-navigation tests; Edge acceptance at 320/390/768; Workerd battle-base and Sosiska fixtures; static asset audit 153/153. After integration with main, rerun the full CI-equivalent suite and asset audit.

Not published. This is a PR candidate only; no Worker, GAS, D1, secrets, or live deployment changes.

## 07.11.2026 — v0.6.16 «МАЯК» — production published

Root cause: `project-mayak-v061.js` returned unless `window.__ROYAL_BUILD__`
was exactly `0.6.1`. On app build `0.6.15` the file loaded but exited before
registering `window.RoyalMayak`; the project route, participant badge and
project media loader therefore never became available.

Fix: the module now accepts patch builds `0.6.1+` inside the compatible
`0.6.x` line, while leaving `0.6.0` and `0.7.x+` disabled. Added
`app-v0616.html` and `changelog-v0616.js`; permanent `app.html` and
`index.html` redirects now target v0.6.16 and preserve Telegram launch
query/hash. The v0.6.15 admin battle-base modules and release history remain
in the new entrypoint.

Production: PR #97 merged as `5f4b90a3668fbda7cd0c068b0cdbe938373e7611`.
PR CI run `42385596809`, main CI run `42385762236`, and Pages deployment
`42385761561` completed successfully. Local curated suite 205/205,
admin regressions 32/32, navigation 15/15 and Mayak compatibility 5/5 PASS.
Live Pages returned HTTP 200 for both redirects, v0.6.16 entrypoint, Mayak
module and changelog. The fetched production module was evaluated against
build 0.6.16 and registered `window.RoyalMayak` with project/participant
entrypoints. Mini App Worker remains v1.43.0; the protected media route still
returns 401 without a session. No Worker, Apps Script, CRM data or media
storage was changed. The four source media files remain in
`royal-crm-data/media/projects/mayak`.

Remaining owner acceptance: open the app in Telegram with a valid session and
confirm the two rating images, song, video and participant list render/play.
This release session did not have an authenticated Telegram WebView, so
end-to-end authenticated media playback is not claimed.

## 06.11.2026 — v0.6.15 «База битв» — production опубликован

Добавлен админский раздел Royal CRM Mini App. Новый entrypoint app-v0615.html; app.html и index.html направляют на него, сохраняя Telegram query/hash. Кнопка «База битв» скрыта для не-админов; app.js и сервер повторно проверяют права. Worker main подготовлен на src/entry-v1430.js: GET /admin-battle-base и GET /verify-admin-session. Gateway добавляет GET /api/internal/competition-index и KV индекс из существующих competition_* таблиц D1.

Доступ: Mini App проверяет подписанную сессию и актуальный Telegram admin status; Gateway повторно проверяет ту же сессию через /verify-admin-session. Общий админский индекс исключает owner-epic-archive-v1 и owner-only Sosiska payloads. D1 остаётся единственным источником истины; Google Sheets-копия не создаётся. Успешная запись новой битвы помечает индекс dirty. Gateway KV TTL 60 минут, минимальный интервал перестроения 30 минут, Mini App cache 5 минут, stale fallback до 7 дней. Поиск и ввод фильтров не обращаются к D1.

Фильтры: название команды/соперника и варианты чтения, RM/RK, битва/турнир, итог/промежуточный результат, статус распознавания, дата публикации Telegram с/по, минимальные очки команды. Карточка показывает строки команд, места/очки, автора, подпись, тему и исходную ссылку. Неизвестная дата самой битвы не угадывается.

Аудит D1 на 06.11: всего 2 916 экранов, 11 484 строк команд, 2 933 источника, 21 связь с темами. Реальная read-only сборка индекса 06.11 прочитала 28 144 D1 rows и вернула 2 776 экранов (2 684 parsed, 92 review), 11 435 командных строк, JSON 7 092 492 байта, 0 epic и 0 malformed. Проверочный поиск нашёл 42 совпадения JoyBand и 4 AVENGERS. При максимальном refresh раз в 30 минут верхняя оценка около 1,35 млн rows/day, до учёта остальных D1 потребителей.

Целевые проверки: Mini App curated Sosiska/release suite 200/200 PASS; battle-base API 6/6 PASS; Gateway index/session/cache tests 5/5 PASS; workerd admin/CORS/search checks 8 PASS; Wrangler dry-run обоих Workers PASS. Полный legacy node --test всего репозитория содержит старые несвязанные сбои других подсистем; релизная curated suite зелёная. Production опубликован 06.11.2026. Mini App Worker v1.43.0 deployed: /health подтвердил version=1.43.0 и adminBattleBase=admin-only-cached-d1-index-v1. Gateway Worker deployed, version ID d14f5da0-b84d-4ab0-8bd6-9ee9ac2aebd0; /health подтвердил competitionIndexApi=private-kv-cache-v1 и сохранённый mediaEnrichment/queues. Gateway /api/internal/competition-index без сессии возвращает 401 SESSION_MISSING, с неподписанным bearer — 401 ADMIN_REQUIRED после callback проверки; Mini App /admin-battle-base без сессии возвращает 401, с неподписанным bearer — 401 SESSION_INVALID. GitHub Pages уже отдаёт app-v0615.html с кнопкой data-admin-only= battle-base и новыми JS/CSS. Остаётся живая приёмка из Telegram под действующей admin-сессией: первое открытие/поиск построит KV индекс из D1; последующие поиски будут работать по кэшу.

## 19.10.2026 — v0.6.13 team visibility/activity published

Cause: the public visibility policy returned early unless the build was exactly0.6.1, so releases0.6.2+ skipped it. The previous0.6.12 regression fixture omitted the real visibility module; that coverage gap is corrected. Visibility is now version-independent, reconciles counters with the same current-roster helper used by cards, runs on snapshot arrival and synchronously before public-list rendering, and hides inactive/empty teams. Paused teams with current members remain. Admin data/list/rankings remain complete.

The authenticated snapshot now reads a bounded cached private CRM projection and returns only authoritative team F specnaz total, distinct scored-member count, I activityBase and J activityOutside. No private participant/editor/journal or agent event/help payload is exposed. Public response counters are recomputed from authorized current participant memberships, inactive/empty teams are removed on the server too, and stats/hash/ETag reflect the resulting public projection. The cache deduplicates reads, isolates repository/path/credentials, bounds response-body time and uses at most10-minute stale aggregate fallback on transient errors. Positive totals retain the prior scored-member tie breaker; zero totals use base activity then outside activity, preserving source order on complete ties. Shared logic covers public/active directories and the admin F ranking. No Apps Script/Sheet source changes. Health marker teamDirectory=crm-aggregates-v1 identifies the required Worker rollout. Published PR85:source58bea81fd4ebf9edf430515f5f18ebfe939ff68a/tree20ce0941c84cd3481d5ad0380b6a6ebb66f03102, mergeff9329a26b11dc47d3bd152278fdc6d0fd21ea83. Local211 Node/asset/admin tests and Edge scenarios at320/390/768 PASS. Both complete source CI39264988163/39264993004 PASS including211 checks, real workerd signed-session/public-projection/private-field isolation and all browser regressions. Pages39265374209 PASS; all7 live release artifacts byte-match reviewed source. Workers Buildb6bc2e35-5790-4673-8982-7fdaee7b52cb SUCCESS. Cloud-browser live health shows teamDirectory=crm-aggregates-v1 and unauthenticated /snapshot returns SESSION_MISSING. Main CI39265373558 pending at this checkpoint. Native Telegram acceptance remains unverified.

## 19.10.2026 — v0.6.12 team ordering published

The public team list previously retained snapshot source order; the private F ranking used alphabetical ties. A shared game-scoped sorter now orders the public directory and active-team directory by summed current CRM member specnaz points, then by distinct members with positive points. The private «Общий спецназ» ranking retains authoritative Команды!F and uses the same member-count tie breaker from private participants. Repeated slots/IDs do not inflate member counts; zero-point members do not improve ties. Exact CRM name + canonical game identity preserves symbols and RM/RK separation; sorting is local, recomputed on render, and restores the original snapshot array. Current public sums were compared with every corresponding private F value:112/112 match. Search/game filters, raw routing and inactive visibility policy remain intact. No Worker or Apps Script changes. Added v0.6.12 entrypoint/history, launch redirects preserving query/hash, version guard reading entrypoint build, and cache revisions. Validation:205 Node/asset/admin checks PASS, plus native team rendering/search/RM filtering/detail return/active teams/private F ranking/fresh score updates in Chromium-based Edge at320/390/768 PASS. Local source34a2ae7 validated. Explicit user authorization received19.10.2026. Published via PR84, source805e02452163316f6fab8d626acec80719eec436/tree266f889ed33831d47836b66d276f553974e16c20, merged2b258e6e9ab52067f99ac98b219337fd0d4e903e. Both source CI39262130967/39262137172 PASS:205 Node/asset/admin tests, workerd/cold-start/isolation and all browser checks. Pages39262439711 PASS. All8 live release files byte-match reviewed source. Main CI39262440479 also PASS. Native Telegram acceptance remains unverified.

## 19.10.2026 — v0.6.11 owner-only metrics published

Owner requested events/brackets/help available only to his account. Current CRM snapshot confirms Антон @AnSoloway Telegram1456874273. Server authorizes immutable verified Telegram ID, not username or admin role. RM/RK event routes reject others before upstream calls; recursive structured projection removes help/event data from raw teams, profiles, history, deltas, cached linked-card responses and exports. Basic analysis uses separate DO namespaces and removes restricted inputs before every AI stage and full-period calculations, keeping old owner reports inaccessible by job ID. Full signed exports additionally require owner session; legacy/basic links project paged records. Frontend defaults closed, binds capability to session, omits controls/labels/calendars and help-based activity. Owner full data and shared monitoring storage retained; no CRM rename or data deletion. Published PR83 merge5cc23ae341806e8583b9c21ba5c44db4ce98f29f, reviewed source729fa48a7709697d7c25fe058e014b4255727b55/tree f47173f814969ebe22ff06c10f98249546f48d32. Source CI39252121235 PASS:168 Node/asset tests,32 admin tests, signed-session workerd/cold-start isolation and full browser suite incl. owner/basic RM/RK views. Worker deployed from identical reviewed tree as e69f75cb-8aba-4d85-903d-a891ee6fd5b1; all18 bindings/secrets preserved. Live health200, unauthenticated agent401, authenticated-export CORS preflight204. Pages39252452947 PASS; all6 public release artifacts byte-match. Main CI39252452860 browser stage pending at checkpoint. Native Telegram owner acceptance remains unverified.

## 19.10.2026 — v0.6.10 published: native RK server emblem IDs

Owner report НА АЗАРТЕ ID4150799287, TeamLogo140 should be Russia exposed incorrect screenshot-order indexing. Extracted TeamLogoCatalog from original RK33931 APK bundle (SHA256 0f44b2c4b125424c0c2845a37570bbd0631d739f3059e0fdaa7c561da31dd9fc); native GetLogoById at0x264d208 directly indexes configsArray. Menu visualOrder differs:0–123 unchanged, server124–179 map to screenshots128–183, server180–183 to screenshots124–127. Reindexed60 assets/catalog/emoji, retained184 entries, bumped asset cache key. No team-specific override and no CRM rename. Added exhaustive native mapping/image hashes and anchors Russia140, Denmark136, Mexico144, Turkey155, Kuwait179 and additions180–183. PR82 merged as4d4c5c2d25caa7324538227fd32cf7a543cd8e9e; reviewed source5b421449332b31e90f45d57018bbdc426b9a1b25 (treee0d4bfd57627c69db7064ebe16bd4679c1b5d2ca matches local tested source). CI39223695423 PASS:154 Node/asset tests,32 admin tests, workerd/isolation and complete browser regressions. Pages39223975437 build/deploy/report PASS. All67 public artifacts byte-match reviewed source, including all60 remapped WebP images. Main CI39223975734 still pending at documentation time. Existing CRM names/manual prefixes are deliberately preserved, newly bound names use corrected emojis. No Worker/Apps Script source change. Telegram owner acceptance remains unverified.

## 18.10.2026 — v0.6.9 published: RK emblems replace emoji across CRM surfaces

Owner reported missing RK icon replacement in directory rows. Shared visible-only CRM decorator now supports both games, game-scoped logo cache, public/admin lists, membership links, profiles and rankings. Original names/routes stay intact; loaded images alone suppress prefixes. Unlink/access revocation removes stale images. PR81 merged as a8fc2d78244aee5ddd662d28f81f4b9093caa8da, reviewed source69884840b5e25ad12611266ff907436f1168625c. Source CI39163164235 PASS (153 Node/asset,32 admin, workerd/isolation and all browser checks). RK browser checks include full app CSS at320/390/768, public directory, admin list/ranking, participant/profile links, same-ID RM/RK isolation, visibility gating, max2requests, raw routing identity, broken-image fallback, unlink and revocation. Pages39163459083 build/deploy/report PASS; all seven public release files byte-match reviewed source. Main CI39163458904 pending at documentation time. Apps Script/Worker source unchanged. Telegram owner acceptance remains unverified.

## 18.10.2026 — v0.6.8 published: emblem then name, RK emoji parity

Owner rejected the title above the emblem. Both RM/RK now put the emblem first and the full title to its right in the same row. Places/stars follow below; help remains hidden. Browser regression checks both games, title geometry and complete one-line names at320/390/768. Recovered RM rules from PR57/58/59 and prior conversation: no separator, retain manual emoji/internal spaces, Save required, suppress prefix only beside a loaded emblem. Applied to the independent 184-ID RK catalogue, picker and existing linked editor with the same race/draft guards. Browser checks include actual save payload and image success/error fallback. PR80 merged as d61909270392a0e42de7ba87fe6cc8ca1b63b35c; reviewed source6e4030b. Both source CI39161978169/39161981645 PASS (153 Node/asset tests,32 admin tests, workerd/isolation and complete browser regressions). Pages39162139242 PASS; eight public files byte-match reviewed source, including entrypoint and both changed RK emblem modules. Main CI39162139307 still running at documentation time. No Apps Script/Worker source changes. Telegram owner acceptance remains to be confirmed.

## 18.10.2026 — v0.6.7 published: no help, complete one-line titles

Owner confirmed the RK linked card works. Team cards now hide weekly team help and leader/co-leader help in both RM/RK. Player rows contain crowns/cups and level. Complete names render on a full-width single line, measured to fit by font size without truncation or ellipsis. Raw CRM text stays intact; fit runs after render/width/font/emblem changes, and disconnected card observers are released. Owner examples MICKEY KINGDOM and FGHBBBJNCDTHBCF plus20 wide characters pass at320/390/768 under complete app CSS. PR79 mergedc7b73a83cd3d12702d21de101f2f2c8b3db14863. Source CI39160679353/39160677135 PASS (152Node,32admin,workerd/isolation/all browser checks), Pages39160862987 PASS. Seven public files match reviewed source. Main CI39160863033: in_progress at documentation time. Apps Script/Worker source and observation/profile/history data unchanged.

## 18.10.2026 — v0.6.6 RK team links published

Owner confirmed RK player statistics after signed-int64 agent fix 982241a (Specnaz-ai#121). Mini App v0.6.6 is now live: RM/RK game-scoped picker/filters, text gameTeamId persistence, separate agents/credentials/caches, RK native Score/cups/emblem/conditions, leader then current co-leaders (max four), original screenshot and CRM membership retained. PR78 merged as 1168b4e3b111faeb81eba1ee49bb8c63167eabb0. 152 Sosiska/asset tests, 32 admin tests, workerd/isolation and all browser regressions PASS; main CI39158906368, Pages39158906442 and Workers Builds58f02fe7-a7bf-4038-a032-a0418759953a PASS. Existing Apps Script deployment updated to version123 after fresh two-file baseline verification; full live mirror synced as67b9c2a. Worker manually published as ea2b1479-3870-4b7b-94a2-2e00ec6395a2, then the successful main build published current5bc96f80-1622-4543-9a6f-9582db518e61. All18 bindings retained. Nine public files match reviewed release bytes; health200, both RK live routes require authorization401. Native Telegram save/card acceptance remains with owner; no real CRM team was bound automatically. See docs/sosiska/RK_TEAM_LINKS_20261018.md.

## 18.10.2026 — Sosiska RM/RK: source prepared, not deployed

Royal CRM Sosiska: dedicated RM and RK admin tabs with isolated routing, native RK search/rosters, Cloudflare-hosted RK monitoring + snapshots, battle score projections, full-period UI, comparison, history, signed export and independently scoped AI jobs. RK Cup is labelled cups rather than RM crowns; missing opponent personal battle scores remain unavailable; RM calendar is never assumed for RK. Profiled agent tests 137 PASS. Existing miniapp Cloudflare account (0dd3beb...) is inaccessible under current separate RK Wrangler login (62c513...); RK read-only probe from workstation timed out. Main/live production unchanged; keys and migration not configured, Telegram acceptance pending. See docs/sosiska/RM_RK_SPLIT_20261018.md.

## 16.10.2026 — диагностика карточки агента, опубликовано

На главной админской карточке Сосиски добавлены текущий игровой уровень и онлайн/офлайн/занят. Зелёный статус требует отдельного свежего Ping к игровому серверу; health с настроенными ключами не считается доказательством связи. Индикатор обновляется раз в минуту только на видимом главном экране, последняя подтверждённая цифра уровня сохраняется при потере связи. Предусмотрен общий data-agent-id для будущих агентов, новый RK-агент не создавался. Авторизация и ключ остаются серверными. Release marker20261016-v061-agent-status1. Публикация подтверждена: PR67 merged, все CI/Pages/Worker Builds SUCCESS; семь живых файлов совпали с исходниками. Подробности — docs/sosiska/AGENT_STATUS_20261016.md.

## 12.10.2026 — изоляция Сосиски от действующего ЧП

Требование владельца: Сосиска — отдельный админский модуль, сохранять действующие функции приложения. Добавлен tests/verify-sosiska-isolation-workerd.mjs и шаги в Sosiska module CI: собираются entry-v1410 (текущий API) и entry-v1420 (обёртка модуля), в настоящем workerd сравниваются статусы/все заголовки/байт-в-байт тела30запросов GET/POST/OPTIONS по10существующим маршрутам. Дополнительно успешные GET/snapshot и GET/admin-data с подписанной тестовой сессией и фиктивными CRM/Telegram/GitHub responses сравниваются без различий. Всего32checksPASS,8fixtureCalls,liveNetworkCalls0. Проверка не покрывает все успешные write/media-сценарии и не заменяет Telegram acceptance. Production код этой сессией не изменялся.

Повторно54NodetestsPASS и5workerd checks SQLite alarms/cold-start/full historyPASS; исходный код неизменён. Существующий live ЧП healthHTTP200/version1.41.0 подтверждён ранее, frontend пока без Сосиски. OAuth доступ к management API остаётся недоступным. Cloud Browser предложил защищённый вход; выбран Google, но вход отклонён с видимым «Неправильный пароль». Секреты не прочитаны/не записаны, новые credentials не создавались. Требуется ручное завершение входа в Cloudflare Dashboard; не запускать новые device codes вслепую.

Все изменения только tests/CI/checkpoints в рабочей ветке, main/frontend/Workers/secrets/Apps Script/watches/history не менялись. RemoteCI проверить на кодовом коммите этой записи.


## 12.10.2026 МСК — Сосиска: вся история всех отслеживаемых команд

Уточнение владельца заменило анализ последних двух снимков на полную историю всех отслеживаемых команд и динамику изменений. Реализованы persistent SQLite DO jobs + alarms, чтение всех страниц до baseline, проверка полного охвата, многоэтапный GPT-анализ, итог каждой команды/сравнение всех команд и точная числовая динамика по всем снимкам. 54 Node tests и 5 workerd/SQLite/cold-start checks PASS, bundle ~307.5 KB. Исправлен несовместимый Workers redirect:error на manual. Код в PR #40, production не менялся. Commander/Cloud Shell проверен: OAuth обновлён, HTTP 200; единственный доступный Cloudflare account содержит только bot gateway и cloud Royal Match agent, существующего Worker ЧП нет. Rollout всё ещё требует доступа к его аккаунту и серверных credentials. Актуальная передача: docs/sosiska/RESUME_20261012.md.


## 11.10.2026 — Агент «Сосиска»: модуль ЧП, development stage1

Реализация в отдельной ветке `sosiska-miniapp-stage1-20261011`; production/main не изменены. Админский экран, серверная проверка доступа, гибридный поиск, карточки и состав, история/дельты, ручные снимки и управление интервалом, GPT-анализ последних двух снимков реализованы. 22 новых теста и 22 существующих admin/transport теста PASS; bundle ~290 KB. Живое подключение не выполнено: текущий Cloudflare OAuth видит только аккаунт облачного агента, а Worker ЧП отсутствует среди доступных Workers. Для rollout нужны доступ к существующему `royal-crm-miniapp-api`, приватный RM_AGENT_API_KEY и SOSISKA_GROQ_KEY. Мониторинг автоматически не включался; уровень/прогресс и боты не менялись. Передача: `docs/sosiska/RESUME_20261011.md`. Ограничения: картинки эмблем ещё не сопоставлены, выбор произвольного периода анализа не реализован; полный исторический набор тестов содержит устаревшие fixtures, не объявлен зелёным.

## 2026-09-12 — Owner ingress resilience installed; behavioral acceptance pending

Owner's completed recovery report confirms the existing Apps Script deployment uses ingress 2.9.0 and outbox 1.1.0; the deployment URL is preserved. Recovery found the release already active, so another deployment switch and version creation were unnecessary. Full live mirror synchronization succeeded.

GitHub main at mirror commit 0f5bc050bfc4d9757262905f50694295c28236d2 contains ingress and outbox files exactly matching the reviewed source. Production installation evidence comes from the owner's verified deployment report; the mirror is a separate source confirmation.

This supersedes the earlier source-prepared status. Telegram behavioral acceptance remains pending. The earlier immediate readback mismatch is no longer a deployment blocker; its precise cause has not been established. Do not repeat installation. Next verification is the owner's natural Telegram questions and, if needed, the protected ingress diagnostics.

Only checkpoint documentation changes in this follow-up. No source, permissions, data, frontend release, model calls or outgoing messages were changed or generated here.

## 2026-09-12 — Owner ingress resilience 2.9.0, source prepared

Source changes remove the redundant global lock when the commit timer is already installed. The error handler keeps fixed primary/secondary error codes and always contains secondary failures. Per-update delivery markers are independent of the shared cursor; confirmed Telegram receipts allow the commit timer to recover prepared payloads after a post-send metadata lock failure. Attempted or ambiguous sends are never automatically resent or treated as confirmed memory. Outbox 1.1.0 remains commit-only.

Eleven offline tests passed: lock contention, secondary error containment, replay during send, exact-answer commit recovery, ambiguous send, secret omission, property outage and owner/group isolation. These tests do not establish end-to-end bot acceptance. The primary cause of the earlier live AI failures remains unconfirmed.

Publication is source only until the deployment checkpoint is recorded. Existing stable Apps Script deployment must be updated in place; no new webhook, model probe or permission expansion. Frontend, Sheet schema and shared Worker unchanged. Detailed operational evidence remains in the private runtime repository.

# Royal CRM / «Таблица ЧП» — CURRENT STATE

## 2026-09-08 — M3D complete owner request transport, source ready

Owner ingress 2.8.0 carries Telegram sender profile, update/message identifiers,
text/caption, topic and timestamp, exact reply with its sender and quote, and
media descriptors into the shared Worker TurnFrame. It does not inject memory
or authorization flags. Worker D1 supplies governed dialogue and shared memory.
M3C post-send outbox and byte-exact answer commit remain in use.

Source publication is not Apps Script deployment. The paired private M3D
runner releases the Worker and this pinned overlay in authenticated Cloud Shell.
No webhook change, public speaking, synthetic Telegram message or functional
acceptance is claimed by this source checkpoint.


> **Актуально на 05.09.2026.**
> Новый чат обязан сначала прочитать `START_HERE.md`, затем этот файл и последние записи `WORK_HISTORY.md`.
> Фактический runtime / живые Google Sheets / live Apps Script / текущий GitHub имеют приоритет над памятью чатов.

## 1. Обязательный протокол работы

1. Не менять код по памяти: сначала открыть фактический файл/SHA/подключение.
2. Если задача зависит от данных — сверить `snapshot.json`, private `admin-snapshot.json` и/или живую Google Sheets.
3. Для Apps Script использовать `apps-script-live/` как зеркало последнего `clasp pull`; перед `clasp push` обязательны backup/pull и `clasp status`; после push снова синхронизировать live mirror.
4. Не создавать новый Apps Script deployment, если достаточно обновить существующий **`Таблица ЧП 1.3`**.
5. GitHub commit не равен production/runtime-подтверждению.
6. После принятой/проверенной работы обновлять `CURRENT_STATE.md` и `WORK_HISTORY.md`; `RELEASE_RULES.md` — при новом постоянном инварианте.
7. Публичные handoff-файлы не должны содержать реальные Telegram ID, имена участников, requestId, dataHash, номера персональных строк или exact private endpoint; использовать обезличенные сценарии и агрегаты. Согласованные публичные credits сохраняются.

### Golub narrative delivery 2.5.0 — source ready, rollout pending — 05.09.2026

- Production still uses owner ingress 2.4.0 until the guarded shared rollout completes; no live version claim is made from the repository update alone.
- Source 2.5.0 accepts the signed rich-answer envelope from Universal Query and sends safe Telegram HTML so source URLs appear only behind natural clickable phrases, with link previews disabled.
- Only validated `t.me` anchors are allowed. Any other markup or visible URL is stripped and sent as clean plain text.
- This changes only owner-private answer presentation. Owner-only access, public-CHP-only memory, the stable Tables 1.3 deployment, ChatKeeper/Royal CRM routing, webhook configuration and public CHP speech remain unchanged.

### Golub owner-only AI + public CHP memory interface — 03.09.2026

- The same stable `Таблица ЧП 1.3` web-app deployment is now version 103. Its deployment ID and `/exec` URL did not change.
- Telegram enters through the signed relay. A fresh owner DM completed the full Telegram → relay → Apps Script → AI → Telegram cycle; the recorded ingress and successful send timestamps match.
- `36_GOLUB_OWNER_WEBHOOK_INGRESS.gs` is version 2.4.0. The fixed acknowledgement is gone: only the configured owner receives an AI answer in private chat.
- The private fallback now calls a signed Universal Query Contract endpoint before the AI provider. Only canonical public CHP evidence is returned; the owner's private question is not written to the public event store.
- The public CHP database has bounded live/backfill sequence lanes, durable checkpoints, participant identities and a signed query executor. Historical `observer_updates` transfer is the remaining data-loading step; an empty evidence window produces an honest empty result.
- Public/group AI replies remain disabled. Group traffic still falls through to the pre-existing Tables 1.3 / ChatKeeper / Royal CRM path.
- Telegram verification after version 103: relay URL still matches, pending updates `0`, no delivery error, `max_connections=10`, and the approved update allow-list is unchanged.
- ChatKeeper remains only the branded-bot integration. Existing ChatKeeper/Royal CRM and Mini App routes were not changed.
- Owner identity, bot token, webhook/query secrets and AI shared secret remain only in protected properties/environment variables.

---

## 2. Репозитории / входы

- основной repo: `Antonsoloway/Specnaz-mini-app`, branch `main`;
- data repo: `Antonsoloway/royal-crm-data`;
- постоянный entrypoint: `app.html`;
- обычный запуск → **`app-v0601.html` / release v0.6.1**;
- `app-v0601.html` сохраняет query/hash и передаёт запуск в общий runtime `app-v0600.html` с `releaseBuild=20260824-v061-visual-stability1`;
- `app-v0559.html` / v0.5.59 сохранён как rollback target, но больше не является текущей default-версией;
- bot: `@doveofpeace_bot`.

Текущий release delivery:
- `app.html` → `app-v0601.html`, cache marker **`20260824-v061-visual-stability1`**;
- внешний release номер = **v0.6.1**; общий runtime всё ещё переиспользует `app-v0600.html` и его v0.6-модули;
- `v061-runtime-compat.js` = **`0.6.1-runtime.2`**: защищённый `/snapshot` получает bounded transient retry и один автоматический recovery после исчерпания первой серии;
- `app-v0600.html` принудительно загружает этот runtime bridge с cache-bust `20260823-v061-snapshot-resilience1`;
- `profile-team-link-v061.js` и `changelog-v0601.js` подключены из конечного runtime;
- launch `search + hash` сохраняется на обоих redirect-этапах, Telegram initData теряться не должен;
- GitHub commit и release entrypoint не считаются доказательством Cloudflare/runtime deploy без отдельной проверки.

---

## 3. Live Apps Script / admin backend

Подтверждено production-записями и свежими snapshot на 22–23.08.2026:
- private admin snapshot contract: `adminData.version = 0.6.0-write.5`; публичный snapshot 23.08 содержит 207 participants;
- advertised write endpoint закреплён: `endpointPinned=true`, `endpointSource=deployment-constant`; используется существующий deployment **`Таблица ЧП 1.3`**;
- optimistic `revision` у participant/team records;
- write transport: **Mini App → Worker → HMAC → Apps Script → Google Sheets**;
- HMAC secret не попадает в браузер/GitHub;
- `deleteParticipant` и `deleteTeam` включены в production write.5;
- team photo capability + rename cleanup подтверждены;
- membership write работает атомарно: один range write, validation-safe role update и rollback исходных values/rules при ошибке.

Production write.5 policy:
- `deleteParticipant` только если фактический `База участников!AF = Вышел`;
- `deleteTeam` только если фактические `Команды!L = Неактивен`, `E = 0` и повторный scan всех пяти live membership slots вернул 0 ссылок;
- participant delete очищает только source ranges `A:S`, `U:V`, `AB:AF`, сохраняя formula arrays `T` и `W:AA`;
- team delete очищает только source `A:D`, сохраняя formula columns `E:L`;
- обе операции используют optimistic revision, ScriptLock, admin journal и обязательное подтверждение в Mini App;
- installer сохранил и обновил только существующий deployment `Таблица ЧП 1.3`; новый deployment не создавался.

Fast-write / snapshot refresh — production confirmed:
- все шесть create/update/delete operations используют commit-first contract: Sheet mutation + journal + idempotency cache завершаются под коротким `ScriptLock`, затем сервер сразу возвращает committed result;
- frontend сохраняет optimistic committed payload до появления всех pending operations в private journal, поэтому отстающий snapshot не может вернуть старую revision ме…10887 tokens truncated…gthened: any participant/team transition originating from admin list/detail/ranking/roster stays on private admin detail pages. Physical Android pointer taps are captured at window level before legacy ordinary routers; ordinary team router also has an admin-context fallback guard.
- Regression after moving the team edit button upward: admin team photo could remain on castle fallback. `v061-admin-context-integrity.js` now re-arms protected photo loading after admin detail render and performs one authenticated `/admin-team-photo` refetch if the normal media bridge still has no image.
- Frontend/menu marker = `20260824-v061-admin-integrity1`; Telegram menu confirmed. Existing deployment `Таблица ЧП 1.3` preserved, temporary verifier removed, live Apps Script mirror synchronized.
- Device smoke pending: participant → team → participant navigation must remain admin-only and team photos must load with the edit button at the top.


---

## v0.6.1 admin UI controls — 24.08.2026 [V061_ADMIN_UI_CONTROLS_20260824]

- Admin team list mirrors ordinary game colors: Royal Kingdom = red cards, Royal Match = blue cards.
- Separate global «Режим редактирования» control is removed. The admin header exposes permanent «Добавить команду» and «Добавить участника» actions; existing records keep their direct edit entry points.
- Admin search now dismisses the mobile keyboard when pointer focus/scroll gesture leaves the active search field; Enter/Escape also release the field.
- Frontend + Telegram menu marker = `20260824-v061-admin-ui-controls1`. Existing Apps Script deployment `Таблица ЧП 1.3` was preserved and the live Apps Script mirror was synchronized before this handoff finalization.
- The first handoff attempt stopped only at changelog syntax validation because the third inserted JS array item lacked a trailing comma; production/frontend/menu work had already completed. This finalizer repairs only changelog/handoff state and does not redeploy Apps Script.


---

## v0.6.1 admin team media/navigation stability — 24.08.2026 [V061_ADMIN_TEAM_STABILITY_20260824]

- Device report: admin team image could appear and later fall back to the castle; occasionally opening a team immediately triggered its edit modal.
- Added `admin-team-stability-v061.js`. Every successful protected admin team image load is cloned into an independent session blob URL and reused as a fallback if legacy media refresh/cache races fail. This covers admin team-list thumbnails and admin team detail photo.
- Team detail edit control is shielded for 850 ms after a new detail DOM is created, preventing Android compatibility/ghost click from opening edit immediately after the navigation tap.
- Frontend/menu marker = `20260824-v061-admin-team-stability1`; existing deployment `Таблица ЧП 1.3` preserved; temporary menu verifier removed; live Apps Script mirror synchronized.
- Device smoke pending: repeatedly open several team cards, return to list, and verify images remain visible and edit opens only on a deliberate second tap.


---

## v0.6.1 admin reliability — 24.08.2026 [V061_ADMIN_RELIABILITY_20260824]

- Device reports combined: many admin team screenshots remained on castle fallback, active-team indicator appeared only after a second tap, and admin save could end in `Failed to fetch` after its single transport retry.
- `admin-reliability-v061.js` now gates `/admin-team-photo` to 3 concurrent requests, coalesces identical requests and dynamically prioritizes team images near the viewport/admin detail. Far-offscreen requests wait instead of flooding the protected admin-data/media chain. Read-only photo requests also get bounded transient retries.
- Visible admin team images are explicitly re-armed through the existing protected media loader, so a failed first render no longer requires a tap to retry.
- `/admin-write` transport/edge failures use bounded retries for network plus HTTP 408/425/429/502/503/504. The exact body and requestId are reused, preserving write idempotency and avoiding duplicate mutations.
- After async admin team detail render, `RoyalActiveTeams.refresh()` is called immediately and once more after a short settle delay, so the active-team mole is present without an extra tap.
- Frontend/menu marker = `20260824-v061-admin-reliability1`; existing deployment `Таблица ЧП 1.3` preserved; temporary verifier removed; live Apps Script mirror synchronized.
- Device acceptance pending: scroll through team list and verify screenshots load as they approach viewport; open an active team and see mole immediately; perform repeated admin saves without `Failed to fetch`.


---

## v0.6.1 music track replacement — 24.08.2026 [V061_CALLOUSED_STRINGS_ORIGINAL_MP3_20260824]

- MIDI-derived Calloused Strings render removed from playlist storage.
- Private track 06 replaced by the user-supplied original MP3 after metadata/artwork removal and loudness normalization to the existing background set.
- Random 6-track playlist behavior and asset identity remain unchanged.

## 26.09.2026 — Telegram membership service-event bridge

- Root cause confirmed from live webhook log for Marina (Telegram ID 7734222503): the raw Telegram `new_chat_member/new_chat_members` update reached the Apps Script endpoint but fell through into the ChatKeeper/Royal CRM route and was rejected as `WRONG_SECRET`.
- Fix prepared in `apps-script-live`:
  - authenticated group `new_chat_member/new_chat_members` -> existing Royal CRM `event=join`;
  - authenticated group `left_chat_member` -> existing Royal CRM `event=leave`;
  - normal group messages, owner-private Golub traffic, Mini App and existing ChatKeeper payloads keep their previous routes unchanged;
  - bridge requires the existing Golub relay query secret before constructing a CRM event;
  - normalized membership events continue through the existing reliable webhook queue, event-key dedupe, core join/leave handler, sorting and logs.
- Regression coverage added in `tests/golub-ingress-resilience.test.mjs`.
- Live data repair performed separately in the admin sheet: Marina row 191, column AF `Состояние чата` set to `В чате` based on the confirmed join service-event.
- Deployment rule: update the EXISTING Apps Script web deployment only; do not change webhook URLs and do not run setup/upgrade functions.



### Изоляция — remote CI подтверждён

Source cd58e56b100034129eaa70bca615317aeca9e1bf: обе Sosiska module workflows38206103451(push) и38206107288(PR) завершеныsuccess. В CI включены54Nodetests,5SQLite/cold-startchecks и новая32-case проверка сохранения существующих маршрутов. Продолжаем после ручного входа Google/Cloudflare; ни deployment, ни secret update не выполнены.


## Передача другому чату — 12.10.2026

Актуальная полная передача: docs/sosiska/HANDOFF_20261012.md. Работать через актуальное Cloud Shell соединение Commander; не повторять неудачные BrowserSSO/device-login попытки. Интеграция не развёрнута, production не изменён.


## 12.10.2026 — доступ восстановлен, исходная интеграция

OAuth согласован на два пространства того же логина, включая Tropical Spoon. Settings/deployments royal-crm-miniapp-api доступны. Productionдоrollout versioned267420-350c-4c10-9d5a-7c9d21e368b4; vars/secrets/settings/deploymentbackup приватно сохранены вCloudShell. В конфигурацию добавлен явный account_id существующегоWorker иkeep_vars=true. Причина pendingmigration upload установлена по Wrangler source: versions upload не применяет DurableObjectmigration; нуженdeploy. Builds logs API отдельно не разрешён текущими OAuth scopes.

Приложение не переносится. План прежний: отдельный/admin-agent внутри существующегоMiniAppWorker, adminэкран в существующемЧП. Для интеграции подготовлен дополнительный server-onlykey в изолированном игровомагенте с сохранением прежнего ключа. SourceSpecnaz-ai b42c719abb953e58541c58eb1b948e713ea84beb, isolatedCI38209491964success. Рабочая веткаsosiska-isolated-runtime-20261012 содержит только эту credentialправку,3tests иCItrigger. Сессию/уровень/историю/боты она не меняет. Пока запись не подтверждаетdeploy. Groqkey дляанализа ещё не установлен; не объявлятьИИготовым без его проверки.


## 12.10.2026 — backend rollout подтверждён; frontend готовится

Доступ восстановлен выбором Tropical Spoon при device OAuth. Existing MiniApp source a4a6cadf89933c9d3b94d878246e378eabca5f16 имеет оба CI success (38209716035/38209719296). В существующем royal-crm-miniapp-api выполнен deploy и первая SQLite migration sosiska-analysis-v1. Version после deploy 6390a57f-81d0-44b5-870f-793301a36aa2; последующий secret update мог создать новую version, смотреть deployments. Резервные settings/deployments до изменения сохранены приватно в Cloud Shell; rollback version ed267420-350c-4c10-9d5a-7c9d21e368b4. Добавлен серверный RM_AGENT_API_KEY; старые BOT_TOKEN/GITHUB_TOKEN/SESSION_SECRET и vars сохранены.

Live проверки: прежний /health HTTP200/version1.41.0; /admin-agent неверная session401, чужой Origin403, OPTIONS204. Это не живой admin acceptance. Изолированный агент source b42c719abb953e58541c58eb1b948e713ea84beb/CI38209491964success,122Node testsPASS: поддержка дополнительного RM_MINIAPP_API_KEY с сохранением прежнего ключа. Version после deploy cd3f7263-a5c1-4db5-a39e-16e60b8be25d, затем secret update. Новый ключ и ключ фасада переданы приватно, не опубликованы. Live health sessionConfigured=true, automatic-verified-service; Mamonovo2candidates, list0watches. Уровень, identity, league, бот Worker и Apps Script не менялись; captures не создавались.

Frontend: отдельный модуль в существующем app-v0600, marker20261012-v061-sosiska1, история изменений дополнена; version0.6.1 сохранена по существующей схеме добавлений. Новые tests проверяют query/hash на двух Telegram redirect этапах и сохранение истории. Публиковать после нового CI. Commander перестал отвечать после backend rollout; commit/push через него не подтверждён. Доставка frontend продолжается GitHub connector с optimistic branch lease; не повторять неизвестный shell push вслепую.

SOSISKA_GROQ_KEY отсутствует. Анализ не объявлять подключённым; требуется ключ провайдера, затем private provider probe и реальная история выбранных владельцем команд. Картинки эмблем и Telegram device smoke остаются ограничениями. Этот раздел заменяет старые формулировки о недоступном Worker и отсутствии backend deployment.


## 12.10.2026 — модуль опубликован в действующем ЧП

PR #40 слит в main, merge 266098191b29140f3bca1ed99d24839f62bd3b87. Source 9eb296ce4edc76b9971c6df6eb7323d8af2560a2: Sosiska CI 38210642939 success; Cloudflare preview Build 4b66bd3f-4601-49ff-9c61-75c773a075c8 success. Публичный app.html фактически открывает app-v0600.html?releaseBuild=20261012-v061-sosiska1; DOM содержит sosiska-v061.css/js. В обычном браузере без Telegram initData показан штатный отказ авторизации; админскую кнопку без настоящей Telegram session не проверяли.

Backend rollout и приватные server credentials подтверждены в предыдущем разделе. Commander после rollout перестал отвечать; два запроса read_process_output/start_process завершились timeout. Frontend commit/push через Shell не подтверждён; GitHub connector доставил source через expected-head lease, затем зелёный CI и merge. Не выполнять force push из оставшегося Cloud Shell checkout: он может содержать незакоммиченные аналогичные правки и старый branch head.

ИИ-анализ НЕ подключён: SOSISKA_GROQ_KEY отсутствует. Для завершения нужен Secret SOSISKA_GROQ_KEY в существующем royal-crm-miniapp-api, проверка провайдера и анализ настоящей уже сохранённой истории. Не создавать watches/captures автоматически ради теста. Owner Telegram smoke: закрыть/повторно открыть ЧП через Голубя Мира, проверить админскую кнопку, поиск/состав/историю, остальные страницы/навигацию; обычный пользователь не должен иметь доступ.

Исторические handoff-утверждения «production не изменён» и «модуль не опубликован» относятся к этапам до rollout; актуально это состояние. Боты и Apps Script не менялись, приложение не переносилось.


## 2026-10-12 — Sosiska combined search filters

See docs/sosiska/SEARCH_FILTERS_20261012.md. Inclusive minimum team points, leader substring, member/entry level/crown ranges and open/closed filters; hydrates all candidates, explicitly reports unchecked data, supports stop/reset and filtered pagination. 63 tests and CI38278637377 PASS. Frontend-only update; autonomous level updater remains deferred.


## 2026-10-13 — Sosiska roster/period usability

See docs/sosiska/USABILITY_PERIOD_20261013.md. Sorted mobile cards, no raw JSON, distinct full-period/roster/journal views, streaming full-history rates per player with reset/join/leave handling. Missing SOSISKA_GROQ_KEY confirmed; AI is not live configured. Crown-to-round conversion remains unproven, no invented formula. 71 tests and real two-team history check passed. Level updater still deferred.


## 2026-10-14 — RM ID / live team card, source prepared

Owner requested RM-only ID binding through Sosiska search/filters, editable autofilled name,
existing screenshot preservation, and only leader/co-leaders (maximum four). Implemented
in branch sosiska-team-live-20261014. See docs/team-live/IMPLEMENTATION_20261014.md.
117 Node tests and 37 workerd checks PASS. Fresh live Apps Script hashes match baseline.
Apps Script candidates in apps-script/team-live are not the live mirror; rollout pending.
No monitoring automatically starts. Original CRM participants remain below the game card.


### RM team live — validation and publication checkpoint

117 Node tests PASS; 37 Worker checks PASS; mobile browser fixtures at 320/390/768px
PASS (no overflow, Back restore, revocation, screenshot toggle, picker draft preservation).
Source candidate unified snapshot contract 1.2.8/schema1.4.3, search1.1.3.
Automatic approval review rejected public git push because implementation authorization
was deemed insufficient for public code/docs publication. Remote branch remains absent;
no workaround attempted. Waiting for explicit owner publication approval. No production
deploy or data change. Live-only Apps Script modules must be preserved during rollout.


## 2026-10-14 — RM ID binding and live leadership cards deployed

Owner explicitly approved publication and rollout. PR51 merged as
08d93956af047bcc8bc75f3430163f523c86e09b; final source5b623c4 had both Sosiska
CI38627102983/38627111014 success, including118 Node tests and37workerd checks.
Mobile fixture320/390/768px PASS; no overflow, max4leader/co-leaders, Back restored,
photo/form draft preserved, revoked-session removal. Real Telegram acceptance remains owner-side.

Existing Apps Script deployment pinned in live private adminData was updated in place
to version117; URL unchanged. Fresh pull before installation matched the reviewed
25/28/29/33baseline; live-only90/99and all unrelated source were preserved.
New38helper and four candidate files installed. M is an optional text source field
with collision/formula guard and header created on first explicit ID write.
No team IDs, watches, captures, bots, webhook URLs or game progress changed by this work.

Live derived data: admin snapshot2026-10-14T19:53:52.013Z advertises
write.gameTeamLink.enabled=true/gameRoyalMatch/version1.0.0; public snapshot
2026-10-14T19:53:34.816Z schema1.4.3/writer1.2.8/search1.1.3.
The successful scheduled refresh supersedes the unsuccessful clasp run attempt,
which returnedNOT_FOUND and was not used as evidence.

Live Worker healthHTTP200/version1.41.0retained. New routes verified by exact
400INVALID_REQUEST(other game),405METHOD_NOT_ALLOWED(POST),204OPTIONS,
401SESSION_MISSING and403ORIGIN_DENIEDresponses. Existing metadata version is
unchanged by this isolated wrapper. Cloudflare management deployment ID was not
read: available OAuth metadata requests returned401/403; no login/secret change attempted.
Frontend app-v0600 actually serves team-live-v061.js/css and the updated picker/editor.
Two redirects preserve Telegram hash and set releaseBuild20261014-v061-team-live1.

Full live mirror synced through the project's normal script as
125e655841d741a38024e1fef96f7cd981454578; both mainCI runs success.
Earlier publication/rollout-pending notes are historical and superseded.


## 2026-10-14 — picker overlay regression fix (source ready)

Owner reported the Find and Bind button appeared dead inside the CRM editor.
Exact cause: the admin modal uses z-index99999; picker backdrop used20000 and
opened underneath it. Earlier browser fixture directly invoked pickTeam without
the real editor backdrop, so it missed the bug. Fix: picker uses100010, blurs the
old active control, and the link button uses the existing admin button styling.
Release marker20261014-v061-team-picker2; no backend, table, bot or agent changes.
118Node testsPASS. Regression browser now uses real editor CSS, modal markup,
window capture routers and Android/iPhone touch handlers; taps the actual button,
checks elementFromPoint owns the visible search, cancels/reopens, filters and binds
while preserving the draft/photo. Publication/runtime evidence follows below.


### Picker regression — published and verified

Source3be776c: both CI38629178787/38629187735 success; Cloudflare preview
Build7fbbc643-3f9a-44a6-83d3-325f2a93242a success. PR52 merged.
The actual-modal browser test fails with old z-index20000 at the Android
elementFromPoint assertion and passes after the fix with Android/iPhone UA
touch handlers, cancellation/reopen, filtering and binding. No page errors.
This closes the earlier fixture coverage gap. Real Telegram recheck belongs to owner.
Frontend release marker20261014-v061-team-picker2. Backend, Sheets and agent unchanged.


## 2026-10-14 — 176 Royal Match emblems (source ready)

Owner supplied the full catalogue in screenshots 2893/2895–2902; IDs0–175 mapped
left-to-right/top-to-bottom. Original transparent WebP artwork, shared emblem
module, Sosiska names/legends/profiles and linked public/admin CRM names added.
Team-live exposes validated logo; profile exposes teamLogo. Zero preserved,
unknown IDs and RK excluded. Bounded viewport loading (two requests), shared
pending reads; auth/session clearing and unlink/rebind guard. No Sheet, watch,
agent progress, bot or secret changes. See docs/team-emblems/IMPLEMENTATION_20261014.md.
122 Node tests and37 real-workerd checks PASS; mobile320/390/768 and actual
Android/iPhone picker fixtures PASS. Publication/runtime evidence pending.


### RM emblems — published and live verification

PR53 merged at001d1e990f8ffb1f99f6e8c2a8818154f453c76a. Final code631f5ad:
CI38637836810/38637844651 PASS, including mobile browser fixtures. Main
CI38637975200 and Pages38637973709 PASS. Workers Build856e60dc-9279-43c3-9469-229ecdab6122
PASS; reported Worker Version934037cc-d3d4-4061-aa36-49a0537da090.
Live GitHub Pages app.html/app-v0600.html and emblem JS/CSS, team-live/Sosiska JS,
and images0/98/136/175 all HTTP200 and byte-identical to reviewed source.
Release marker20261014-v061-emblems1. Live Worker health200/version1.41.0
retained; anonymous RM read401SESSION_MISSING, RK400INVALID_REQUEST. Real
getTeamInfo4298767235 returned integer Logo136; the public projection accepts
Logo and TeamLogo. Protected native Telegram linked-card acceptance remains
owner-side. No source-team IDs, watches, Sheet data, bot settings or secrets changed.
Earlier source-ready/pending notes are historical and superseded.


## 2026-10-15 — RM card/editor regression repair (source ready)

Owner screenshots2905/2907/2908 showed narrow name/description columns, network
errors and repeated loading blocks hiding the admin editor. Root cause: the
live decorator assumed its host was immediately before the photo; dynamically
loaded admin-edit-ux moved the edit button to that position on every mutation.
Both observers remounted/moved indefinitely. Exact original pair reproduced29
card hosts in450ms. A WeakMap photo-to-host association and parent-level
single-host lookup no longer depend on adjacency; editor anchor is the live
card when present. Existing cloned/Back cards reacquire handlers without remount.

Second cause: transport gave team-live/admin-team-live the ordinary5-second
window and incorrectly tried unsupported GAS fallback. Both game routes now
have60seconds, no GAS fallback; shared GET reads retry once only for transient
network/timeout/HTTP failures. No retries for auth, validation or identity errors.
Existing ordinary/auth/admin write timeouts are unchanged. Failure has a human
message, stops the loading placeholder and exposes saved photo; prior successful
data is retained during a failed refresh.

Description spans full width; leadership uses full-width name row plus three
metrics below. Ochki mne/Nurochka/JluceH0K fit one line at320px. Original photos
and names untouched. Cache marker20261015-v061-card-repair1; dynamic edit-loader
cache refreshed. Frontend only; no backend/Sheet/watch/bot/secret changes.

124 Node tests PASS. Existing mobile card/picker fixtures PASS. New regression
uses ALL current entry CSS and actual transport, emblem, edit-UX and photo-form
modules at320/390/768px: single host, editor name/ID/file input preserved,6second
response plus network retry, error/screenshot recovery and refresh PASS, zero
overflow/page errors. Original observer pair fails the single-host assertion.
Publication and native Telegram acceptance pending.


### Card repair — primary rollout and missing-emblem guard

PR54 merged9250ee4d000f8c1870298a5c15a2c75842a88446. Final primary
sourceef34d20: CI38640079051/38640126251 PASS; main38640263757 and
Pages38640262516 PASS. Root-cause regression reproduces29hosts before fix,
then one stable host with actual dynamic edit-UX, photo-form and all entry CSS.
Final narrow follow-up: absent/unknown emblem keeps the team title wide instead
of leaving it in the icon column. Added an explicit no-logo layout assertion
at320/390/768 and refreshed cache marker20261015-v061-card-repair2. Same
124Node checks and mobile response/retry/editor fixtures apply. Final publication
verification follows; native Telegram acceptance remains owner-side.


### 15.10.2026 — final card repair published and verified

PR55 source ec12e88f1f5d36e741da8a31d84d883f441dcfb1 passed PR CI38640508561 and merged as 4dad9db717758ba5e67ffa19000a914e1d74e8e4. Main CI38682392058 PASS (all Node, workerd/isolation and three browser fixtures); Pages38682391614 build/deploy PASS. Public app.html, app-v0600.html, version-v0600.js, team-live-v061.js/css, team-emblems-v061.js, transport-v0514.js and admin-edit-ux-v061.js returned HTTP200 and matched reviewed merge source byte-for-byte. Entry marker confirmed20261015-v061-card-repair2. Missing-emblem title guard is live. No additional backend change in this follow-up. Native Telegram/device acceptance remains pending owner verification; automated browser checks do not claim native Telegram verification.


## 15.10.2026 — RM cards: persistent saved data and background refresh

Owner requested instant last-data rendering when reopening a linked team, followed
by a background fetch and retention on network failure. Previously data survived
only inside the same mounted card; recreating it showed the loading placeholder.
team-live-v061.js now keeps up to100 successful cards per authenticated owner/mode
in localStorage with a memory fallback. Identity includes game, CRM name and game
team ID. No session token is persisted. Cache is shown only behind current session
and current CRM binding; public/admin/users/changed IDs are isolated. Access denial
clears saved data. Each open still revalidates over the existing protected route.
Saved timestamp remains visible while updating and on transient failure. A stale
server response cannot replace a newer saved timestamp. Storage denial/corruption
is nonfatal; unlink removes the card. No polling or backend/Sheet changes.

124Node checks PASS. Browser regressions PASS:320/390/768 layouts, editor/picker,
emblems, plus actual page restart with a new session for the same user, immediate
cache paint before unresolved fetch, background replacement, failed-refresh
retention, user/mode/ID isolation,403/revocation purge, broken/disabled storage and
unlink. New cache fixture is in the full CI workflow. Release marker
20261015-v061-card-cache1. Publication/CI and native Telegram acceptance pending.


### Persistent card cache — verified rollout

PR56 source1806054667d7a227b42b92b54f3d88bc6ba6301b passed full PR CI38683261775, merged586a652e78a85952c3ecfbc9d850e74988b0679e. Main CI38683406683 and Pages build/deploy38683406124 PASS. Public app.html, app-v0601.html, app-v0600.html, team-live-v061.js, version-v0600.js and changelog-v061-latest.js returned HTTP200 and matched reviewed source byte-for-byte. Marker20261015-v061-card-cache1 is live. The new cache regression fails on the previous card source at the immediate reopened-card assertion and passes with the fix. Native Telegram/device acceptance remains owner-side; browser page-restart verification is complete. Earlier publication-pending notes are superseded.


## 15.10.2026 — emoji from the RM emblem in the team-name editor

Owner requested automatic emoji prefix from the numeric game emblem, including
Logo136 => Russia => 🇷🇺 FORTUNA. Added explicit catalogue0–175 mapping in the
existing emblem module, with correct country flags (England distinct from UK),
shared emoji for most colour variants and nearest pictograms where Unicode has
no exact equivalent. No team-name/person-specific rules. Unknown IDs add nothing.
Picker composes the editable name before ordinary Save. An existing linked RM
editor without an emoji gets a protected metadata read (shared/coalesced cache);
only the untouched matching name/ID/game/session/form can be updated. Manual
emoji/name edits survive, no duplicated prefix, no RK reads or mass renames.
No automatic database write: owner reviews the field then uses normal Save.
Leader/photo draft/ID and current card cache remain intact.

125Node checks PASS. New browser fixture covers existing editor, Russia prefix,
slow-response typing/ID races, RK, picker and unknown IDs. Actual Android/iPhone
picker fixture now asserts prefixed selection. Other card/cache/emblem fixtures
PASS. Full CI/publication pending; native Telegram acceptance remains owner-side.
Release marker20261015-v061-emblem-emoji1.


### Emoji rollout and owner correction: no separating space

PR57 merged9a6ac1fb1bf7cbdaa01d4d76654c57fed7855b7e after PR CI38684610520 PASS. Main CI38684751635 and Pages38684751554 PASS. Seven public entry/module/changelog files matched reviewed source byte-for-byte. Owner then explicitly clarified: no space between emoji and name, exactly 🇷🇺FORTUNA. This supersedes the earlier spaced example. Auto-prefill now joins prefix directly to name and removes spacing after an existing leading emoji when initializing an untouched linked editor; manual symbol and internal name spacing remain intact. Tests cover new/existing prefix, repeated bind and internal name spaces. Marker20261015-v061-emblem-emoji2; full follow-up CI/publication pending.


### Emoji no-space format — verified final rollout

PR58 source5e373f5a13477a552adff5b0ccae20adc2aaf7c3 passed full PR CI38685163651; merged20a476318dada49230b350f712a7ef41fd9b0d8f. Main CI38685327283 and Pages build/deploy38685326817 PASS. Public app.html, app-v0601.html, app-v0600.html, team-live-v061.js, team-emblems-v061.js, version-v0600.js and changelog-v061-latest.js returned HTTP200 and matched reviewed source byte-for-byte. Final marker20261015-v061-emblem-emoji2 is live. Final owner format is 🇷🇺FORTUNA with zero separating spaces; internal team-name spaces remain. Existing linked-editor draft normalization and repeated picker selection are covered. No automatic CRM writes; normal Save persists the edited name. Native Telegram/device acceptance remains owner-side. Earlier follow-up-publication-pending note is superseded.


## 15.10.2026 — hide name emoji only beside a loaded linked emblem

Owner confirmed emoji prefill works in Telegram, then reported duplicate emoji +
shield in participant membership pills and CRM team headings (2912/2913). Owner
clarified the condition: only linked teams with an obtained avatar suppress the
name prefix; unlinked teams retain their original emoji name.

The shared emblem renderer now wraps only a leading emoji in a display span.
CSS hides that span only after the actual image load succeeds. Raw textContent,
datasets, full CRM names, editor values, routing and stored Sheet/cache data are
unchanged. Public/admin team headings, membership pills, shared Sosiska names and
live-card titles use this rule. Pending, unknown, failed images and unlinked/RK
teams retain the prefix; image failure, unlink and auth clearing restore it.
No extra game queries, polling or backend changes. Marker20261015-v061-emblem-display1.

125Node checks and six browser fixtures PASS locally. New actual-image regression
covers delayed/successful/broken images, public/admin headings, membership pills,
Sosiska helper/live title, unlinked/RK/unknown fallback, unlink/revocation restore
and unchanged textContent/data-team identity. Existing320/390/768 layouts, editor,
picker, card cache and prefix tests PASS. Full CI/publication pending; native
Telegram acceptance of this display adjustment remains owner-side.


### Conditional emblem/emoji display — verified rollout

PR59 source92304daeaaff5dbf861ceebd5a6194eb64723eb9 passed full PR CI38686868912, merged4f0c091d507aeeb4d0421bb01b2e21172358d844. Main CI38687027724 and Pages build/deploy38687027395 PASS. Eight public entry/module/CSS/changelog files returned HTTP200 and matched reviewed source byte-for-byte. Final marker20261015-v061-emblem-display1 is live. Only linked teams with a successfully loaded actual emblem suppress the display prefix; raw names, editor values, routing and unlinked/failure fallbacks retain the emoji. All six browser fixtures and125Node checks PASS. No backend/data mutation. Native Telegram acceptance of this display change remains owner-side; previous emoji-prefill acceptance was confirmed by owner. Earlier publication-pending note is superseded.


## 15.10.2026 — Sosiska all-time newcomers and departed players

Owner requested «Выбывшие»/«Новенькие» controls for every membership change over
all stored observation history, and red/green roster marking. Existing adjacent-
snapshot joins/exits already used UserId but had no dedicated UI/date event log.
The streaming accumulator now optionally records membership intervals, baseline
identity, first/last observation and latest known member fields. Full-history
frontend opts in; default server/AI statistics payload remains unchanged, with
a regression guarding against membership-event payload inflation. No D1 migration,
new writes/watch jobs, external provider, Apps Script or bot change.

Buttons show unique player counts after complete pagination; each list retains
all observed entries/exits and interval dates, including newcomers who later left
and players who returned. Baseline-only members are not newcomers; same-name
players remain separate by UserId. Current newcomers/returnees are green; absent
historical members appear separately in red without inflating current roster
counts. Historical player click opens recorded activity, not a current-roster
profile lookup. Current live membership determines present/absent UI status.
Date labels explicitly mean changes observed between checks, not exact departure
times; left vs excluded is not inferred. Partial/gapped history is marked as such.
A manual capture refreshes team+period, preserving the chosen roster/history tab.

127Node checks PASS. New browser regression at320/390/768 with all actual entry
CSS covers multi-page history, joins/exits/returns, same names, baseline, red/green
roster, historical drilldown, reopen without duplicates, empty/gapped history and
zero overflow. Full CI/publication pending; native Telegram acceptance owner-side.
Marker20261015-v061-membership1; current version0.6.1 patch.


### Sosiska membership history — verified rollout

PR60 final source92dd83ea480ee2645b82818a441206dd6ce9ac0f (initial d05ad12 plus Russian caption polish) passed PR CI38741642724, mergedceb7b3918df74f268383287b246a0405e8a61a5b. Main CI38741868046 and Pages build/deploy38741867219 PASS. All127Node tests,37workerd/isolation checks and seven browser fixtures PASS. Eight public entry/Sosiska/bundle/CSS/version/changelog files returned HTTP200 and matched reviewed source byte-for-byte. Marker20261015-v061-membership1 is live. Mobile320/390/768 fixture includes capture-refresh with selected membership tab retained; screenshot visually reviewed for readable green return/new and red departed cards. Existing data/history are reused, no new watch activated. Shared membership detail is opt-in; existing backend AI statistics remain unchanged by default. Native Telegram acceptance remains owner-side. Earlier publication-pending note is superseded.


## 15.10.2026 — Sequential admin save repair

Owner video2921 shows Save waiting at least94 seconds. Reproduced frontend stale
snapshot race: a GET started before a successful rename overwrote the committed
name/revision, breaking later saves until reload. Shared client and writer now
guard commit generations, including late consumers of an old in-flight GET.
Known successful rename aliases and local participant memberships follow the new
team name; authoritative server revisions/conflict checks remain mandatory.
Complete returned records commit immediately even without queue metadata.
Unchanged team edits send no write. Removed permanent20s snapshot watchdog;
startup/focus refresh and bounded post-write confirmation remain.

A delayed acknowledgement gets one bounded same-requestId receipt probe using
the existing Apps Script deduplication protocol. Frozen photo/payload are identical;
ambiguous explicit retry keeps the original ID, and changed payload is blocked
until that result is resolved. Form controls are locked during submission, and a
late result cannot close/update another editor. Permanent errors are not replayed.

128Node checks and new actual-module browser fixture PASS; old writer FAILS the
same stale-response reproduction. Fixture includes sequential rename/save,
local membership aliases, no-op, missing queue metadata, lost receipt and frozen
photo. CI now runs eight browser fixtures. Existing legacy admin-delete harness
fails3 tests identically on baseline because it expects12 team columns instead
of13; no Apps Script changes are part of this patch. Full CI/publication pending.
Marker20261015-v061-admin-save1; dynamic writer/photo cache keys explicitly bumped.

Actual Apps Script latency remains unmeasured: Cloud Shell device is offline.
Do not claim server waiting or every save duration solved. No live GAS/Sheets
mutation or backend deployment. Native Telegram acceptance remains owner-side.


### Sequential admin saves — verified frontend rollout and server follow-up

PR61 source1de188d668867568d6e4e0884efc6f0f8db1bc6e passed full PR CI38747435272 and merged2183933a9dca7338df34983dc33745e4ed99bf95. Main CI38747719484 and Pages build/deploy38747720846 PASS:128Node tests,37workerd/isolation checks and eight browser fixtures. All eight public entry/admin-client/writer/photo/version/changelog files returned successfully and matched reviewed source byte-for-byte (one transient URL failure succeeded on retry). Marker20261015-v061-admin-save1 is live. Native Telegram save duration/acceptance is still owner-side.

Cloud Shell reconnected during rollout. Backed up local Apps Script source, ran clasp status then clasp pull (41 files), and verified SHA-256 of live files07/29/30/32/33 matches the existing repository mirror. No live source or deployment change. Exact execution latency remains unmeasured: processes API returned403 insufficient authentication scopes; clasp logs reports no configured GCP project; read-only preflight invocation did not establish execution and returned storage NOT_FOUND through stderr despite CLI exit0. No permission expansion or synthetic CRM mutation. Earlier offline-only explanation is superseded by these observed access limitations. Frontend stale-state failure is reproduced/fixed; do not claim the entire Google latency issue solved.


## 15.10.2026 — Admin photo write conflicts and membership read cost

Owner reports approximately30-second saves after the previous improvement;
screenshot also shows TEAM_PHOTO_STORE_FAILED. Exact message originates in
file32 while storing bytes in private GitHub media, before CRM source mutation.
Fresh clasp status/pull confirms files32/33 equal the reviewed baseline.
A temporary random-token, expiring diagnostic on the existing pinned deployment
measured GitHub repository GET380ms, media directory GET1242ms and Sheet read532ms;
a second probe created/deleted an isolated temporary media file (HTTP201/200,
2203ms). Current token has push permission and primary quota remaining4723.
These probes do not prove the earlier failure was a409 or rule out transient
secondary limits; no actual team or membership was changed by diagnostics.

Source fix: media upsert compares real Git blob SHA and skips identical content;
409 and SHA-related422 conflicts re-read SHA and retry identical bytes, at most
three PUT attempts. Auth, rate limits and other failures are never blindly retried.
Rename cascade and decorated membership repair each read E:AA once instead of
ten slot-specific calls. Only the same matching source cells are written; game,
ambiguity, suffix, journal/revision/locking and photo-first semantics are retained.
Eight focused regressions PASS, including signed byte hashing, no-op media,
immutable conflict retries, bounded/permanent failures and all-five-slot isolation.
Full CI and actual server rollout are verified below. Exact end-to-end latency improvement
is unmeasured; do not claim every30-second wait or photo failure solved.
Marker20261015-v061-admin-media2. Temporary diagnostic source/route must be
removed before final deployment; live mirror and publication checkpoint required.


### Admin media save speed — verified live rollout

PR62 sourcef5a2a473bfa6134fc64fe478c1ce692ae277a847 passed full PR CI38780079496,
mergedd73fd24595c59eda067cc55d239f8de018f21824. Main CI38780473710 and Pages
38780473578 PASS:136Node checks,37workerd/isolation checks, eight browser
fixtures. All eight public entry/admin-client/writer/photo/version/changelog
files match reviewed source byte-for-byte. Marker20261015-v061-admin-media2 live.

After CI PASS, installed only reviewed files07/17 into the existing pinned Apps
Script deployment, preserving all other live modules and deployment URL. Live
isolated media validation: first write1127ms, identical bytes283ms with
unchanged=true (no PUT), cleanup confirmed. Live membership read comparison:
ten existing slot requests3748ms, one E:AA request452ms; reconstructed all-five-
slot values were identical. These are individual-stage measurements, not a full
Telegram save or proof that the owner's earlier failure was a409.

Temporary random-token/expiring diagnostic core branch and file91 were removed
before final deployment121. Fresh pull verifies no temporary route/file remains
and the two reviewed source SHA-256 values match runtime. Existing diagnostic90,
webhooks, bot source, source data and user photos retained. Only isolated private
media probe files were created and removed; no synthetic CRM team writes.
Standard sync-live-apps-script-to-github.sh then succeeded: mirror commit
a894eb1 updates only LIVE_MIRROR_MANIFEST.md; files07/17 already equal deployed
source. Previous publication/rollout-pending note is superseded. Native Telegram
end-to-end duration and photo acceptance remain owner-side.

Additional legacy snapshot/endpoint harness:10/11 passed; one unchanged test
still asserts entry-v1290 although current Wrangler already uses entry-v1420.
This baseline test drift is unrelated to this patch and outside the required CI.


## 15.10.2026 — Readable Sosiska reports and compact hourly profile

Owner screenshots show raw Markdown tables/English field names, wrapped clock
labels/rates and a long expanded full-period roster. Frontend now escapes model
HTML and renders a small Markdown subset (headings, emphasis, lists); old tables
become collapsed labelled row cards. Full-period player roster is collapsed by
default, with per-team open state retained through metric/player rerenders.
Opening a historical player's activity expands the roster automatically. Hourly
buttons have bounded50px height, no shared button margins/padding, one common
unit label and unbroken clock/rate text. Hour click/details and missing-vs-zero
semantics remain intact. Single-team duplicate report text is omitted; differing
legacy per-team report is available in a disclosure.

Only final AI calls receive a readable Russian report contract: four short
sections, at most five key players, Russian terminology, no field dump/tables,
explicit Moscow period boundaries and source-over-summary precedence. Internal
chunks retain raw UserId for correct identity. Final single-team overview reuses
the report grounded in verified period statistics instead of another rewrite.
Comparison still includes every selected team; model/keys/providers unchanged.
Existing stored prose is never silently rewritten or translated. A new analysis
run is required for the new language contract. Prompt instructions reduce but
do not prove absence of hallucinations; no real-provider acceptance claimed.

138Node checks PASS. New browser fixture with all real entry CSS at320/390/768
verifies50-player default collapse/state,24compact cells, one-line clock/rates,
no horizontal overflow, hour drilldown, safe HTML escaping and old/new report
rendering. Membership fixture PASS; chart/history fixture result recorded in
rollout checkpoint. Both hourly and clean new-report screenshots reviewed.
Verified rollout recorded below; marker20261015-v061-readable-analysis1.
No Apps Script, CRM source data, bot prompt, watch activation or game changes.


### Readable Sosiska analysis — verified publication

PR63 final source68e8f2aadc3d1bb025248e92a8b515926299e8b1 (initial760160a)
passed PR CI38783830515 and mergedcf877359bdd01eed48bb15ba04d7fe7bab53b078.
Initial CI caught a fixture waiting on the old DOM during report refresh; fixed
the wait to require the new text and completed render, without production changes.
Main CI38784113024 and Pages38784110122 PASS:138Node tests,37workerd/isolation
checks and nine browser fixtures. Both additional801-snapshot chart/history
fixtures also PASS (zoom/pan/keyboard/pinch/player isolation). All eight public
entry/Sosiska/bundle/CSS/version/changelog files match reviewed source bytes.
Marker20261015-v061-readable-analysis1 is live.

Worker publication independently confirmed by production Cloudflare Workers
Builds check116591812617 for the exact merge SHA:success, build
bf72353b-1593-49c1-a700-9fb6bda97597, Version ID
19e6402c-51f1-40bd-b088-a017f326122e (completed18:16UTC).
Health returns200/legacy1.41.0 with a browser User-Agent and frontend Origin;
health remains delegated to the existing wrapper and is not the release marker.
Python's default User-Agent received Cloudflare1010, not an application failure.

Manual pinned-source deploy was started after CI PASS, then Commander stopped
responding; its process2970 result and active-version/binding comparison were
not recovered. Before deployment, all13bindings and active version
bf57982d-f513-456c-837e-6899dbcf1ba7 were backed up privately. The manual
source68e8 and merged source have identical runtime code; production Workers
Builds success and its version above supersede the earlier unconfirmed-rollout
note. Do not blindly redeploy on resume; inspect /tmp/readable-worker-* receipts
and current management version if needed. No secret values copied into docs.

Final model instruction applies on a NEW analysis run. Existing stored prose
retains its facts/text and gets safe layout only. No real-provider or native
Telegram semantic acceptance is claimed; owner should rerun the analysis to
review the new Russian report. No new watches, game state, CRM writes, Apps
Script deployment or bot prompt changes in this task.

### RM missing emblem repair15.10.2026
15 tracked empty WebPs restored from original supplied catalogue screenshots.
Emblem image URLs now include version20261015-emblem-repair1. Existing valid
assets unchanged. CI enforces complete RIFF/WebP files and real browser decode
of every catalogue image; no backend or CRM data change.

### One-line team directory titles15.10.2026
Directory title occupies full card width above screenshot/active-team badge.
Names from owner screenshots fit one line at320/390/768. Extreme-length names
use ellipsis with unchanged raw CRM identity. New full-CSS browser regression
included in CI. Release marker20261015-v061-team-title1.

### Bounded team-card refresh15.10.2026
Marker20261015-v061-team-load1. Whole frontend live-card/helper reads bounded45s;
slow status10s; backend current CRM auth/body15s + game/body25s. Pending reads
release on timeout, late answers cannot overwrite fresh cache, saved cards stay
visible and refresh recovers. Busy session gets separate429 explanation without
immediate replay. Agent source confirms snapshots/cards serialize on one session;
actual FORTUNA capture overlap is unverified (no connected Commander devices).
142Node tests and new loading plus existing cache/card/emblem browser tests PASS.


### Live production D1 index build — 2026-11-06 16:07 UTC

Ran the exact deployed buildCompetitionIndexV1 builder against the production Cloudflare D1 database (one D1 API query; no write). Result: ok=true, partial=false, 2,776 standard competition records, 11,435 team rows, 2,014 final and 754 intermediate results, 92 review records; RM 2,213 / RK 560; 0 epic records; 0 malformed results; 28,144 D1 rows read; serialized index size 7,092,492 bytes. Search-key spot checks: JoyBand 42 matches, Avengers 4. Latest Telegram publication timestamp in index: 2026-11-06T15:34:28Z.

Important distinction: this validates the live D1-to-index builder and current source data. It does not itself write the production KV cache. The first request authenticated with a real Telegram admin session to the deployed Gateway endpoint will perform the KV refresh. The actual Telegram admin-session UI acceptance remains pending.


## 2026-11-23 — Папки отслеживаемых команд, кандидат0.6.18
Implemented RM/RK folder create, named multi-selection, open, rename/edit/move,
delete preserving monitoring/history. Durable shared admin metadata, game-isolated
keys in a separate named instance of the existing DO class; no new binding or
migration. Same signed admin gate, serialized revision conflicts409, no automatic
write replay. See docs/WATCH_FOLDERS_20261123.md for exact scope and rollout.
Application contracts352/352 PASS; browser both games320/390/768 PASS; existing
chart player profile browser suite PASS. Mandatory CI pending. SOURCE/OFFLINE_PASS,
not published; production unchanged. New entrypointapp-v0618.html and matching
changelog retain installed Mayak/battle/music modules and Telegram query/hash.
