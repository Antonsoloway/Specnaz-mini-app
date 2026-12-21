## 22.12.2026 — v0.6.37 / Worker 1.50.2: подписи «Спецназ» — исключение администраторов (PUBLISHED)
Владелец уточнил: администраторам и владельцу ЧП подпись «Спецназ» не положена независимо от очков; они остаются получателями напоминаний о других участниках. Порог 14 для обычных участников сохраняется. Серверный модуль 41_SPECNAZ14_REMINDERS.js до ограниченной проверки 12 кандидатов сверяет все подходящие raw Telegram ID со свежим getChatAdministrators и переводит старые pending записи админов в exempt_admin; свежий getChatMember также проверяет статус. Снятие роли возвращает участника к проверке тега с приоритетом. Не изменяются очки, chatState, подписи, таблицы, webhook, Worker, UI, права и расписание.
Source d91fe997eacce86aa3d9ec16d0caf9a9ea53d302 / PR143 / merge e82bbfe2db2e5ff094866cff5f879e155fb6834d. 7/7 targeted, 438/438 application; Sosiska workerd/browser CI 50901962929 SUCCESS. CRM-source CI 50901962916: 90/116 проходов и те же 26 заранее зафиксированных legacy failures, точное совпадение имён с baseline 50886592817, новых сбоев нет. GAS HEAD push 00:27:02 МСК после clasp status и backup O:/chat gpt/Codex/temp/specnaz14-admin-fix-before-20261222-002620; повторный pull всех 44 файлов совпал с кандидатом, единственный изменённый файл 41_SPECNAZ14_REMINDERS.js, inventory webapp deployment неизменен. Live mirror исправленного модуля соответствует опубликованному коду; остальные файлы не синхронизировались взамен несвязанных изменений. Actual private admin snapshot 00:28:36 МСК: 3 → 1, обе ошибочные записи администраторов исчезли, обычный участник с 14 баллами остался. Нативная приёмка/Telegram DM отдельно не проверялись; frontend v0.6.37 и Worker 1.50.2 не изменены.

## 21.12.2026 — v0.6.35 / Worker 1.50.1 (candidate): ручная очистка истории
Владелец отдельно подтвердил: при ручном отключении любого из двух режимов RM/RK остановить оба и полностью очистить историю выбранной команды, опубликовать после проверки. Ручное отключение больше не сохраняет архив. Обе управляющие операции идут в прежний durable coordinator `spy-public-v1`, фиксируют единственный pending purge по точной паре game/teamId; отключение логическое сразу, физическая очистка существующей процедуры через alarm (с повтором после недоступности). Повторный stop во время очистки не меняет срок повтора, новый watch/capture и чтение закрыты до завершения. Публичные и обычные снимки, метаданные истории, производные отчёты очищаются; другие команды и игры не затрагиваются. Малые служебные метки ревокации защищают старые ссылки; они не являются архивами и не лимитируют число активных отслеживаний. При недоступности coordinator ручное отключение не переходит в старый режим сохранения истории. В UI подтверждение безвозвратного действия и сброс локальных кэшей после успешного запроса. Ранее скачанные файлы отозвать нельзя. Live RM agent 3a0162a9-db65-4191-b048-cfa4d14a4efe уже поддерживает purge; отдельный релиз агента не требуется; остальные функции и секреты не менять. База main bdcf24ed4d263544014dc8850de9035925533408, rollback Worker ab153528-739a-4cb2-b73e-3747bc73d73e; ожидается полная CI и публикация.

## 21.12.2026 — кандидат 0.6.34 / Worker 1.50.0: срок отслеживания
Настраиваемый срок RM/RK обычного и публичного слежения; 80 часов по умолчанию, ранее включённое бессрочно. При истечении любого срока оба режима выбранной пары игра/teamId отключаются, архивы и производные отчёты очищаются. Кандидат, статус публикации проверяется отдельно. См. docs/TRACKING_EXPIRY_20261221.md.

## 12.12.2026 — кандидат v0.6.33 / Worker 1.49.0: полная история Шпиона (НЕ опубликовано)
По уточнению владельца включение публичного отслеживания должно открывать весь накопленный архив именно опубликованной пары (игра, teamId), а не только новые наблюдения. Существующий opt-in и свежая проверка членства сохраняются. Два архива объединяются по исходным UTC-временам, при точном совпадении используется снимок Сосиски. Независимые публичные наблюдения, прежние и выбывшие игроки, графики, экспорт, анализ остаются доступными; приватные метрики, другие команды и управление не раскрываются. Старые данные и расписания не изменяются.
Причина пустых карточек: GET преобразовывался во внутренний POST без обязательного JSON Content-Type; устранено. Общий viewer сохраняется. Добавлен отдельный быстрый запрос последнего снимка, не индексирующий весь архив для списка/карточки. Длинный индекс строится порциями до 40 запросов к источнику/8 секунд до следующего вызова; браузер повторяет только явный SPY_HISTORY_PREPARING в пределах общего таймаута и не повторяет отказ в доступе. Прогресс в памяти ограничен 8 командами/4 ревизиями каждой, холодный рестарт может начать индексацию снова. Фиксированная пара голов архивов проверяется перед пагинацией, выдуманные будущие номера отклоняются.
Предыдущий кандидат3620494: CI Mini App48978862967 SUCCESS, Sosiska48978862979 SUCCESS (workerd/browser). Дополненный кандидат: 413/413 локальных app contracts PASS, 12/12 public-spy, fixture 1001 private snapshots PASS; браузерная проверка общего viewer 320/390/768 PASS, включая две страницы, повтор после SPY_HISTORY_PREPARING, реально заполненное поле профиля. Точное новое app-v0633 и Worker1.49 ещё требуют итогового CI и production readback. Native Telegram и реальный сетевой cold-start длинного архива не подтверждены. Не утверждать публикацию до проверки. PR134, docs/PUBLIC_SPY_HISTORY_20261212.md; рабочая копия на ПК O:/chat gpt/Codex/release-candidates/spy-history-profile-20261212.

## 12.12.2026 — v0.6.31 / Worker1.48: Шпион с общим интерфейсом Сосиски

Владелец отверг упрощённый viewer0.6.30: потребовал точно такой же вид и обычные функции Сосиски без включения/отключения/интервала; отдельно уточнил подпись плитки «Шпион / Отслеживание соперников». Реализован publicMode в существующем sosiska-v061.js, а не отдельная копия графиков. spy-v0631.js — транспортный адаптер и вход в общий viewer.

Сохранены публичные графики команды/игроков, совмещённые уровни и короны/кубки, состав/активность, профили, выбывшие/новенькие, журнал снимков, сравнение опубликованных команд, ИИ-анализ публичной истории, date-range JSON-export. Нет watch/unwatch/quick-watch/capture/interval input/folder edits/admin-public controls. Переключение RM/RK сохраняет public mode; открытие обычной Сосиски возвращает admin mode. Серверный allowlist не разрешает tracking mutations даже при forged DOM.

Новый `/spy?view=sosiska` выдаёт совместимые snapshot/changes только из существующего публичного DO. Старые записи и текущие публичные watches сохраняются. Новые записи дополнены allowlist метаданными команды; отсутствовавшие ранее поля показываются как неизвестные, а не берутся из private history. ProfileID должен встречаться в публичной истории выбранной опубликованной команды. AI работает в отдельных named objects spy-analysis-rm-v1/rk-v1 существующего класса; после рестарта читает только public history, RK prompt различает кубки и короны. Каждая команда готового отчёта должна всё ещё быть опубликована. Экспорт требует подписанную member session и повторно проверяет публикацию при стриминге. Owner/private metrics остаются закрытыми. Gateway/agent настройки и private watches не менялись.

PR131 merge5dcd46da06fd2d8169731ac96423ed58b8860c52; итоговый source01a6cf8c8d6ac97a0ea08b8a9ea00190c004e484. Entrypointapp-v0631.html, launch/cache-bust20261212-spy3, changelog-v0631.js, worker/src/entry-v1480.js. Подробнее docs/PUBLIC_SPY_SHARED_VIEW_20261212.md; новый постоянный инвариант в RELEASE_RULES.md — один общий viewer.

409application contracts PASS. workerd/SQLite с257fixture-участниками: новый view/baseline и права PASS. Unit: legacy public history -> accumulator, date export, private-ID/mutation denial, все команды отчёта, изолированный AI namespace/cold start/RK meaning PASS. Chromium320/390/768 RM+RK: combined metrics, roster/profile/new/left/history/export, hidden management, forged capture без admin API, затем обычные admin public toggles PASS. Existing private chart players and folders browser suites PASS. Визуально просмотрена карточка общего публичного viewer. Предыдущий full CI48971899673 SUCCESS; финальный409/runtime/browser CI48972295795/48972295745 SUCCESS; main48972849293/48972849277 SUCCESS; Pages48972849320 SUCCESS.

PUBLISHED: Worker1.48.0, versionb3893ba1-3ebc-464d-b24d-59f6b5b5cc1f, deploymentb3e99305-2d1e-4a11-abb3-fb3a57903d9e, 100%, 2026-12-12T12:12:19.213176Z. Все19bindings полностью совпали с before-state; before/after сохранены на ПК в Codex/temp/royal-crm-miniapp-api-spy631-*.json. Pages48972849320 SUCCESS; HTTP200/SHA-256 readback14/14 файлов совпал с итоговой сборкой. Принудительно не включали/отключали реальные команды; существующая публикацияsaif, которую пользователь показал в live0.6.30, остаётся на своём интервале. Нативная Telegram-приёмка0.6.31 не подменяется fixture-тестами. Старые отдельные сбои связи/Android message navigation не объявляются решёнными этим выпуском.

## 12.12.2026 — v0.6.30 / Worker1.47: база битв участникам и «Шпион»

Пользователь явно открыл обычную базу битв всем подтверждённым участникам приложения. Новые `/battle-base` и `/verify-battle-session` требуют подписанную сессию, живое членство Telegram и CRM chatState. `/admin-battle-base`, `/verify-admin-session` и другие admin API остаются закрытыми для участников. Owner/epic данные не публикуются.

На главной справа от «Проекты» под «Спецназом» добавлен «Шпион» с исходной картинкой пользователя assets/spy-agent.jpg. Участники выбирают RM/RK, смотрят опубликованные снимки, листают историю и скачивают JSON. В существующих админских агентах RM/RK добавлено отдельное публичное отслеживание с интервалом1–10080мин/default60 и отключением. Приватные снимки/расписания не читаются и не меняются; реальных команд автоматически не публиковали. Отдельный DO spy-public-v1 в существующем binding; allowlist игровых полей без Telegram-ID/секретов/HelpCount/owner metrics. Отключение блокирует чтение и download с проверкой publication generation на каждой странице. Новый admin-spy использует свежий getProtectedReadContext, не старый authorizeAdmin с TTL60сек.

Source PR130, merge38d7b01e7510d5c3ff7ceb94340d76bc950a5791; итоговое оформление/правила cb4cda070f1def250bea988f8875779fabaf8d07. Entrypoint app-v0630.html, launch build20261212-spy2, CSS spy-v0630.css?20261212-spy2. Остальные новые модули/cache-bust spy1; Telegram navigation v0629 сохранён. Подробнее docs/PUBLIC_SPY_20261212.md.

Production API опубликован: Worker1.47.0, version61b824f9-1934-4b4a-a29a-c8aa4255c9d1, deployment01b81417-ec40-4fc3-887b-1e92a2d9853d, 100%, 2026-12-12T11:11:39.821784Z. Все19 имён bindings сохранены. Gateway code не перевыкатывали из устаревшего GitHub main: проверен фактический runtime, standard-only фильтр сохраняется. Единственное изменение из110bindings — COMPETITION_ADMIN_VERIFY_URL на Mini App /verify-battle-session; остальные bindings побайтово равны before/after API payload. Gateway deploymentdd248713-cf39-4059-b182-5c9f98d8ae98, versiona6cb4e43-9f5e-44fe-b361-de13bc515127, 100%, 11:12:48.136674Z. Полные before/after JSON без публикации секретов сохранены на ПК в Codex/temp/*-spy630-*.json.

405 application contracts PASS, dry-run PASS; workerd/SQLite с257fixture-участниками: member archive/callback, строгий admin gate, publish/read/download/unpublish, forged token/exit/origin PASS. Chromium320/390/768: настоящая страница0630, место/картинка, member archive, безопасный текст, JSON-download, RM/RK admin controls, отсутствие private mutations и горизонтального overflow PASS. После визуального просмотра стандартные кнопки заменены тёмными, проверен computed color; повтор405+browser PASS. Integrated startup fast/slow admin/member/denied PASS. PR CI48966724035 и48966724014 SUCCESS. Первый Pages48967383311 SUCCESS; финальная проверка и публикация оформления48967767694: SUCCESS. SHA-256 HTTP readback всех12основных файлов/entrypoints/картинки совпал с проверенной сборкой; итоговый CSS имеет тёмное оформление.

Дополнение к очереди: source fde0050697c79a7bbb37f72f77d63265836461f4 убирает лишнюю минуту после bounded batch4 при оставшихся due-командах. Остаток запускается через1сек, интервалы каждой команды сохраняются. Новый сценарий6команд подтверждён; итоговые406contracts PASS, повторный real workerd PASS. Финальный runtime: version833af890-5891-42b2-85a3-15998824f04f, deployment1af57654-93c5-4c3e-9237-34c5c402256f, 100%, 2026-12-12T11:26:25.279169Z. Все19Mini App и110Gateway bindings идентичны состоянию после согласованной смены callback. Финальные CI48968138065/48968137982 SUCCESS, Pages48968137995 SUCCESS; повторный HTTP200/SHA-256 readback12/12 совпал с итоговыми web-файлами.

Границы доказательств: внешние game/API ответы в workerd/browser fixture контролируемые. Реальный relay auth-denial проверяется CI; реальной подписанной сессии владельца в этом прогоне нет. Прямые HTTP-probes Worker/relay с ПК завершились TLS/connect timeout; это не доказательство серверной неисправности и не отменяет подтверждённый management deploy. Ранее заявленный сбой связи агентов и приёмка Android Telegram links остаются отдельными открытыми пунктами. Не объявлять их решёнными этим релизом.

## 11.12.2026 — RM/RK and battle-base connectivity incident: partial recovery

Owner screenshot 21:44 MSK shows both home agent cards «Нет связи», no levels; reports battle base unavailable. Actual protected API error/body and fresh signed-user request have not yet been captured. Do not equate this home label with both game accounts being proven offline.

Live PC HTTP: Mini App Worker and Pages relay /health 200/version1.46.0; Gateway /health 200; RM and RK upstream /health 401 without their private keys confirms network reachability only. All Mini App RM/RK secret bindings present. Gateway COMPETITION_RESULTS_ENABLED=1 and callback points at Mini App /verify-admin-session. Gateway D1 SELECT name FROM sqlite_master LIMIT 1 succeeded (1 row read,0 writes). KV competition-index-v1 generated 2026-12-11T14:35:41.932Z contains 3427 records (3284 parsed, 143 review), previous build 35039 D1 rows read. No database/index data changed.

Confirmed live RM service binding RM_NETWORK_ENABLED=0; RK_NETWORK_ENABLED=1. Enabled RM network to 1 using settings PATCH with every other binding inherited. Saved exact before/after settings privately on PC at O:/chat gpt/Codex/temp/rm-network-incident-20261211-before.json and -after.json; all 9 binding names preserved. No key rotation, session/account/level/history/interval edits. New RM deployment 2d196350-d6cc-4920-bf4b-9c2f68c01efc at 2026-12-11T18:55:25.516Z, version dcd32487-f47b-4f00-b449-263b93d5c4a8 at 100%. This confirms configuration restoration, NOT a successful live authenticated game read. Previous RM deployment was 2026-11-21, so do not claim the flag changed today or blame today's Mini App frontend release. Worker Mini App remains 1.46/frontend 0.6.29; no new code release.

OAuth refreshed with existing Wrangler whoami; Workers management reads and settings update succeeded. Persisted telemetry query returned 403 due token scope; live tail worked and saw only our /health 200 probes, not the owner's protected requests. Temporary tail sessions 32184/18980 were stopped after inspection. Need reconnect tail when reproducing; user was asked to open battle base/home and provide its exact error. RK functionality and battle-base failure cause remain unresolved. Do not report full recovery from public health or RM flag alone.

## 11.12.2026 — v0.6.29: Android private-post route with native sheet minimization

User instructed to continue fixing after confirming first navigation auto-minimizes, repeats navigate underneath the expanded sheet. Prior blanket conclusion that no fix can exist because no minimize API was incorrect: minimization is a side effect of the selected native navigation path.

Source trace in official Android client: LaunchActivity.openTopicRequest same-dialog/topic branch only scrollToMessageId. By contrast tg://openmessage chat_id/message_id branch presents ChatActivity and invokes dismissAllWeb; sheets use dismiss(true), preserving Mini Apps in tabs. BotWebViewContainer.onCreateWindow passes a fresh child WebView to native routing; this avoids main-frame tg: protocol restrictions. Internal route is Android-specific and not a portable documented Mini App API.

New telegram-message-links-v0629.js converts only Android private c/channel/(topic/)message links with optional thread/single parameters to a fresh window.open(tg://openmessage?chat_id=...&message_id=...,'_blank'). Original href remains unchanged. Public links, comments/media/unknown parameters and other platforms retain prior routing. No WebApp.close, reload, timers, duplicate automatic calls, authorization/cache/award/Worker changes. Numeric target chat/message retained; native client controls topic versus aggregate group layout. Null popup handle is not used as a failure signal because native handoff may return null.

400 app contracts PASS. Chromium 320/390/768 PASS: existing SDK and main-frame route coverage, six new popup requests, exact chat/post IDs and original href retained, close is not called. Browser mocks popup/native interception and cannot establish real Android sheet minimization. On-phone acceptance is mandatory before calling this resolved; prior release mock tests were insufficient. PR #129 merge 57d5cdc6f4ffb7d4ce2176bc1ce4d54b19078c0a, source 407305a4de726e0ea85614a01ec0672d377a7b5b. PUBLISHED: Pages run 48813494608 SUCCESS (release gate, complete application regressions and publish); Sosiska run 48813494683 SUCCESS. Public HTTP readback matches all five changed frontend files. Worker 1.46 unchanged. Phone acceptance still pending: load 0.6.29 once, open several private-source messages with return between opens, verify each hides the sheet and the lower app tab restores existing screen. Do not mark fixed from browser fixtures alone.

## 11.12.2026 — owner CONFIRMED message opens underneath expanded Mini App

Owner answered: «Переходит на новое если свернуть, но само не сворачивается». Thus destination navigation succeeds; the defect is exposing the target chat by minimizing the native Telegram sheet. The previous question is resolved. Source-link rewriting/SDK invocation tests were targeting the wrong symptom. No new functional release is justified by these tests.

Rechecked current official Mini App API and Web events documentation: expand() expands; close() closes; enableVerticalSwipes allows user gestures. There is no documented programmatic minimize method. Android LaunchActivity.openTopicRequest same-dialog/topic branch scrolls existing ChatActivity without presenting a new fragment, consistent with the observed native sheet remaining over it. Keep diagnosis separate from any claim that all Telegram clients/builds behave identically. Do not implement close/relaunch as an invisible substitute for preserving the minimized app. Current manual workaround: tap the upper minimize arrow after opening a message; no app restart is needed. Native automatic minimization remains unresolved.

## 11.12.2026 — v0.6.28 REJECTED by owner; video evidence, diagnosis incomplete

Owner supplied 3482.mp4 showing the visible 0.6.28 build. First battle source opens the БАЗА СПЕЦНАЗА forum topic and minimizes Mini App; after restoring Mini App, repeated source taps show a progress indicator but do not expose the chat. Scrolling continues normally. Do not call 0.6.27 or 0.6.28 fixes accepted. Prior controlled browser SDK/interception fixtures do not reproduce native Telegram sheet behavior.

Read official Android LaunchActivity.openTopicRequest: when last ChatActivity already matches target dialog/topic, it calls scrollToMessageId directly; the other branch constructs/presents ChatActivity. This may leave the expanded Mini App over the target message. Hypothesis, not confirmed on owner's device. Asked owner to minimize with the top arrow after a failed tap and report whether the intended message is already visible underneath; answer pending. Need this evidence before selecting another navigation change. Telegram WebApp.close destroys/closes rather than providing a documented minimize operation; do not silently substitute closing/relaunching for a fix. No additional frontend/Worker release made in this investigation.

## 11.12.2026 — v0.6.28: Android main-frame Telegram navigation

Owner rejected v0.6.27: repeat opens still fail and confirmed the displayed build is 0.6.27. Previous repeated-SDK-call browser tests were not evidence that the native Android problem was solved. Do not report that release as accepted.

For Telegram WebApp platform android only, the shared click handler now calls location.assign on the original normalized HTTPS t.me destination. Telegram Android's shouldOverrideUrlLoading handles approved HTTPS Telegram navigation through onOpenUri with suppressPopup=false, bypassing web_app_open_tg_link and target=_blank. Other clients keep SDK handling. No tg:// conversion: Android's default webAppAllowedProtocols is http/https, so tg:// is not a reliable alternate path. Source research: official Telegram Android BotWebViewContainer.java and MessagesController.java, plus core.telegram.org/api/links. The user's exact native state has not been captured; this is a distinct routing correction, not a proved diagnosis of that state.

No reload, timed retry, URL lock, Worker deployment, authorization, data/cache or achievement changes. Complete message/topic/comment/media query destinations stay intact. New app-v0628.html and changelog-v0628.js retain all prior release history.

399 app contracts PASS. Chromium 320/390/768 PASS: repeated existing SDK paths; Android performs six actual main-frame HTTPS requests when the SDK throws, exact URLs retained and document retained by simulated interception (HTTP204). This models the URL interception; it does not execute Android Telegram. Real phone acceptance remains pending.

PR #128 merge 8d20b25fefbf6e317fc91f65286361fe6b5a3e9e; source 8e59c531a5cced2197a1de7eb506f86690ab7ba9. PUBLISHED: Pages run 48805173720 SUCCESS (release gate, complete application regressions, publish); Sosiska run 48805173705 SUCCESS. Public HTTP readback matches all five changed frontend files. Worker 1.46 unchanged. Await actual Android phone acceptance; owner should reopen once to load 0.6.28 then try repeated message opens without reopening.

## 11.12.2026 — v0.6.27: repeatable Telegram message links

Owner reported source links work once, then stop after returning from Telegram, in both battle base and Specnaz history. Battle-base anchors used target=_blank; history had a separate touchend/click router with a 900ms URL dedup window. The precise native Android failure was not captured; these inconsistent navigation routes were replaced, rather than claiming a reproduced native-client diagnosis.

New telegram-message-links-v0627.js owns t.me/telegram.me anchor clicks at window capture before SDK/legacy document routers. It resolves the current WebApp object on every click and invokes openTelegramLink with force_request:true; exact message/thread query is retained. No touchend cancellation, per-URL lock, delayed retry or lifecycle dependency. External/modified/download links are left alone; real href remains available when the bridge is absent or throws. The old history-link-reliability-v061-v2.js is excluded only from the current entrypoint; all prior releases stay intact. Worker 1.46, battle-base data/cache and achievements are unchanged.

PR #127 merged 56c829d7f1c4f46996d70578c6cba83028a7f35c; candidate 927776235cdbbd14de75199bcb9602069f3ad676. 396 app contracts PASS. Chromium fixture at 320/390/768 PASS: six alternating touch opens without any return events, repeated mouse/keyboard opens, lifecycle events, replacing SDK object, external isolation and exception fallback. The browser mocks the native bridge; real Android Telegram repeated navigation acceptance remains pending.

PUBLISHED: Pages run 48791737238 SUCCESS (release gate, complete application regressions, publish); Sosiska run 48791737150 SUCCESS. Public HTTP readback exactly matches app.html, index.html, app-v0627.html, changelog-v0627.js and telegram-message-links-v0627.js. Worker 1.46 was not redeployed. Reopen once to load 0.6.27; subsequent source-link opens should preserve the existing app screen.

## 11.12.2026 — v0.6.26 / Worker 1.46: battle-base reliability

Owner reported intermittent WORKER_TIMEOUT while opening the battle archive. Client cutoff was 5 seconds while the source index fetch can take 25 seconds plus fresh admin authorization. Battle-base transport now has a separate 35-second budget and never falls back to GAS. Other route budgets are unchanged.

The archive keeps successful filter-specific pages in memory within the current authenticated session, displays them while refreshing, and preserves them on transient failure. Uncached filters do not inherit unrelated results; session changes and definitive authorization failures clear private views. Worker fetch/body parsing has a real bounded deadline. A failed refresh may serve an existing index up to seven days old, marked stale, without advancing its age; fresh admin authorization remains mandatory on every request. Gateway401/403 never uses stale fallback. No D1 migration, binding, secret, account-plan or award-registry change.

Candidate 5e5f48d; PR #126 merged 05eca432961dd6c1e90c4521bbb3bc83669f429c. 396 app contracts PASS. Actual transport/browser fixtures at 320/390/768 PASS, including a 5500ms first response, retained results on 503/reopen, filter isolation and 403/session purge. These are controlled fixtures, not real signed-account production acceptance.

Pages run 48789058351 completed SUCCESS: release gate, complete application regressions and publication. Sosiska run 48789058370 SUCCESS. Public HTTP readback matches all seven changed frontend files. Wrangler deploy exit0, Worker 1.46.0 version 10fdc616-5bca-4799-b1ef-3e26a168dc51. Active entrypoint app-v0626.html / changelog-v0626.js; permanent redirects preserve Telegram query/hash. No real signed-phone production acceptance or live health readback is claimed. Cloudflare deployment da85f3f6-51b4-4584-8d7a-4f4d658f8d3e confirms 100% rollout at 16:13:20 MSK.

## 11.12.2026 — v0.6.25 / Worker 1.45 PUBLISHED: resilient membership verification

Owner reported MEMBERSHIP_UNAVAILABLE on a second phone and confirmed both phones use the same Telegram account. Existing code allowed a single 2.5-second Telegram probe; frontend transport retried network exceptions but returned this HTTP503 directly to the fatal screen. The exact upstream error of the phone incident was not captured, so retry hardening is not proof of that specific Bot API failure category.

Worker now performs at most two live probes for transient network/timeout/upstream/malformed/short-rate-limit failures, with an actual deadline around fetch AND body reading. Definitive member/left/kicked/restricted/admin decisions and permanent errors do not retry. Only pending probes coalesce; no completed permission verdict is cached. The client retries only retryable MEMBERSHIP_UNAVAILABLE once; invalid signatures, membership denials and permanent failures remain closed. Existing CRM, Telegram signature and live admin/member checks remain mandatory.

Owner explicitly confirmed achievements save correctly and narrowed scope to login. Award-save integration drafts were excluded: admin-achievements-v061.js, admin-write-v0600-v3.js and version-v0614.js are byte-identical to the prior release. No award was assigned or removed. The earlier combined candidate ae6f543 was not merged or deployed.

PR #125 merged 8138beb2b6a38b073afc5e539b0f60d8eb7b8bd3. Pages run 48760824756 completed SUCCESS: gate, complete browser regressions, publish. 389 app contracts PASS on executor and PC; actual full-app startup browser fixture recovers after temporary membership503 and verifies normal/primary-offline startup. Workerd protected-read and existing isolation regressions PASS. Public HTTP comparison matches all five changed frontend files. Active app-v0625 / changelog-v0625; cached startup and all award/profile/team UI preserved.

Wrangler deploy exit0; Worker 1.45.0, version aa69b3ae-2c08-40e0-9b70-dc9fca9608f2. Cloudflare deployment5295c3da-5b63-463a-ba9c-7569dc15c9e8 confirmed 100% rollout at 13:12:53 MSK. No bindings, migrations, secrets, quotas or account-plan changes. Direct relay health read from executor returned HTTP403; do not claim real signed-phone acceptance or live health readback from that attempt. User has been asked to reopen the second phone and report the result; acceptance remains pending.

## 10.12.2026 — v0.6.24 PUBLISHED: own awards and admin award management

Owner requested awards on Home and My Profile, corresponding achievement/team links, and restoration of manual MAYAK/MAYAK2 grant/revoke controls. Own project awards now derive from the unique participant matched to the verified raw Telegram ID in the existing public snapshot. Both badges use the shared 112x36 capsule styles and open their projects; existing rank badge opens its directory. Home and My Profile team links pin raw team/game metadata before emblem decoration and preserve canonical game/name resolution. No extra backend reads for displaying own awards.

Root cause of missing admin awards: admin-achievements-v061.js was gated to exactly 0.6.1. Enabled its compatible 0.6.x contract and added current/future/incompatible-build regression checks. The editor retains the server catalog plus both MAYAK definitions, existing authenticated /admin-achievements writes and journal, and updates local badges only after successful save. Grant/remove independently, removal of both, regrant and denied-write preservation verified through the actual editor UI with controlled API responses. The real private catalog (SHA501149eaeb1a049f41f055cec4ff87873216843f) contains both active codes. No real participant award was changed in this feature release. Worker 1.44 and cached startup unchanged.

PR #124 merged c75b53ec292621150aa1ecdcbfcf3b803c41d7d8; final tested source ac64b0bc9d760905a0545432764a855b1a814030. Pages run 48616574516: release gate, complete browser regressions and publication SUCCESS. 377 app contracts PASS; full Home/My Profile/project/rank/team navigation, Back, member/admin, editor grant/revoke/server-denial and immediate badge removal tests PASS at 320/390/768. Public HTTP readback matches all nine changed public files. Active app-v0624 / changelog-v0624 / self-achievements-v0624.css; modified shared profile/project/team-link/admin-awards modules use fresh versioned URLs. Permanent redirects preserve Telegram launch query/hash.

Earlier CI attempts were blocked by test targeting: new hidden Home project buttons made old global selectors ambiguous, then the admin test clicked the centre of a summary containing an independent team link. Tests now scope project navigation to #panel and click the participant name before awaiting its dedicated admin profile. Complete cache/navigation/image/offline/denial regressions rerun successfully; no product rollback or access weakening.

## 10.12.2026 — v0.6.23 PUBLISHED: uniform award capsules and single-line team names

Owner reported that equal 36px DOM heights still looked different and requested common width based on the longest award. All small list award capsules now share 112x36px. MAYAK typography is explicit; MAYAK2 original PNG is unchanged, while CSS compensates transparent padding using visible capsule bounds (x5..619,y29..208 of 626x216), preserving the lighthouse ornament above the capsule. Awards remain left aligned; identity and teams remain right aligned.

Owner also reported wrapped team names. New participant-team-title-v0623.js fits complete membership titles to their available width with the game emblem on the same line. Refit on panel changes, width changes, font completion and late image load. No text/identity/link changes, ellipsis or additional network requests. Cached startup and Worker 1.44 unchanged.

PR #123 merged as a598fb8f2551a73191e7c64b37ded96d69381684. Pages run 48609012597 completed SUCCESS (gate, complete browser regressions, publish). 375 contracts PASS. Chromium 320/390/768 checks PASS: identical 112x36 award rectangles/left edges, no horizontal overflow, full long membership title on one line including late-loaded native game emblem. Actual screenshots inspected. Production HTTP readback matches all six changed public files. Active app-v0623 / changelog-v0623 / participant-alignment-v0623.css / participant-team-title-v0623.js. Permanent redirects preserve Telegram query/hash.

## 10.12.2026 — v0.6.22 PUBLISHED: participant award alignment

Owner confirmed Worker 1.44 restored all reported team refresh/media functionality. Frontend release PR #122 plus hero-wrapper correction 497bebfbbfdeb641506841de1c4ee7fb469016b7 is published: Pages run 48605568140 release-gate, application-regressions and publish all SUCCESS. Active app-v0622.html / changelog-v0622.js / participant-alignment-v0622.css (align2). Permanent redirects retain complete Telegram query/hash. Awards use 36px boxes aligned left; avatar shares the left column, names/contact/team information align right. Long identity text flows independently beside awards; hero place/score layout is retained. Cached startup and Worker 1.44 unchanged.

375 contracts PASS; final Chromium fixture checks at 320/390/768 PASS, including long identity, MAYAK/MAYAK2 and rank award stack; additional heroes/directory screenshots checked. No overflow and equal award box heights/left edges confirmed. Full automated browser regression suite PASS. Direct Windows browser navigation to production timed out; this is not claimed as real signed production-account testing. Production static HTTP comparison verifies all five changed public files against reviewed source. Complete CURRENT_STATE/WORK_HISTORY texts restored from local checkpoint after previous documentation upload truncation.

## 10.12.2026 — Participant alignment 0.6.22

Owner confirmed all game refresh/media functionality works after Worker 1.44. Authenticated production acceptance is now confirmed by owner. Requested equal achievement heights with left-aligned awards and right-aligned identity/team information. Frontend-only 0.6.22 candidate adds scoped participant-list layout, preserves badge art and all independent profile/team/contact actions, cached startup and Worker 1.44. Browser verification and publication pending.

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

The authenticated snapshot now reads a bounded cached private CRM projection and returns only authoritative team F specnaz total, distinct scored-member count, I activityBase and J activityOutside. No private participant/editor/journal or agent event/help payload is exposed. Public response counters are recomputed from authorized current participant memberships, inactive/empty teams are removed on the server too, and stats/hash/ETag reflect the resulting public projection. The cache deduplicates reads, isolates repository/path/credentials, bounds response-body time and uses at most10-minute stale aggregate fallback on transient errors. Positive totals retain the prior scored-member tie breaker; zero totals use base activity then outside activity, preserving source order on complete ties. Shared logic covers public/active directories and the admin F ranking. No Apps Script/Sheet source changes. Health marker teamDirectory=crm-aggregates-v1 identifies the required Worker rollout. Published PR85:source58bea81fd4ebf9edf430515f5f18ebfe939ff68a/tree20ce0941c84cd3481d5ad0380b6a6ebb66f03102, mergeff9329a26b11dc47d3bd152278fdc6d0fd21ea83. Local211 Node/asset/admin tests and Edge scenarios at 320/390/768 PASS. Both complete source CI39264988163/39264993004 PASS including211 checks, real workerd signed-session/public-projection/private-field isolation and all browser regressions. Pages39265374209 PASS; all7 live release artifacts byte-match reviewed source. Workers Buildb6bc2e35-5790-4673-8982-7fdaee7b52cb SUCCESS. Cloud-browser live health shows teamDirectory=crm-aggregates-v1 and unauthenticated /snapshot returns SESSION_MISSING. Main CI39265373558 pending at this checkpoint. Native Telegram acceptance remains unverified.

## 19.10.2026 — v0.6.12 team ordering published

The public team list previously retained snapshot source order; the private F ranking used alphabetical ties. A shared game-scoped sorter now orders the public directory and active-team directory by summed current CRM member specnaz points, then by distinct members with positive points. The private «Общий спецназ» ranking retains authoritative Команды!F and uses the same member-count tie breaker from private participants. Repeated slots/IDs do not inflate member counts; zero-point members do not improve ties. Exact CRM name + canonical game identity preserves symbols and RM/RK separation; sorting is local, recomputed on render, and restores the original snapshot array. Current public sums were compared with every corresponding private F value:112/112 match. Search/game filters, raw routing and inactive visibility policy remain intact. No Worker or Apps Script changes. Added v0.6.12 entrypoint/history, launch redirects preserving query/hash, version guard reading entrypoint build, and cache revisions. Validation:205 Node/asset/admin checks PASS, plus native team rendering/search/RM filtering/detail return/active teams/private F ranking/fresh score updates in Chromium-based Edge at 320/390/768 PASS. Local source34a2ae7 validated. Explicit user authorization received19.10.2026. Published via PR84, source805e02452163316f6fab8d626acec80719eec436/tree266f889ed33831d47836b66d276f553974e16c20, merged2b258e6e9ab52067f99ac98b219337fd0d4e903e. Both source CI39262130967/39262137172 PASS:205 Node/asset/admin tests, workerd/cold-start/isolation and all browser checks. Pages39262439711 PASS. All8 live release files byte-match reviewed source. Main CI39262440479 also PASS. Native Telegram acceptance remains unverified.

## 19.10.2026 — v0.6.11 owner-only metrics published

Owner requested events/brackets/help available only to his account. Current CRM snapshot confirms Антон @AnSoloway Telegram1456874273. Server authorizes immutable verified Telegram ID, not username or admin role. RM/RK event routes reject others before upstream calls; recursive structured projection removes help/event data from raw teams, profiles, history, deltas, cached linked-card responses and exports. Basic analysis uses separate DO namespaces and removes restricted inputs before every AI stage and full-period calculations, keeping old owner reports inaccessible by job ID. Full signed exports additionally require owner session; legacy/basic links project paged records. Frontend defaults closed, binds capability to session, omits controls/labels/calendars and help-based activity. Owner full data and shared monitoring storage retained; no CRM rename or data deletion. Published PR83 merge5cc23ae341806e8583b9c21ba5c44db4ce98f29f, reviewed source729fa48a7709697d7c25fe058e014b4255727b55/tree f47173f814969ebe22ff06c10f98249546f48d32. Source CI39252121235 PASS:168 Node/asset tests,32 admin tests, signed-session workerd/cold-start isolation and full browser suite incl. owner/basic RM/RK views. Worker deployed from identical reviewed tree as e69f75cb-8aba-4d85-903d-a891ee6fd5b1; all18 bindings/secrets preserved. Live health200, unauthenticated agent401, authenticated-export CORS preflight204. Pages39252452947 PASS; all6 public release artifacts byte-match. Main CI39252452860 browser stage pending at checkpoint. Native Telegram owner acceptance remains unverified.

## 19.10.2026 — v0.6.10 published: native RK server emblem IDs

Owner report НА АЗАРТЕ ID4150799287, TeamLogo140 should be Russia exposed incorrect screenshot-order indexing. Extracted TeamLogoCatalog from original RK33931 APK bundle (SHA256 0f44b2c4b125424c0c2845a37570bbd0631d739f3059e0fdaa7c561da31dd9fc); native GetLogoById at0x264d208 directly indexes configsArray. Menu visualOrder differs:0–123 unchanged, server124–179 map to screenshots128–183, server180–183 to screenshots124–127. Reindexed60 assets/catalog/emoji, retained184 entries, bumped asset cache key. No team-specific override and no CRM rename. Added exhaustive native mapping/image hashes and anchors Russia140, Denmark136, Mexico144, Turkey155, Kuwait179 and additions180–183. PR82 merged as4d4c5c2d25caa7324538227fd32cf7a543cd8e9e; reviewed source5b421449332b31e90f45d57018bbdc426b9a1b25 (treee0d4bfd57627c69db7064ebe16bd4679c1b5d2ca matches local tested source). CI39223695423 PASS:154 Node/asset tests,32 admin tests, workerd/isolation and complete browser regressions. Pages39223975437 build/deploy/report PASS. All67 public artifacts byte-match reviewed source, including all60 remapped WebP images. Main CI39223975734 still pending at documentation time. Existing CRM names/manual prefixes are deliberately preserved, newly bound names use corrected emojis. No Worker/Apps Script source change. Telegram owner acceptance remains unverified.

## 18.10.2026 — v0.6.9 published: RK emblems replace emoji across CRM surfaces

Owner reported missing RK icon replacement in directory rows. Shared visible-only CRM decorator now supports both games, game-scoped logo cache, public/admin lists, membership links, profiles and rankings. Original names/routes stay intact; loaded images alone suppress prefixes. Unlink/access revocation removes stale images. PR81 merged as a8fc2d78244aee5ddd662d28f81f4b9093caa8da, reviewed source69884840b5e25ad12611266ff907436f1168625c. Source CI39163164235 PASS (153 Node/asset,32 admin, workerd/isolation and all browser checks). RK browser checks include full app CSS at 320/390/768, public directory, admin list/ranking, participant/profile links, same-ID RM/RK isolation, visibility gating, max2requests, raw routing identity, broken-image fallback, unlink and revocation. Pages39163459083 build/deploy/report PASS; all seven public release files byte-match reviewed source. Main CI39163458904 pending at documentation time. Apps Script/Worker source unchanged. Telegram owner acceptance remains unverified.

## 18.10.2026 — v0.6.8 published: emblem then name, RK emoji parity

Owner rejected the title above the emblem. Both RM/RK now put the emblem first and the full title to its right in the same row. Places/stars follow below; help remains hidden. Browser regression checks both games, title geometry and complete one-line names at 320/390/768. Recovered RM rules from PR57/58/59 and prior conversation: no separator, retain manual emoji/internal spaces, Save required, suppress prefix only beside a loaded emblem. Applied to the independent 184-ID RK catalogue, picker and existing linked editor with the same race/draft guards. Browser checks include actual save payload and image success/error fallback. PR80 merged as d61909270392a0e42de7ba87fe6cc8ca1b63b35c; reviewed source6e4030b. Both source CI39161978169/39161981645 PASS (153 Node/asset tests,32 admin tests, workerd/isolation and complete browser regressions). Pages39162139242 PASS; eight public files byte-match reviewed source, including entrypoint and both changed RK emblem modules. Main CI39162139307 still running at documentation time. No Apps Script/Worker source changes. Telegram owner acceptance remains to be confirmed.

## 18.10.2026 — v0.6.7 published: no help, complete one-line titles

Owner confirmed the RK linked card works. Team cards now hide weekly team help and leader/co-leader help in both RM/RK. Player rows contain crowns/cups and level. Complete names render on a full-width single line, measured to fit by font size without truncation or ellipsis. Raw CRM text stays intact; fit runs after render/width/font/emblem changes, and disconnected card observers are released. Owner examples MICKEY KINGDOM and FGHBBBJNCDTHBCF plus20 wide characters pass at 320/390/768 under complete app CSS. PR79 mergedc7b73a83cd3d12702d21de101f2f2c8b3db14863. Source CI39160679353/39160677135 PASS (152Node,32admin,workerd/isolation/all browser checks), Pages39160862987 PASS. Seven public files match reviewed source. Main CI39160863033: in_progress at documentation time. Apps Script/Worker source and observation/profile/history data unchanged.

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
- frontend сохраняет optimistic committed payload до появления всех pending operations в private journal, поэтому отстающий snapshot не может вернуть старую revision между последовательными правками;
- Worker `1.28.0+` после committed app write запускает отдельный HMAC-signed `admin-snapshot-refresh` через `ctx.waitUntil()`;
- installable Sheet edit/change triggers напрямую выполняют тот же unified public/private flush;
- Sheet capture выполняется под коротким `ScriptLock`, GitHub publication — после release и под отдельной сериализацией; stale capture не может затереть более свежий;
- one-off clock и штатный 5-minute trigger остаются durable retry/fallback, а не latency contract;
- production smoke подтвердил атомарные последовательные participant edits и обновление app/manual snapshots примерно за десятки секунд без ожидания пятиминутного fallback;
- обе destructive операции всё ещё требуют отдельного device smoke только на безопасных тестовых записях.

Live modules:
- `28_MINIAPP_ADMIN_DATA.js` — private admin read;
- `29_MINIAPP_ADMIN_WRITE.js` — validation/helpers;
- `30_MINIAPP_ADMIN_WRITE_BACKEND.js` — signed gateway;
- `31_MINIAPP_ADMIN_WRITE_HARDENED.js` — hardened mutations/policies + exact deployment endpoint resolver/pin;
- `32_MINIAPP_ADMIN_TEAM_PHOTO.js`, `33_MINIAPP_ADMIN_WRITE_FINAL.js` — team photo/final integration.

Public snapshot:
- Unified Snapshot Writer `1.2.7`;
- schema `1.4.2`;
- searchIndexVersion `1.1.3`;
- штатный trigger примерно раз в 5 минут.

---

## 4. Google Sheets / identity

Главные листы: `База участников`, `Команды`.

### Команды
- identity = **название + игра**;
- `Команды!L` = `Активен / На паузе / Неактивен`;
- фото — штатный source `Команды!C` + private team media;
- переименование `Команды!B` — каскадная операция: обновить все 5 membership team-slots той же игры;
- игра существующей команды — часть identity и через текущий editor не меняется;
- поля team record в private snapshot включают `leader`, `players`, `specnazTrips`, `sort`, `screens`, `activityBase`, `activityOutside`, `average`, `status`, `row`, `revision`.

### Участники
- identity = **raw Telegram ID**;
- существующий Telegram ID неизменяем;
- 5 membership slots: игра / команда / роль / игровой ник;
- private participant record: `row`, `telegramId`, `name`, `telegramName`, `username`, `memberships`, `status`, `specnaz`, `date`, `screens`, `activityBase`, `activityOutside`, `lastChange`, `chatState`, `revision`;
- существующий участник v0.6 вручную: **только CRM `name` + memberships**;
- Telegram name, `@username`, chat state, date, U/AB/AC/AD и остальные bot/system fields = **SERVER READ-ONLY**; попытка ручной записи → `PARTICIPANT_FIELD_READ_ONLY`.

### `Вышел`
- `AE` — не дата выхода;
- правильный порядок `Вышел` повторяет physical row order стабильной группы в `База участников`;
- в admin UI: свежие выходы сверху, старые ниже, сортировка по source row ascending.

Строгую публичную validation `02_PUBLIC_SYNC_V4.js` не ослаблять.

---

## 5. Rollback v0.5.59 — не ломать

- auth: 12 сек + один transient retry; Android code 20 → `AUTH_TIMEOUT`;
- `Связаться` для участников без `@username` только через Worker/Голубца, не через прямой `tg://user?id`;
- contact actions восстанавливаются после Back/rerender;
- hybrid search + server `searchKeys`;
- exact alias `BbllllKA / Royal Kingdom ↔ вышка`;
- active-team gold + кликабельный крот + каталог базы спецназа;
- один persistent IndexedDB cache для avatars/team photos;
- iOS-safe team-photo guard `0.5.59.2`;
- не возвращать сломанный fast-path `0.5.59.3`;
- forward → top, Back → сохранённая позиция.

---

## 6. v0.6 / v0.6.1 frontend

Основные активные модули общего v0.6 runtime:
- `admin-v0600.js` = `0.6.0-read.3` / `admin-eligibility-v0600.js`;
- `admin-entry-relocation-v0600.js` = `0.6.0-admin-entry-relocation.2`;
- `admin-write-gate-v0600.js` = `0.6.0-write.5-gate.1`;
- `admin-write-v0600-v3.js` = `0.6.0-write.5-ui.8`;
- `admin-team-photo-v0600.js`;
- `admin-participant-edit-policy-v0600.js`;
- `admin-search-media-sort-v0600.js` = `0.6.0-admin-search-media-sort.2`;
- `admin-media-cache-v0600-v2.js` = `0.6.0-admin-media-cache.2`;
- `admin-team-detail-v0600.js` = `0.6.0-admin-team-detail.4`;
- **`admin-participant-detail-v0600.js` = `0.6.0-admin-participant-detail.2`**;
- **`admin-participant-nav-guard-v0600.js` = `0.6.0-admin-participant-nav-guard.1`**;
- **`admin-participant-memberships-v0600.js` = `0.6.0-admin-participant-memberships.2`**;
- **`admin-navigation-guard-v0600.js` = `0.6.0-admin-navigation-guard.3`**.

### Admin search / avatars
- поиск по participants/teams должен сохранять deterministic hybrid behavior обычного режима;
- ищет по CRM имени, Telegram имени, `@username`, ID, memberships, игровым никам, ролям, team leader/status/stat fields и доступным `searchKeys`;
- `BbllllKA ↔ вышка` сохранён;
- admin avatars используют один persistent cache с ordinary mode; primary key `avatar:<avatarFileId>`, `avatar:tg-<id>` — fallback/migration для записей без snapshot fileId.

### Admin participant list/detail — repo ready, smoke pending

В списке участников:
- raw Telegram ID **не показывается визуально**;
- ID остаётся только скрытым техническим identity для search/avatar/editor;
- `@username` показывается при наличии;
- memberships/команды теперь выводятся **отдельными ordinary-style плашками**, через те же `membership-list` / `membership-pill`, что и на обычной странице участников;
- каждая плашка показывает `команда + роль + игра`; несколько membership → несколько отдельных плашек;
- существующие `team-game-colors-v0535.js` и `active-teams-v0559.js` повторно декорируют эти же плашки: сохраняются цвета РМ/РК и золотая рамка для `Активен` по source-of-truth team status;
- старая единая текстовая строка команд в admin summary скрыта;
- плашки внутри admin summary display-only (`pointer-events:none`), поэтому весь summary остаётся единым navigation target и tap по карточке/плашке не уводит в ordinary/public route;
- tap по карточке больше не раскрывает старый `<details>` с техническими полями — открывает отдельный normal-style participant detail;
- `admin-participant-nav-guard-v0600.js` отключает pointer-events у ordinary avatar subtree внутри admin summary, чтобы тап по аватару не успевал открыть public participant profile раньше admin detail; весь summary остаётся единым navigation target.

Admin participant detail:
- источник = private `adminData.participants`, поэтому работает для `В чате`, `Вышел` и других admin-only записей;
- шапка использует обычный participant visual language: persistent avatar, имя, username/contact, rank visual когда public participant/rank доступен;
- показываются memberships с ролью, игровым ником и игрой;
- команда в membership кликабельна → `RoyalAdminTeamDetailV0600.open(name, game)`;
- полный admin block показывает row, CRM name, Telegram name, `@username`, raw Telegram ID, status T, date V, lastChange AE, chatState AF;
- числовые карточки: `Спецназ U`, `Скрины AB`, `Активность в базе AC`, `Активность вне базы AD`;
- кнопка **`✏️ Редактировать участника`** переиспользует существующий hardened editor; второго write-flow нет;
- server whitelist не расширен: edit по-прежнему только `name + memberships`.

Participant metric rankings:
- U → `specnaz`;
- AB → `screens`;
- AC → `activityBase`;
- AD → `activityOutside`;
- источник = полный private `adminData.participants`;
- сортировка numeric descending, нули остаются внизу, tie-break по display name/Telegram ID;
- row показывает место, имя, chat/status, первые memberships и выбранное значение;
- текущий участник подсвечивается;
- tap по строке рейтинга → admin participant detail;
- avatars намеренно не грузятся для всех 207 ranking rows, чтобы не делать media prewarm;
- Back использует существующий `RoyalNav` capture.

### Admin team list/detail
- список команд включает `Активен`, `На паузе`, `Неактивен` из private admin snapshot;
- tap по команде открывает normal-style detail: большое фото, название/игра, participants/leaders/helpers, полный состав;
- detail дополнительно показывает private поля `D:L`: лидер/подпись, игроков, общий спецназ, сортировка, скрины, активность в базе, активность вне базы, среднее, статус + source row;
- кнопка **`✏️ Редактировать команду`** использует существующий hardened editor, второй write-flow не создаётся;
- текущий team write: `name + leader`; photo — через photo module; E:L пока read-only, статус L пока только просмотр;
- large photo и thumbnail используют один team key `team:<normalized name>\n<normalized game>`;
- участники внутри `Состав команды` остаются визуально ordinary-style, но **любая навигация из admin team detail должна оставаться admin**;
- подтверждённый legacy-конфликт ordinary mode: `participant-profile-v0523.js` открывает public participant profile по avatar `pointerdown/pointerup`, а `participant-card-ux-v0531.js` открывает public profile по click всей `.team-member`;
- `admin-navigation-guard-v0600.js .3` перехватывает admin roster `pointerdown/pointerup` на `window` capture до document-level ordinary router, а click всей строки также маршрутизирует в `RoyalAdminParticipantDetailV0600.open(rawTelegramId)`;
- дополнительно ordinary `RoyalOpenParticipantByTelegramId` обёрнут защитой: при видимом admin context participant переход не должен открыть public detail;
- `@username` / `data-user-menu` остаётся самостоятельным contact action и не маршрутизируется в participant detail;
- Telegram WebView повторная проверка этого конкретного пути после build `2328` ещё pending.

### Admin team metric rankings — repo ready, smoke pending

В `admin-team-detail-v0600.js .4` шесть карточек статистики кликабельны:
- `Игроков E` → `players`;
- `Общий спецназ F` → `specnazTrips`;
- `Скрины H` → `screens`;
- `Активность в базе I` → `activityBase`;
- `Активность вне базы J` → `activityOutside`;
- `Среднее K` → `average`.

Поведение рейтинга:
- источник = private `adminData.teams`, без нового backend/API;
- входят все admin-команды, включая `Неактивен` и нулевые значения;
- numeric descending, tie-break = team name/game;
- место, команда, игра, статус, значение;
- исходная команда подсвечивается;
- tap по строке → admin team-detail;
- без 128 thumbnails/network prewarm;
- Back → предыдущий detail/list state.

### Admin entry + guarded deletion — live build 1435 / write.5

- плитка `Админ режим` больше не занимает место в основном grid: после подтверждения admin eligibility она скрывается, а кнопка переносится внутрь `#selfProfileCard .self-profile-head`, справа от имени/username;
- relocation переживает повторный render self-profile через `MutationObserver`; если eligibility исчезла, перенесённая кнопка удаляется;
- delete-кнопка участника видна прямо на admin participant detail только при `chatState = Вышел`;
- delete-кнопка команды видна прямо на admin team detail только при `status = Неактивен` и `players = 0`;
- перед direct delete frontend повторно загружает свежую private card/revision; кнопки в modal editor также сохранены;
- перед каждой операцией Telegram `showConfirm`/browser confirm задаёт явный вопрос `Точно хотите удалить...`;
- frontend-условия не являются защитой: Apps Script повторно читает live Sheet под lock и отклоняет операцию при изменившемся status/count/revision;
- после успеха private snapshot обновляется, cache сбрасывается, удалённая запись исчезает из admin list/table;
- свежий private snapshot: 207 participants, 129 admin teams; `Вышел` = 16; `Неактивен` = 26, из них E=0 = 25; одна неактивная команда с ненулевым E остаётся заблокированной.

**Статус frontend:** default release entrypoint = **v0.6.1**. Общий runtime переиспользует v0.6.0 shell/modules; atomic membership backend и immediate unified refresh подтверждены предыдущим production-smoke. Guarded deletes, admin roster navigation и полный Android/iOS smoke остаются отдельными проверками.

---

## 7. Медиакэш

Один IndexedDB: **`royal-crm-media-cache / images`**.

- avatar primary key: `avatar:<avatarFileId>`;
- если snapshot не содержит `avatarFileId`, client использует стабильный fallback key `avatar:tg-<id>`;
- team key: `team:<normalized team>\n<normalized game>`;
- cache-first: memory/disk → network;
- avatar network concurrency остаётся ≤ 2 в persistent flow;
- production Worker `1.32.1` при отсутствии canonical avatarFileId сначала проверяет авторизованный participant allow-list, затем может использовать private last-known registry/private media cache и только после этого live Telegram fallback;
- private cached avatar bytes и last-known fileId остаются server-side и не раскрываются браузеру;
- live fileId не передаётся в legacy `/avatar?fileId` route, потому что тот специально разрешает только fileId, уже зафиксированные в snapshot;
- Telegram fallback не делает массового prewarm и не раскрывает bot token/fileId браузеру;
- team photo background refresh не чаще ~30 мин;
- без массового сетевого prewarm;
- admin `/admin-team-photo` сначала ищет private SHA-256 media по identity `name + game`, `photoUrl` только fallback;
- пустой `Фото C` в admin UI не является доказательством отсутствия private media.

---

## 8. Worker

Frontend Worker origin: `https://royal-crm-miniapp-api.tropical-spoon.workers.dev`.

Repo config на 23.08.2026:
- `worker/wrangler.toml` → **`src/entry-v1320.js`**;
- `entry-v1320.js` объявляет production wrapper **`1.32.1`**;
- avatar contract: `private-media-cache+last-known+telegram-live`, private last-known registry + private GitHub media fallback;
- wrapper сохраняет базовую auth/snapshot/admin/media реализацию предыдущей цепочки и не меняет существующие admin write policies;
- Cloudflare Builds настроен на GitHub `main`, root path `/worker`; commit в repo ожидаемо запускает deploy, но GitHub commit сам по себе не является runtime-подтверждением;
- `/admin-data` — admin-only private read;
- `/admin-write` — authenticated admin mutation;
- `/admin-team-photo` — protected private media route;
- public `/snapshot`, `/team-photo`, `/contact-by-id`, auth/media routes не должны регрессировать.

`entry-v1320.js` сначала повторно авторизует участника через protected `/snapshot`, затем для missing avatar может прочитать private last-known registry и private cached bytes; если private cache не помогает — использует Telegram fallback. Bot token, private fileId и private media paths не выдаются клиенту.

---

## 9. Credits

`Помощь в разработке, тесты`:
- `@sfinks_spb`
- `@O_Chaplygina`
- `@Yanochka_2404`
- `@DmitryRoyal`

---

## 10. Минимальный smoke текущего v0.6.1

1. Обычный `app.html` открывает `app-v0601.html`, затем общий v0.6 runtime с сохранением Telegram query/hash; v0.5.59 остаётся rollback target.
2. Не-админ не получает admin-data/write.
3. Existing participant editor: только имя + memberships; прямой system-field write отклоняется.
4. CreateTeam с фото, atomic participant memberships, последовательные edits и background snapshot convergence подтверждены. Повторить smoke на обезличенных тестовых данных и проверить, что committed UI не перезаписывается stale snapshot.
5. Team rename каскадит memberships; team photo upload/rename cleanup работают.
6. Admin avatars/team photos повторно читаются из общего persistent cache. Для записи без snapshot `avatarFileId`, но с доступным Telegram profile photo, после reload должна появиться фотография и сохраниться под `avatar:tg-<id>` до появления canonical fileId.
7. Admin search проверяется по имени/@/ID/role/nickname/team + `вышка`.
8. `Вышел` сравнить с physical order таблицы.
9. Admin participant list: visible ID отсутствует; каждая membership показана отдельной ordinary-style плашкой `команда + роль + игра`; РМ/РК окраска и золото `Активен` совпадают с обычной страницей; tap по summary, аватару и области плашек → именно admin participant detail, не accordion/public profile/team route.
10. Admin participant detail: все private поля, persistent avatar, memberships → team detail, editor; U/AB/AC/AD → rankings descending; tap row → participant; Back state.
11. Admin team detail: фото, D:L, editor, состав, включая минимум одну `Неактивен`; **tap по аватару, имени и свободной области строки участника состава → admin participant detail с private data/editor, не ordinary `ДОСТИЖЕНИЯ`; tap по `@username` остаётся contact action.**
12. Нажать E/F/H/I/J/K и проверить каждый team ranking: all teams, descending, нули внизу, tap team → detail, Back.
13. На главной admin-кнопка находится справа от имени админа в self-profile; старая grid-плитка отсутствует; после Back/rerender кнопка остаётся одна и открывает admin mode.
14. Участник не `Вышел`: delete-кнопки нет и прямой `deleteParticipant` отклоняется. `Вышел`: отмена confirm ничего не меняет; подтверждение очищает source-поля, запись исчезает из admin list, formula arrays T/W:AA остаются.
15. Команда `Активен`/`На паузе`, `Неактивен` с E>0 или с фактической membership-ссылкой: delete запрещён. Только `Неактивен` + E=0 + refs=0 после confirm очищает A:D и исчезает из admin list; E:L formulas остаются.
16. Проверить Android и iPhone/iPad Telegram WebView.
17. Для startup snapshot: краткий сетевой `Failed to fetch`/429/502/503/504 не должен сразу оставлять пользователя на degraded screen; runtime делает bounded retry и один automatic recovery. Если все попытки реально исчерпаны, ограниченный режим остаётся доступен.

---

## 11. Что нельзя откатить

- launch `search + hash`/Telegram initData;
- raw Telegram ID participant identity;
- team identity `название + игра`;
- cascade rename 5 membership slots;
- strict public validation;
- `searchKeys`/`searchIndexVersion`;
- `BbllllKA ↔ вышка`;
- one persistent media cache identities;
- avatar canonical cache identity `avatar:<avatarFileId>` + `avatar:tg-<id>` fallback для временно отсутствующего fileId;
- authenticated live Telegram avatar fallback не должен обходить snapshot membership/auth и не должен превращаться в массовый prewarm;
- live Telegram avatar discovered fileId не должен отправляться через legacy `/avatar?fileId` snapshot allow-list; proxy разрешён только после participant allow-list и остаётся server-side;
- iOS source-preservation guard;
- `Связаться` только через Worker/Голубца;
- existing-participant server whitelist `name + memberships`;
- membership write atomic: один range write, validation-safe role update и rollback исходных values/rules;
- Worker-signed HMAC admin write;
- committed app write запускает Worker-signed direct unified snapshot refresh; manual Sheet edit использует installable-trigger direct flush; one-off clock и 5-minute trigger остаются fallback;
- destructive writes server-gated: participant только `AF=Вышел`; team только `L=Неактивен`, `E=0` и live membership refs=0; optimistic revision + confirm + journal обязательны;
- exited physical-row ordering;
- admin hybrid search;
- admin participant list without visible Telegram ID;
- admin participant list memberships use ordinary `membership-list` / `membership-pill` visuals with existing RM/RK and active-team decorators; не возвращать одну текстовую строку команд;
- admin participant summary/avatar/membership area navigation must resolve to admin participant detail before ordinary public-profile/team handlers;
- **admin team roster participant navigation must resolve to admin participant detail before legacy ordinary avatar-pointer and `.team-member` click routers; `@username` remains an independent action;**
- admin participant detail from private snapshot + U/AB/AC/AD rankings;
- admin team detail from private snapshot including inactive;
- admin team metric rankings E/F/H/I/J/K from full private team set;
- v0.6.1 startup snapshot resilience: transient Worker/network errors are retried client-side before degraded mode is treated as final.

После принятой/проверенной правки обязательно обновлять этот файл и добавлять новую верхнюю запись в `WORK_HISTORY.md`.

---

## v0.6.1 music menu recovery — 23.08.2026 [V061_MUSIC_MENU_FINAL2_20260823]

- Participant avatar hotfix подтверждён пользователем на реальном Telegram-устройстве: ранее проблемные фотографии загружаются.
- Frontend music root fix находится в `main`: `app.js` экспортирует protected audio runtime для всей ветки `0.6.x`; active marker = `20260823-v061-music-live3`.
- Live `22_MINIAPP_BOT_APP_MENU.js` направляет bot Web App на `app.html?cb=20260823-v061-music-live3`.
- `clasp run` для этого standalone Apps Script не используется; menu application выполняется через временный tokenized web-app invoker.
- Temporary route удалён после вызова; сохранён существующий deployment `Таблица ЧП 1.3`, новый deployment не создавался.
- Telegram menu verification = **CONFIRMED**.
- После операции live Apps Script повторно синхронизирован в `apps-script-live/`.
- Предыдущий final recovery остановился на небезопасном shell heredoc при записи handoff; эта версия пишет handoff через Python без shell command substitution.

---

## v0.6.1 own-profile team navigation — 23.08.2026 [V061_SELF_PROFILE_TEAM_LINK_20260823]

- `profile-team-link-v061.js` обновлён до `0.6.1-profile-team-link.2`.
- На главной странице membership-плашки в собственной карточке профиля получают безопасный ordinary team route и становятся кликабельными.
- Для team identity передаётся пара `название + игра`, поэтому одинаковые названия в Royal Match / Royal Kingdom не смешиваются.
- Legacy `profile-card-v0523.js` не менялся: rollback v0.5.59 сохранён.
- Release/cache marker = `20260823-v061-self-team-link1`; Telegram menu verification = **CONFIRMED**.
- `changelog-v0601.js` дополнен этой возможностью.
- Изменение frontend-only; Sheets/CRM данные не изменялись. Device smoke перехода из своей карточки остаётся acceptance check пользователя.

---

## Security hardening — 23.08.2026 [SECURITY_SHEETS_WEBHOOK_STAGE_20260823]

- Обе рабочие Google Sheets переведены из `anyone:writer` в Restricted; Drive metadata после изменения показывает только owner permission и `shared=false`.
- Это не меняет runtime-модель: Apps Script deployment `Таблица ЧП 1.3` остаётся `executeAs=USER_DEPLOYING`, поэтому `SpreadsheetApp.openById(...)` продолжает работать от имени владельца.
- Публичный Apps Script web-app endpoint не закрывался: внешний API по-прежнему требует доступ через deployment, а не прямой доступ к Sheets.
- Hardcoded webhook credential удалён из текущего live source и перенесён в Script Properties.
- Начата безопасная staged rotation: новый current secret хранится только в Script Properties/локальном защищённом файле Cloud Shell; прежний secret временно принят как previous, чтобы не остановить действующий ChatKeeper webhook до переключения отправителя.
- Финальный security шаг: заменить secret в ChatKeeper на новый current, затем удалить previous property отдельным финализатором.

---

## Webhook secret rotation finalized — 23.08.2026 [SECURITY_WEBHOOK_ROTATION_FINAL_20260823]

- ChatKeeper sender переведён на новый webhook secret.
- `ROYAL_CRM_WEBHOOK_SECRET_PREVIOUS` удалён из Script Properties; публично раскрытый legacy credential больше не принимается.
- Единственный действующий webhook secret хранится только в Script Properties; в текущем public Apps Script mirror literal credential отсутствует.
- Existing deployment `Таблица ЧП 1.3` сохранён; temporary migration route удалён.

---

## v0.6.1 snapshot startup resilience — 23.08.2026 [V061_SNAPSHOT_RESILIENCE_20260823]

- Повторяющийся startup screen `Данные пока не загрузились / Failed to fetch` локализован в public `/snapshot` path: auth уже мог быть успешным, но transport выполнял snapshot network request только один раз.
- `v061-runtime-compat.js` обновлён до `0.6.1-runtime.2` и оборачивает только Worker `/snapshot`: повторяет transient network failure и HTTP 429/502/503/504 с коротким bounded backoff.
- Если первая серия всё же исчерпана и lifecycle выдаёт `snapshot-error`, выполняется один automatic background `reloadSnapshot()`; успешный `snapshot-ready` сам закрывает degraded startup без обязательного ручного нажатия.
- Auth/admin-write/admin-data/media contracts не менялись; security lockdown Sheets и webhook secret rotation не откатывались.
- `app.html`, `app-v0601.html`, runtime bridge и changelog переведены на cache marker `20260823-v061-snapshot-resilience1`.
- `changelog-v0601.js` дополнен этой правкой; требуется device smoke повторным закрытием/открытием Mini App через Telegram.

---

## v0.6.1 repeated Specnaz history links — 23.08.2026 [V061_HISTORY_LINK_RELIABILITY2_20260823]

- Первый history-link hotfix не принят: device smoke показал, что повторные переходы после возврата из Telegram остаются нестабильными.
- v2 переносит ownership физического Android touch на `window` capture до legacy document click-router; один tap вызывает ровно один `openTelegramLink`, без таймерного повторного deep-link.
- Для touch используется отдельный touchstart/touchend guard; generated click подавляется тем же capture-router, а после возврата dedupe автоматически переармируется.
- Активный frontend/menu marker = `20260823-v061-history-link2`; Telegram menu verification = **CONFIRMED**.
- Кнопка `Связаться` без username ранее подтверждена пользователем как работающая после Worker v1.35.0.
- Production acceptance history-link v2 остаётся device smoke: несколько разных ссылок подряд с возвратом в Mini App.


---

## v0.6.1 participant identity consistency — 23.08.2026 [V061_PARTICIPANT_IDENTITY_20260823]

- Добавлен `participant-identity-v061-v2.js` = `0.6.1-participant-identity.4`.
- Во всех participant surfaces v0.6.1 унифицирована видимая identity: **CRM name → кликабельный @username (если есть) → Telegram display name**.
- Покрыты ordinary participant list, team members, self/profile detail, Specnaz hero/history, directory cards, admin participant list/detail, admin team members и admin participant rankings.
- В ordinary UI raw Telegram ID визуально не раскрывается; admin detail сохраняет ID как защищённое admin-only поле.
- Узкие карточки получили перенос CRM-name и меньший reserved rank strip, чтобы identity не перекрывалась значками звания/ачивок.
- Rollback v0.5.59 не изменён: новый модуль исполняется только при `__ROYAL_BUILD__ === '0.6.1'`.
- Release/cache marker = `20260823-v061-identity2`; Telegram menu verification = **CONFIRMED**.
- Device smoke всех основных participant surfaces остаётся acceptance check пользователя.


- v0.6.1 participant identity consistency: device smoke подтверждён пользователем 23.08.2026 — отображение CRM-имени, @username и Telegram-имени принято.


---

## v0.6.1 Specnaz roomy cards — 23.08.2026 [V061_SPECNAZ_LAYOUT_20260823]

- Добавлен `specnaz-layout-v061.css`, исполняемый только через текущий v0.6.1 entrypoint.
- `Герои спецназа`: карточки используют больше ширины panel; на мобильном имя/achievement strip/@username/Telegram name идут устойчивым вертикальным потоком, score переносится в отдельную grid-строку и карточка растёт по высоте.
- `История спецназа`: список и строки расширены; identity + rank на узких экранах раскладываются в отдельные строки, scoreline умеет переноситься.
- Ничего не должно обрезаться или накладываться; длинные строки используют wrap/overflow-wrap.
- Legacy `specnaz.css` v0.5.59 не изменён.
- Release/cache marker = `20260823-v061-specnaz-layout1`; Telegram menu cache принудительно обновлён через существующий Apps Script deployment `Таблица ЧП 1.3`.
- Device smoke hero/history layout остаётся acceptance check пользователя.


---

## v0.6.1 Specnaz achievement alignment — 23.08.2026 [V061_SPECNAZ_ACHIEVEMENT_ALIGN_CONFIRMED_20260823]

- `Герои спецназа`: achievement stack выровнен по правому краю; порядок `Админ → звание → МАЯК`, MAYAK не уезжает влево.
- Frontend/cache marker = `20260823-v061-specnaz-layout2`.
- Telegram bot menu URL подтверждён с `20260823-v061-specnaz-layout2` корректным JSON verifier.
- Предыдущие `AssertionError` были ложным отрицательным результатом verification-script: heredoc занимал stdin Python и не давал ему прочитать JSON из curl.
- Существующий deployment `Таблица ЧП 1.3` сохранён, временный route удалён, live Apps Script mirror синхронизирован.
- Device smoke визуального выравнивания остаётся acceptance check пользователя.


---

## v0.6.1 Android visual stability — 24.08.2026 [V061_VISUAL_STABILITY_20260824]

- Предыдущее выравнивание achievement stack `Админ → звание → МАЯК` подтверждено пользователем на устройстве.
- По присланной записи зафиксированы два одно-кадровых визуальных провала примерно в 10.87s и 31.49s; интервал около 20.6s. Это не keyframe видео: в момент сбоя WebView кратко показывает placeholder/перекомпоновку изображения и сразу возвращает исходный кадр.
- Найден постоянный legacy rank visibility polling: `rank-system-v0524.js` каждые 1.6s делал `getBoundingClientRect()` для всех `.rank-badge--compact`, плюс такой же scan на scroll/resize. Для v0.6.1 он теперь перехватывается только на время загрузки legacy rank module и не запускается.
- `v061-visual-stability.js` переключает `rank-is-visible` через `IntersectionObserver`; новые динамические карточки подхватываются `MutationObserver` без периодического layout scan. Legacy v0.5.59 исходники не изменены.
- `rank-visual-stability-v061.css`: переливание больше не перемещает широкий pseudo-element за пределы rank badge; блик анимирует background-position внутри clip-mask самой плашки. Crest/wings не обрезаются.
- Frontend/menu marker = `20260824-v061-visual-stability1`; Telegram menu подтверждён. Существующий deployment `Таблица ЧП 1.3` сохранён, temporary invoker удалён, live Apps Script mirror синхронизирован.
- Device acceptance: оставить приложение открытым минимум 45–60 секунд на нескольких страницах и проверить отсутствие периодического twitch; отдельно проверить, что shimmer остаётся внутри плашки звания.


---

## v0.6.1 team photo replacement cache — 24.08.2026 [V061_TEAM_PHOTO_REFRESH_20260824]

- Device test showed that the previous Android visual-stability attempt did not remove the periodic whole-screen twitch; that issue is parked for separate diagnosis and must not be marked resolved.
- A team photo replacement was confirmed committed by admin journal and both private/public snapshots, while the device still rendered the previous image. Root cause: legacy ordinary/admin persistent media caches use stable `team:<name>\n<game>` identity and could reuse the old in-memory/disk blob for up to 30 minutes after photo content changed.
- `team-photo-refresh-v061.js` adds a v0.6.1 content-versioned photo layer. Public photo identity follows current snapshot photo source; admin identity uses the protected photo content version. Successful admin photo writes invalidate the same team+game immediately and refetch the current image without waiting for the legacy refresh window.
- The bridge overrides the active ordinary team-detail loader and admin persistent-team loader while leaving v0.5.59 source files unchanged. Admin list/detail images are re-applied after legacy cache writes so stale memory cannot win the race.
- Frontend/menu marker = `20260824-v061-team-photo-refresh1`. Existing Apps Script deployment `Таблица ЧП 1.3` preserved; temporary verifier removed; live mirror synced.
- Device acceptance pending: replace a team photo with different content and verify the new image appears immediately in admin detail and after reopening the ordinary team card.


---

## v0.6.1 periodic screen twitch — 24.08.2026 [V061_SCREEN_TWITCH_WATCHDOG_FIX_20260824]

- User confirmed the prior team-photo replacement fix: a newly uploaded team photo appears after the cache-identity correction.
- Previous rank/compositor attempt did NOT remove the periodic full-screen twitch on the device; do not describe it as verified.
- Actual interval correlation found in `admin-write-v0600-v3.js`: `scheduleLiveSnapshotRefresh(5000)` starts a permanent watchdog, then `PUBLIC_SNAPSHOT_WATCH_MS=20000` reloads public snapshot every 20s, plus a 1s restart after visibility return. This matches the recorded ~20–25s cadence much more closely than rank shimmer.
- v0.6.1 now loads `v061-background-refresh-guard.js` before `admin-write-v0600-v3.js`; it suppresses only that legacy 5s/20s/visibility watchdog callback. Mutation-specific snapshot polling after real admin writes is preserved.
- Frontend/menu marker = `20260824-v061-screen-twitch1`; Telegram menu confirmed. Existing deployment `Таблица ЧП 1.3` preserved; temporary verifier route removed; live Apps Script mirror synchronized.
- Device acceptance still required: keep several ordinary/admin pages open 60–90s without interaction and confirm that the former periodic twitch no longer occurs.


- 24.08.2026 device acceptance: **CONFIRMED** — пользователь сообщил, что периодическое дёргание экрана после screen-twitch watchdog fix исчезло.


---

## v0.6.1 admin edit UX — 24.08.2026 [V061_ADMIN_EDIT_UX_20260824]

- Existing participant edit form is intentionally minimal: editable = CRM `name` + memberships (team/role/game nickname); Telegram name + Telegram ID remain read-only reference only.
- Existing participant edit no longer shows chat state, @username, date V, specnaz U, screens AB, activity AC/AD; those remain visible in the admin participant detail card and stay bot/system-owned.
- Create-participant flow is unchanged.
- Participant and team edit buttons are moved to the top of their admin detail surfaces; team edit appears before the large team photo so no long scroll is required.
- Frontend/menu marker = `20260824-v061-admin-edit-ux1`; Telegram menu confirmed. Existing deployment `Таблица ЧП 1.3` preserved; temporary route removed; live Apps Script mirror synchronized.
- Device smoke pending: open an existing participant edit and team detail on Telegram and verify the compact form/top buttons.


---

## v0.6.1 admin context integrity — 24.08.2026 [V061_ADMIN_CONTEXT_INTEGRITY_20260824]

- Periodic screen twitch fix is device-confirmed by the user.
- Admin navigation invariant strengthened: any participant/team transition originating from admin list/detail/ranking/roster stays on private admin detail pages. Physical Android pointer taps are captured at window level before legacy ordinary routers; ordinary team router also has an admin-context fallback guard.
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
401SESSION_MISSING and 403ORIGIN_DENIEDresponses. Existing metadata version is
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
metrics below. Ochki mne/Nurochka/JluceH0K fit one line at 320px. Original photos
and names untouched. Cache marker20261015-v061-card-repair1; dynamic edit-loader
cache refreshed. Frontend only; no backend/Sheet/watch/bot/secret changes.

124 Node tests PASS. Existing mobile card/picker fixtures PASS. New regression
uses ALL current entry CSS and actual transport, emblem, edit-UX and photo-form
modules at 320/390/768px: single host, editor name/ID/file input preserved,6second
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
at 320/390/768 and refreshed cache marker20261015-v061-card-repair2. Same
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

127Node checks PASS. New browser regression at 320/390/768 with all actual entry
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

138Node checks PASS. New browser fixture with all real entry CSS at 320/390/768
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
Names from owner screenshots fit one line at 320/390/768. Extreme-length names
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
