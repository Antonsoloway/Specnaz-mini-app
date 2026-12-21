# Правила выпуска Royal CRM Mini App

## Обязательное правило истории изменений

Каждая новая версия Mini App выпускается только вместе с записью в разделе «История изменений».

Для версии `vX.Y.Z` одновременно должны быть выполнены все пункты:

1. Создан новый entrypoint `app-vXYZ.html` с номером новой версии.
2. Добавлена отдельная запись истории изменений для `vX.Y.Z` с кратким названием и фактическим списком изменений.
3. Новая запись истории стоит первой, предыдущие версии сохраняются без удаления.
4. Надпись «Текущая версия» и бейдж версии в приложении показывают один и тот же номер `vX.Y.Z`.
5. Новый entrypoint подключает файл истории этой же версии.
6. Старые entrypoint при redirect ОБЯЗАНЫ сохранять `location.hash` целиком; потеря Telegram launch hash ломает `initData` и авторизацию.
7. Для legacy-entrypoint запрещён `meta refresh`; использовать JS `location.replace()` с переносом `search + hash` либо самостоятельный entrypoint.
8. Корневой `index.html` и постоянный `app.html` подчиняются тем же правилам сохранения Telegram launch hash.
9. Перед публикацией проверяется Telegram-авторизация: `Telegram.WebApp.initData` не пустой.
10. Проверяется сценарий `Участники → профиль → Назад`, чтобы карточки/ранги/ачивки не исчезали.
11. Identity участника для внутренних функций = только raw Telegram ID; имя/@ник не используются как идентификатор.
12. Правый блок статусов/достижений участника строится вертикально; `Админ` → ранг → `МАЯК`.
13. Каждая новая ачивка должна переживать повторный render и возврат `Назад`.
14. Плашка версии открывает `window.RoyalChangelog` самой новой загруженной версии.
15. Постоянная Web App-точка входа — `app.html`; при релизе меняется только её целевой `app-vXYZ.html`.
16. После успешной авторизации Mini App обеспечивает право @doveofpeace_bot писать пользователю через `WebApp.requestWriteAccess()`.
17. `write_access_allowed` считается началом личного диалога с Голубем и приводит к приветственному сообщению.
18. Счётчики команды считаются из того же актуального состава, который реально выводится в карточке.
19. В обычном public UI, если источник данных однозначно подтверждает отсутствие фото команды, показывается штатная заглушка без бессмысленного сетевого запроса. В v0.6 admin UI текстовое `Фото C = —` **не является достаточным доказательством отсутствия private media**: сначала разрешён disk/SHA-256 media lookup по identity `команда + игра`.
20. Поиск должен быть быстрым и предсказуемым: без комбинаторных переборов, расстояний опечаток и тяжёлой обработки на каждой букве.
21. Каждый релиз проверяется минимум на Android и iPhone/iPad в Telegram WebView.
22. Длинные списки имеют быстрые кнопки вверх/вниз, не перекрывающие нижнюю навигацию и не сбрасывающие поиск.
23. В шапке истории изменений блок `Помощь в разработке, тесты` содержит `@sfinks_spb`, `@O_Chaplygina`, `@Yanochka_2404`, `@DmitryRoyal`; внутри карточек версий credits не повторяются.
24. Поле поиска не заменяется/перерисовывается во время печати; фильтруются уже отрисованные карточки.
25. Запрещено блокировать `input`, `beforeinput`, `composition*` через `preventDefault()` или `stopImmediatePropagation()`.
26. Старые прямые обработчики поиска можно удалить однократным `cloneNode(true)` после первоначального рендера; дальше поле сохраняется до ухода со страницы.
27. На Android допускается лёгкое чтение `input.value` по таймеру только пока поле в фокусе, без вмешательства в IME.
28. Неоднозначные псевдорусские названия обрабатываются детерминированно; без сотен вариантов и edit-distance.
29. В новом entrypoint загружается только один актуальный поисковый модуль.
30. Запрещён `prewarm` расширенного поискового индекса в основном потоке телефона.
31. На Android отдельно проверяются скорость клавиатуры, ввод, пробелы, стирание и поиск без скрытия клавиатуры.
32. Если карточки фильтруются через `hidden`, CSS обязан гарантировать фактическое скрытие.
33. Unified Snapshot Writer формирует `searchKeys` для каждой команды и каждого участника.
34. `searchKeys` участника включают имя CRM, Telegram-имя, @username, команды, исходные названия, игровые ники, роли и игры; team `searchKeys` включают название, игру, транслитерации, pseudo-read и подтверждённые алиасы.
35. `searchKeys` — дополнительный слой; локальный поиск обязан работать независимо.
36. Итог поиска = `локальный поиск ИЛИ searchKeys`; server keys не уменьшают локальные результаты.
37. Контрольные алиасы: `Has ne dogonyat ↔ нас не догонят`, `XAOC ↔ хаос`, `TOPMO3OB HET ↔ тормозов нет`, `MOLOT POKA ↔ молот рока`, `HEPBbI/HEPBbl B HOPME ↔ нервы в норме`, `Mbl Pycckue ↔ мы русские`, `CKAZKA ↔ сказка`, `BEHOM ↔ веном`, `Aquamarine ↔ аквамарин`, `Da budet swet 5 ↔ да будет свет`, `Mike ↔ майк`, `Xabib ↔ хабиб`, `JoyBand ↔ джойбанд`, `1BY ↔ 1бу`, `BbllllKA (Royal Kingdom) ↔ вышка`.
38. Pseudo-Cyrillic чтение server keys выполняется по словам и только одним детерминированным вариантом.
39. При изменении алгоритма server search keys увеличивается `searchIndexVersion`, изменение входит в `dataHash`.
40. На страницах `Участники` и `Команды` над поиском расположен фильтр `Все / РМ / РК`; переключение не очищает query.
41. Активный game filter ограничивает и список, и область поиска.
42. Клавиатура закрывается при реальном движении пальцем, тапе вне поля или Enter; программный Android viewport scroll не должен снимать фокус.
43. В карточке версии истории перечисляются только фактические нововведения/исправления; credits/boilerplate не повторяются.
44. Для подтверждённого псевдорусского названия, которое generic parser читает неверно, допускается точечный alias.
45. Worker `/snapshot` обязан сохранять `searchKeys` и `searchIndexVersion`.
46. Кэш поискового haystack сбрасывается при смене snapshot object; новые server keys не должны требовать перезапуска приложения.
47. Аватары и фото команд кэшируются в IndexedDB. Avatar primary key = `avatar:<avatarFileId>`. Team-photo key = стабильная identity `team:<нормализованное название команды>\n<нормализованная игра>`; временный Google `photoUrl` запрещён как cache identity.
48. Изображения работают cache-first: локальный кэш → сеть; отказ IndexedDB не ломает изображения.
49. На слабом интернете запрещено массово скачивать все изображения одновременно; avatar network concurrency ≤ 2 в stable flow; v0.6 admin не должен устраивать массовый prewarm.
50. Медиакэш очищает старые записи примерно через 45 дней и ограничивается примерно 420 изображениями.
51. Собственная ава после восстановления из постоянного кэша не должна мигать буквенной заглушкой при rerender.
52. Forward navigation → `scrollY=0`; Back → сохранённая позиция предыдущего экрана.
53. Перед новой работой читать `START_HERE.md`, `CURRENT_STATE.md`, последние `WORK_HISTORY.md`, затем сверять runtime.
54. После принятого результата обновлять `CURRENT_STATE.md` и `WORK_HISTORY.md`; при изменении инварианта — `RELEASE_RULES.md`.
55. После live Apps Script изменения заново синхронизировать `apps-script-live/` через штатный script.
56. При изменении структуры Google Sheets обновлять `docs/tables/ADMIN_TABLE_STRUCTURE.md` и/или `PUBLIC_TABLE_STRUCTURE.md`.
57. Team status берётся только из живой `Команды!L`, проходит через snapshot/Worker; identity = `название + игра`; `Активен` получает золото, `На паузе` — нет.
58. Каталог активных команд имеет собственные `Все / РМ / РК` и поиск, независимые от обычной страницы `Команды`.
59. Крот активной команды не рендерится обычным `<img>` и не использует image-loader; на detail это кнопка каталога, на team-card — часть родительской карточки.
60. Client alias overlay — только страховка; основной стабильный источник подтверждённых alias = server-side `searchKeys` до построения client haystack.
61. Для крота v0.5.59 активный source = inline JPEG data-asset в `active-teams-v0559.css`; SVG-wrapper/внешний JPG не возвращать.
62. Заголовок каталога: **`Команды принимающие участие в базе спецназа`**.
63. Подтверждённые CRM-alias публикуются server-side через Unified Snapshot Writer; при изменении alias делать безопасный `clasp pull → patch → syntax check → clasp status → clasp push`, затем sync live mirror и проверка нового snapshot.
64. Перед точечным alias сверять exact имя из live snapshot/CRM, включая `I/l/1` и emoji.
65. Для фото команд разрешён только disk-only prewarm: уже сохранённые IndexedDB blobs можно поднять в память; сетево скачивать все team photos на старте запрещено. Cached photo показывается сразу, refresh выполняется неблокирующе; текущий interval = 30 минут.
66. Если у участника отсутствует `@username`, на месте username-action показывается **`Связаться`**. Правильная цепочка: Mini App → авторизованный `POST /contact-by-id` → Worker → @doveofpeace_bot → Telegram inline-кнопка `Открыть профиль` по raw Telegram ID. Прямой `tg://user?id=...` из Mini App запрещён как нерабочий подход. Если `@username` есть, сохраняется прежнее username-меню.
67. Авторизация `/auth` не должна падать от кратковременной задержки Worker через жёсткие 5 секунд. В v0.5.59 transport ждёт до 12 секунд и делает один автоматический повтор только для transient timeout/network ошибок; Android `AbortError code 20` нормализуется в `AUTH_TIMEOUT`. Внутренний `BUILD` в `app.js` обязан совпадать с текущей Mini App версией.
68. Не добавлять автоматические GitHub Actions smoke-workflow, которые генерируют failure-письма владельцу на обычных разработческих commits, без отдельной необходимости, проверки workflow и согласования. Worker runtime проверять напрямую по `/health` и/или функциональному smoke-test; GitHub commit сам по себе production-доказательством не является.
69. После любого Back/rerender списка участников post-render decorators обязаны восстанавливать динамические actions. Для карточек участников порядок: сначала `RoyalParticipantCardUX.decorate()`, затем `RoyalContactByTelegramId.decorate()`. Проверять как видимую кнопку `Назад`, так и Telegram native/system Back; `Связаться` не должно исчезать после возврата из профиля или команды.
70. На iPhone/iPad team-photo loader не имеет права очищать уже существующий рабочий `img.src` до готовности replacement из IndexedDB/proxy. iOS WebView может заметно задерживать decode; replacement должен получить время на реальный `load/decode`, а при временной ошибке кэша/прокси приложение сохраняет/возвращает исходный CRM source вместо принудительного `photo-error`/замка. Android-ветку без необходимости не менять.
71. **Не возвращать iOS fast-path из `stable-v0559.js 0.5.59.3`: пакетное создание session object URLs для всех team blobs и синхронная подмена `renderTeamDetail()` на реальном iPhone привели к полному исчезновению фото команд.** Любое новое ускорение iOS сначала делать изолированно, без отключения штатного loader/fallback, и проверять на реальном iPhone до публикации.
72. Безопасное ускорение team-photo cache допускается внутри штатного `media-persistent-cache`: одним readonly-проходом можно заранее сохранить в JS-памяти **IndexedDB record/blob references**, но нельзя заранее создавать `blob:` URL для всех команд, менять DOM, перехватывать `renderTeamDetail` или отключать штатный loader/fallback. Object URL создаётся только для реально открываемой команды; сетевой prewarm запрещён.
73. **Переименование существующей команды в `Команды!B` — каскадная операция.** До public/snapshot sync необходимо обновить все пять membership team-слотов `База участников` по identity `старое название + игра`. Ник, роль и game-columns не менять. Автоматический repair допустим только для однозначного decorative-prefix/emoji drift; полное/неоднозначное переименование без подтверждённого mapping не угадывать. Строгую public validation сохранять.
74. **v0.6 existing-participant write policy:** администратор вручную изменяет только CRM `Имя` и пять membership slots (`команда / роль / игровой ник`). Telegram ID, состояние чата, Telegram name, `@username`, дата V, U/AB/AC/AD и вычисляемые/system поля принадлежат боту/системе и должны быть **SERVER READ-ONLY**. Frontend обязан скрывать/блокировать их, но безопасность обеспечивается серверным whitelist: `updateParticipant` принимает только `name` и `memberships`; любое другое поле отклоняется до записи (`PARTICIPANT_FIELD_READ_ONLY`).
75. **v0.6 admin search:** админ-поиск по участникам и командам не должен деградировать до простого raw lowercase `.includes()`. Он использует deterministic hybrid forms, как обычный поиск: normalize/compact, кириллица↔латиница, human-read, один pseudo-read, confirmed aliases и доступные `searchKeys`. Для admin-only записей local search обязан работать без public snapshot. Поле ввода не перерисовывать на каждую букву и не блокировать IME.
76. **v0.6 admin avatars:** participant identity = raw Telegram ID, но persistent cache primary identity = существующий public `avatarFileId`. Admin и normal mode используют **один IndexedDB `royal-crm-media-cache`** и primary key `avatar:<avatarFileId>`. `avatar:tg-<id>` разрешён только как fallback/migration bridge для admin-only/startup cases; когда `avatarFileId` становится известен, blob мигрируется в primary key. Не заводить второй IndexedDB/отдельный долгоживущий admin avatar cache.
77. **v0.6 `Вышел` ordering:** порядок должен повторять физическую группу `База участников`, где стабильная `sortBaseByChatState_()` держит новые выходы выше старых. В admin UI при фильтре `Вышел` сортировать по source `row` по возрастанию. `AE Дата изменения` не считать датой выхода. После ухода из фильтра восстановить исходный list order; DOM-sort не должен запускать бесконечный MutationObserver/rerender цикл.
78. **v0.6 admin team media:** thumbnail и большая фотография team-detail обязаны использовать тот же IndexedDB `royal-crm-media-cache` и тот же stable key `team:<normalized name>\n<normalized game>`, что ordinary team-photo cache. Admin network fallback идёт через authenticated `/admin-team-photo`; route сначала ищет private `media/teams/<sha256(name+game)>.bin`, и только затем может использовать ephemeral `photoUrl` как compatibility fallback. `photoUrl` не является identity и его пустота не должна блокировать SHA-256 lookup.
79. **v0.6 admin team navigation:** тап по строке команды открывает normal-style team detail (`team-photo-box`, `team-detail-head`, `team-stats`, `team-members-list`) с данными из private admin snapshot, чтобы работали `Активен`, `На паузе` и `Неактивен`. Состав определяется по exact `team + game`. Back должен восстанавливать предыдущий admin list/search/filter/scroll state, а не сбрасывать пользователя на главную или новый пустой список.
80. **v0.6 admin team detail:** detail обязан показывать не только public-style фото/состав, но и полный private блок команды из листа `Команды`: `D лидер/подпись`, `E игроки`, `F общий спецназ`, `G сортировка`, `H скрины`, `I активность в базе`, `J активность вне базы`, `K среднее`, `L статус` и source row. Кнопка `Редактировать команду` должна переиспользовать существующий hardened `admin-write-v0600-v3.js` + photo bridge/optimistic revision; не создавать второй frontend write route. Пока серверный whitelist не расширен отдельно, E:L остаются read-only, а updateTeam меняет только разрешённые поля (`name + leader`, photo через photo bridge).
81. **v0.6 admin team metric rankings:** карточки `E игроки`, `F общий спецназ`, `H скрины`, `I активность в базе`, `J активность вне базы`, `K среднее` на admin team-detail открывают рейтинг **всех private admin teams** по соответствующему numeric field от большего к меньшему. Источник рейтинга = `adminData.teams`, не public snapshot, поэтому `Неактивен` и нулевые значения не отбрасываются. При равенстве tie-break детерминированный по team name/game. Строка рейтинга открывает team-detail этой команды; Back восстанавливает ranking/detail state. Не добавлять thumbnails/массовый media prewarm в список всех команд.
82. **v0.6 admin participant navigation/detail:** в admin participant list raw Telegram ID не показывается визуально; под именем показываются memberships/команды, при этом raw ID сохраняется только как скрытая техническая identity для search/avatar/editor. Тап по participant row не раскрывает `<details>`, а открывает normal-style participant detail из private `adminData.participants`, поэтому работают `В чате`, `Вышел` и другие admin-only записи. Detail показывает все private Sheet-поля участника, memberships кликабельны и открывают admin team-detail. Кнопка `Редактировать участника` переиспользует существующий hardened editor; отдельный write-flow запрещён. Карточки `U спецназ`, `AB скрины`, `AC активность в базе`, `AD активность вне базы` открывают рейтинги всех private admin participants numeric-desc; нули не отбрасываются, ranking rows не должны массово prewarm avatars. Back обязан восстанавливать list/detail/ranking state.
83. **v0.6 admin participant membership visuals:** memberships в admin participant list обязаны использовать тот же ordinary visual contract, что стабильная страница `Участники`: контейнер `membership-list` и отдельные `membership-pill` для каждого membership с `команда + роль + игра`. Существующие decorators `team-game-colors-v0535` и `active-teams-v0559` должны применяться повторно, чтобы РМ/РК окраска и золото `Активен` совпадали с обычным UI. Не возвращать одну объединённую текстовую строку команд. Внутри admin summary эти плашки display-only: tap по их области остаётся tap по participant summary и открывает admin participant detail, не ordinary team/public route.
84. **v0.6 participant delete:** удаление разрешается только если live `База участников!AF` в момент серверной операции точно равно `Вышел`. Клиент обязан показать явное подтверждение, но окончательную защиту обеспечивают Apps Script под `ScriptLock` + optimistic revision. Очищаются только source ranges `A:S`, `U:V`, `AB:AF`; array-formula columns `T` и `W:AA` не очищаются напрямую. После commit обязательны admin journal, stable base sort/formula restore, snapshot refresh и public-sync marker. Для любого другого chat state операция отклоняется.
85. **v0.6 team delete:** удаление разрешается только по exact identity `название + игра`, если live `Команды!L = Неактивен`, live `E = 0` и независимый scan всех пяти membership slots `База участников` по той же identity вернул 0 ссылок. Клиент показывает подтверждение; Apps Script повторяет все проверки под lock и проверяет revision. Очищаются только source cells `A:D`; formula columns `E:L` сохраняются. После commit обязательны admin journal, нормализация порядка, private-media cleanup, snapshot refresh и public-sync marker.
86. **v0.6 admin entry:** после подтверждённой admin eligibility вход `Админ режим` размещается внутри self-profile header справа от identity админа. Исходная grid-плитка скрывается, но остаётся eligibility anchor. Relocation обязан переживать повторные render/Back без дублей и исчезать при потере admin eligibility.
87. **v0.6 delete action visibility:** разрешённая кнопка `Удалить` должна быть видна прямо на private admin detail участника/команды, а не только внутри modal editor. Кнопка видна только при доказанном Worker `permissions.canDelete` и локальном eligibility (`Вышел` либо `Неактивен + 0`). Перед confirm frontend повторно загружает свежую private card/revision; все server guards и журнал остаются обязательными.
88. **v0.6 admin-write endpoint:** private snapshot не имеет права считать `ScriptApp.getService().getUrl()` доказательством production route при нескольких Apps Script deployments. Installer обязан выбрать ровно один существующий deployment `Таблица ЧП 1.3`, проверить его прямым non-mutating POST, внедрить exact `/exec` в deployment configuration до `clasp push` и подтвердить в свежем private snapshot одновременно `endpoint`, `endpointPinned=true`, `endpointSource=deployment-constant`. Script Property разрешён только как совместимый validated override и не может быть единственным rollout-механизмом: `clasp run` способен вернуть Apps Script storage exception с exit code 0. Worker разрешает edit/delete только при полном pinned contract; fallback service URL остаётся диагностическим и всегда read-only.
89. **v0.6 route-specific timeout:** mutation route `/admin-write` не имеет права использовать общий 5-second read timeout; текущий safety window = 60 секунд. `/admin-data`, последовательно выполняющий session/admin checks и private snapshot read, получает 20 секунд; `/auth` — 12 секунд, ordinary public reads — 5 секунд. Transport не повторяет `/admin-data`: bounded retries принадлежат shared admin-data client. Write transport retry допускается только с тем же `requestId`, чтобы server idempotency не создала дубль; timeout сам по себе не считается доказательством отсутствия commit.
90. **v0.6 WRITE_BUSY retry:** Unified/private snapshot и admin mutation могут использовать общий Apps Script ScriptLock только для короткого consistent Sheet capture/commit; GitHub I/O под этим lock запрещён. Явный server `WRITE_BUSY` означает, что mutation не начиналась, поэтому frontend может автоматически повторить операцию только bounded-число раз (сейчас 3: 0.7/1.4/2.5 секунды) и обязательно с тем же `requestId`. Нельзя автоматически повторять validation, stale revision, eligibility/delete conflicts или произвольные HTTP errors. Backend lock wait остаётся коротким (6 секунд); после исчерпания retries выводится исходный безопасный отказ.
91. **v0.6 commit-first snapshots:** успешная create/update/delete операция обязана сначала завершить Sheet mutation, journal и idempotency cache, после чего сразу вернуть success. После app write Worker запускает HMAC-signed direct unified refresh через `ctx.waitUntil()`; installable Sheet edit/change trigger выполняет direct flush в своём execution. One-off clock и recurring five-minute Unified Snapshot остаются durable retry/fallback, а не latency contract. Sheet capture выполняется под коротким `ScriptLock`, GitHub publish — после release и отдельно сериализуется; superseded capture не имеет права затереть более новую mutation. Frontend может немедленно применить только server-returned committed record/delete result; authoritative background payload принимается лишь после появления всех pending requestId в private journal.
92. **Публичная документация без PII:** `CURRENT_STATE.md`, `WORK_HISTORY.md`, changelog и другие публичные handoff-файлы не содержат реальные имена участников/администраторов, Telegram ID, requestId, dataHash, номера строк с персональными записями, exact private endpoint и другие операционные идентификаторы. Использовать обезличенные роли, агрегаты и названия сценариев. Исключение — заранее согласованные публичные credits.
93. **Синхронный handoff:** изменение active frontend build/entrypoint, Worker `main`/version, Apps Script write/snapshot contract, schema или search index считается незавершённым, пока в том же цикле не обновлены `CURRENT_STATE.md` и верх `WORK_HISTORY.md`; при изменении постоянного инварианта одновременно обновляется `RELEASE_RULES.md`.
94. **Repo и production документируются раздельно:** каждый handoff отдельно фиксирует repo target, live Apps Script source mirror и независимо подтверждённый production deployment/runtime. Commit, Pages source update, `clasp push` или mirror sync не подменяют `/health`, capability snapshot и device smoke; неподтверждённую версию запрещено обозначать как production.
95. **v0.6 shared admin read:** все frontend-потребители `/admin-data` используют один memory-only, session-bound, single-flight client. Повторяются только timeout/network и HTTP 502/503/504 с bounded delays; 401/403 не повторяются, очищают защищённый cache/UI и остаются fail-closed. Protected admin routes никогда не уходят в GAS fallback. Detail/editor переиспользуют уже загруженный snapshot; fresh permission gate передаёт тот же payload в write UI без второго read. Pending committed request IDs защищают общий cache от lagging private snapshot до появления journal confirmation.
96. **v0.6 admin audit v2:** любой mutation source-полей `База участников`/`Команды` обязан записать фактические semantic before/after через единый facade либо защищённый baseline reconcile; все текущие Mini App, manual Sheet, ChatKeeper bot и system-maintenance paths должны иметь реальный вызов, а не только экспорт helper. `Админ журнал!A:L` остаётся v1-compatible, v2 занимает `M:Y`; `requestId` продолжает искаться через постоянный dedupe/index и legacy fallback. Journal/index append выполняется только explicit next-row `getRange(...).setValues()` под одним `ScriptLock`, `appendRow()` запрещён для v2; caller с уже удерживаемым lock передаёт `lockAlreadyHeld=true`, вложенный `tryLock` запрещён. Installable triggers активируют v2 только по exact versioned token текущей implementation/schema: `MINIAPP_auditV2Activate()` под lock сначала удаляет прежний token, готовит schema/index и свежий непустой baseline, делает flush, подтверждает hidden + non-warning sheet protection для journal/index/baseline и пишет token последним; stale `1`/old token, failed hide/protect или иная failed activation оставляют backend disabled. При disabled Mini App обязан продолжать legacy A:L, manual/bot/system hooks и duplicate lookup не мутируют audit storage; `Deactivate()` удаляет token. При любом изменении реализации token обязательно увеличивается до source push. Baseline скрыт/защищён, не переписывается на no-diff, не выполняет полный clear/rewrite после child reconcile и не продвигается после failed append; successful child event условно ремонтирует только собственный target. Partial journal/index commit ремонтируется при active outer request lookup только если live target всё ещё имеет сохранённый committed fingerprint; старый duplicate не имеет права откатить/продвинуть baseline поверх более нового source-state. Team rename после сортировки объединяется в один update только при unique same-game + unchanged leader/photo signature; неоднозначность остаётся separate events. Formula-only recalculation и derived/public snapshot publish не считаются отдельными business events; editor берётся только из installable event `e.user`, включая structural onChange, иначе обозначается честно, secret URL и diagnostic metadata не выводятся frontend как пользовательский текст. Любой будущий writer обязан добавить source/actor/target/outcome contract и integration test.
97. **Runtime-only ChatKeeper credential:** webhook credential запрещено хранить literal-значением в публичном source. Runtime file01 читает только named Script Property и при отсутствии/ошибке чтения отклоняет запрос fail-closed. Для безопасного перехода Stage 1 может один раз перенести legacy global в property, пока прежний file01 ещё live, но migration возвращает только metadata и обязана быть семантически подтверждена до Stage 2. Rollback не удаляет property. Уже публичное историческое значение считается раскрытым и ротируется отдельным согласованным изменением ChatKeeper + Script Property только после успешного rollout/smoke и закрытия rollback-окна; значение не допускается в git, CLI-команды, логи, backup metadata или документацию.

## Текущая версия

На 22.08.2026 стабильная версия для обычного запуска: **`v0.5.59`**.
Отдельный admin-preview: **`v0.6.0`** через `startapp=v0600`; не делать его общим entrypoint до завершения admin smoke-test.

Стабильная `v0.5.59` сохраняет:
- статус команды из `Команды!L` через Unified Snapshot/Worker;
- золотую маркировку активных команд;
- inline JPEG-крота на detail/team cards;
- каталог `Команды принимающие участие в базе спецназа` с независимыми фильтрами и поиском;
- server alias `BbllllKA / Royal Kingdom ↔ вышка` через writer `1.2.7`, `searchIndexVersion=1.1.3`;
- каскадное переименование team identity в live Apps Script и pre-snapshot repair однозначного decorative drift;
- постоянный team-photo cache key `команда + игра`;
- safe disk-record warm в `media-persistent-cache-v0554.js 0.5.54.2`;
- iOS-safe team-photo guard `0.5.59.2`; неудачный fast patch `0.5.59.3` откатан;
- кнопку `Связаться` через Worker/Голубца для участников без `@username`;
- восстановление кнопок `Связаться` после Back/rerender;
- устойчивую `/auth`: 12 секунд + один automatic retry;
- credits `@sfinks_spb`, `@O_Chaplygina`, `@Yanochka_2404`, `@DmitryRoyal`.

Admin-preview `v0.6.0` дополнительно использует:
- private admin snapshot `0.6.0-write.5` + optimistic revisions;
- Worker-signed HMAC write transport;
- защищённые admin participant/team mutations;
- team-photo upload + rename cleanup;
- admin journal;
- existing-participant server whitelist `name + memberships`;
- deterministic admin hybrid search + public `searchKeys` when available;
- единую persistent media DB с ordinary mode: avatar primary `avatar:<avatarFileId>`, team `team:<name+game>`;
- ordinary-style отдельные membership pills в admin participant list с теми же RM/RK и active-team decorators;
- normal-style admin participant detail с private fields, team links, hardened editor и U/AB/AC/AD rankings;
- normal-style admin team detail с private participants, полным D:L блоком и кнопкой hardened editor;
- team metric rankings E/F/H/I/J/K по полному private team set;
- `Вышел` ordering по physical source row, newest first;
- production Apps Script/private snapshot = `0.6.0-write.5`;
- live write.5 содержит только два узких destructive flow: participant `AF=Вышел` и team `L=Неактивен + E=0 + refs=0`, с confirm/revision/server recheck/journal и сохранением formula columns;
- frontend candidate build `20260822-1050`: shared admin-data client `.1`, admin read `.4`, write UI `.9`, route-specific 20/60-second admin windows, bounded transient read retry, single-flight cache и background journal-confirmed refresh;
- production Apps Script: atomic membership range write, Sheet commit-first, direct unified snapshot refresh и durable one-off/5-minute fallback без GitHub I/O под `ScriptLock`;
- production Worker `1.28.0` держит endpoint fail-closed и запускает signed snapshot refresh через `ctx.waitUntil()` после committed app write.

Все предыдущие версии сохраняются в истории изменений без удаления.


## Security invariants

- Production Google Sheets MUST remain Restricted: no `anyone` reader/writer permission; Apps Script accesses them as the deploying owner.
- Secrets/tokens/webhook credentials MUST live only in Script Properties, Cloudflare secrets or another private secret store; literal credentials are forbidden in public GitHub source/mirror/docs.


### Mini App background refresh / visual stability

- Do not run a permanent full public/admin snapshot reload watchdog on a fixed short interval inside the Mini App. Background refresh after explicit writes or user actions is allowed; continuous polling that can repaint Telegram WebView must be opt-in and proven visually stable.


### Admin participant editor surface

- Existing participant edit UI must expose only server-writable participant fields (`name` + memberships). Telegram name and Telegram ID may be shown read-only for verification; bot/system fields (chat state, username, dates, specnaz/screens/activity counters) belong in the admin detail card, not the edit form.

- Admin context is sticky: a participant/team navigation that originates from any admin list, detail, ranking, roster, or membership pill must open the corresponding protected admin detail; ordinary/public participant or team routers must never win that transition.

- Moving admin edit controls must not break protected media. Admin team detail must keep/re-arm authenticated team-photo loading after layout/DOM relocation and may use a bounded direct refetch fallback.

- Admin team list must preserve the same game color language as ordinary mode: Royal Kingdom cards are red and Royal Match cards are blue.

- Admin search must release the mobile keyboard when focus/gesture moves away from its search field, matching ordinary-mode keyboard behavior.

- Admin create actions are direct: do not reintroduce a separate global «Режим редактирования» switch; keep direct Add team / Add participant actions and per-record edit entry points.

- Once an authenticated admin team image has loaded successfully, a transient media refresh failure must not replace it with the castle fallback during the same Mini App session.

- Admin team detail edit controls must ignore the navigation compatibility/ghost tap that created the detail page; editing starts only from a deliberate tap after the page transition has settled.

- Admin team media loading must be bounded and viewport-prioritized. Never fan out protected `/admin-team-photo` requests for the whole team directory at once; identical requests should be coalesced.

- Admin write transport retries must reuse the exact same requestId/body. Transient network and 408/425/429/502/503/504 failures may be retried; permanent auth/validation/conflict responses must not be replayed as new mutations.

- Active-team decoration must run after asynchronous admin team detail rendering; the active-team indicator must not depend on a later tap/input event.


### Owner-private Telegram error and receipt persistence

- An installed commit timer is checked without the global sheet lock; timer creation remains serialized with a second check.
- The ingress error handler must contain its own storage/lock failures and preserve sanitized primary and secondary codes separately.
- Per-update delivery receipts precede shared cursor/outbox finalization. A confirmed answer receipt may recover an existing prepared commit payload; fallback or ambiguous sends must never be committed as an AI answer.
- The minute retry remains commit-only. Do not automatically resend an ambiguous Telegram operation or discard its prepared payload. Apps Script and Telegram do not share an atomic transaction; offline replay tests are not proof of universal exactly-once delivery.


## Game team links (RM/RK, 18.10.2026)

Optional gameTeamId applies to Royal Match and Royal Kingdom, scoped by canonical game. Sosiska picker must reuse existing
search/filters and preserve the CRM editor/photo draft. Binding never starts monitoring.
The live card shows leader first, then co-leaders, at most four game players in total.
Existing CRM membership list is independent. Store ID as text in owned Команды!M,
refuse occupied columns, preserve photo C/formula E:L and include linked ID in revision.
Every game-card cache hit must still validate current CRM access and current binding.


### RM emblem identity

Emblem is the validated numeric Logo/TeamLogo from a linked Royal Match team,
never guessed from CRM name. Zero is valid; unknown/out-of-catalogue IDs render
no substitute. Static owner-supplied catalogue0–175. Image alt must be empty and
aria-hidden so existing name-based CRM text/routing is unchanged. RK cannot
inherit RM art. Preserve screenshots and existing private media loaders; bounded
viewport reads and session/revocation/unlink clearing, no directory network prewarm.


### Linked RM card saved data

Successful card data is persistent and cache-first after authentication/current
CRM binding lookup, followed by background refresh on every open. Separate users
and public/admin modes; include game and linked game ID in identity. Never persist
session tokens. Keep the saved timestamp and data on transient network failure;
auth denial clears saved cards. Storage failure must not prevent network loading.


### Team-name emoji prefill

RM and RK name prefixes use their own validated numeric catalogue identities (176 RM,184 RK). Never reuse RM symbol indices for RK. Preserve manual
prefixes and typing; never overwrite a changed game, ID, session or closed form
from a late response. Auto-prefill is a draft edit; only normal Save persists it.
Unknown logos have no inferred prefix; no mass renaming on data load. RK editor/picker behavior follows the same no-space, draft-only, manual-prefix and late-response rules as RM.

Owner format correction15.10.2026: no separator between team emoji and name (🇷🇺FORTUNA). Preserve spaces inside the actual team name.


### Emoji beside a linked game emblem

Suppress a leading name emoji only visually and only when the linked emblem
image has loaded successfully. Retain original textContent and CRM/data-route
identities. No bound ID, unknown/pending/broken image, unlink or cleared emblem
means the original emoji remains visible. Stored names and editor values retain
the no-space emoji prefix; this display rule must never mass-rename records.


### Sosiska membership history

Membership identity is raw UserId across every stored snapshot page. Initial
baseline is not an arrival. Preserve repeated exit/return events without duplicate
player identities; report interval observation dates, never invented exact times
or reasons for leaving. Partial history must be marked. Historical absentees
cannot inflate the current roster count or be sent to current-roster-only profile
lookup; keep their activity accessible. Membership event detail is opt-in for
the frontend and must not inflate existing backend AI period payloads.

An explicit historical-player profile action may use the separate read-only native
getProfile operation by exact game-scoped UserId; this is not a current-roster
lookup. Never infer current membership from old snapshots. Only a validated live
profile TeamId may establish current team membership: positive ID opens that exact
game-scoped team and roster; numeric zero means no team; missing/invalid ID or
failed profile remains unknown. RM and RK profile/team IDs, statistics and routes
must never cross. Viewing a profile/team must not create a watch or capture.


### Sequential admin writes

A private GET started before an accepted mutation cannot roll back committed
records, including consumers joining that in-flight GET after commit. Apply
known rename aliases locally without bypassing server revision/access checks.
Receipt probes and explicit retry of an ambiguous outcome must retain the same
requestId and immutable payload/photo; never create a fresh logical mutation.
Permanent errors are not replayed. Complete successful records must not wait
for a full snapshot solely because queue metadata is absent. No permanent
full-snapshot watchdog; late results must not control a different modal.


### Team media conflict recovery

Compare immutable bytes with Git blob identity before creating a redundant media
commit. Retry only bounded branch/SHA conflicts with the identical bytes and a
fresh target SHA; denied/rate-limited writes are not blind retries. Batch membership
reads must preserve game isolation, decoration ambiguity and write only the
originally owned source cells, without overwriting nick/role/formula columns.


### Sosiska human-readable reports

Keep raw player identity in internal analysis stages; final prose uses Russian
terms, source-backed period boundaries and Moscow time. Never translate names
or infer unobserved leagues/bonuses/exact activity times. Model output is escaped
before optional markup rendering. Legacy report text is retained. Full-period
roster starts collapsed; player/hour details and metric state remain usable.
Hour labels and numeric rates must remain unbroken under the complete app CSS.


### Agent self-diagnostics

Agent cards remain admin-only. Green online requires a successful game-server read no older than90 seconds; configured health is not proof. Busy queues must not be reported as offline. Connection failures preserve only the last confirmed level, mark it unverified, and clear green. Refresh only while the card is visible; reject late responses after session/access changes. The public-safe status registry contains agent IDs/game/level/state/times only, never credentials or arbitrary upstream URLs.


### Royal Kingdom linked cards

Select the agent and credential from the server-owned canonical CRM game, never from an arbitrary URL or a caller-supplied team ID. Same numeric IDs in RM and RK are different cache identities. RK uses its own 0–183 emblem catalogue, native Score/MinCup/IsOpen and Cup for players; RM projection is unchanged. Existing Команды!M header `ID команды RM` remains a legacy ownership marker for both games; column A supplies the game. Do not migrate, clear or overwrite unrelated columns. Leader comes first, followed by unique current co-leaders, at most four players. Binding and opening cards never starts monitoring.


### Linked team-card title and help display (18.10.2026)

In both RM and RK linked team cards, display the full team name on one line. Place the emblem to the left of the name in the same row, never below it. No ellipsis, truncation or wrapping: use the remaining title width and measure font fit. Keep raw CRM identity unchanged and refit after width/font/emblem updates. Hide weekly team help and player help in this card; keep crowns/cups and level. Other profile/history/observation consumers retain their data.

Linked RK teams must receive their own game emblem on every CRM surface already decorated for RM: public/admin directories, details, rankings and participant membership/profile links. Replace only the visual emoji after image load; keep raw name/route identity. Cache by game + ID, retain visibility gating and two-request limit, and clear images on unlink/access loss.

RK emblem server identity is the native TeamLogoCatalog.configsArray index, not visualOrder or screenshot position. Validate against the extracted native catalogue: Russia140, flags124–179, new symbols180–183. Keep raw server IDs unchanged; images and editable emoji must share the native mapping. Never repair one team by name or apply a global offset to all IDs.

Sosiska events, team brackets and all help metrics are owner-only for verified Telegram1456874273 (@AnSoloway). Other admins/users must neither receive nor calculate/include them in AI inputs, old reports, timeline/export/profile/raw team payloads. Use server projection after shared cache reads, deny event routes before upstream, separate owner/basic AI namespaces, require current owner authorization for full exports, and default frontend capability to false per session. Preserve storage and normal levels/crowns/cups/roster functionality.


### Team specnaz ordering

The team directory and active-team directory sort by total specnaz points descending, then by distinct current CRM members whose individual specnaz score is positive. Use exact CRM name + canonical game; do not collapse symbols or RM/RK names. Repeated membership slots or Telegram IDs cannot inflate scored-member counts. Public totals are computed from the same snapshot memberships/scores as the displayed roster; the admin «Общий спецназ» ranking retains authoritative Команды!F and applies the positive-member tie breaker using private participants. Complete ties preserve prior order. Sorting must not mutate persistent snapshot arrays, reset queries/game filters, or fetch private data for public rendering.


### Directory visibility and zero-score activity

Public visibility policies must run for all supported/current/future releases, never depend on one exact build number. Public directories omit inactive teams and teams with no current displayed roster members; paused teams with members remain. Server snapshot projection and frontend warm-cache/render paths both enforce this without filtering the separate private admin snapshot. At zero specnaz, order by Команды!I activity in the base descending, then Команды!J activity outside the base descending. Positive specnaz retains the distinct positive-member tie breaker. Return only the required CRM numeric aggregates to authorized ordinary users; never forward the private admin snapshot or game-event/help fields. Aggregate changes must change the public dataHash/ETag. Browser fixtures must load the real visibility and roster-counter modules, and server tests must verify private-only records never leak.


### Admin-only battle base (06.11.2026)

The Royal CRM Mini App «База битв» is visible only to verified Telegram chat administrators. Hiding the tile is presentation only: /admin-battle-base must independently validate the signed app session and current Telegram admin status. The Gateway index endpoint must validate that same session through the Mini App /verify-admin-session endpoint before returning any data. Never trust a caller-supplied Telegram ID or a frontend-only role flag.

D1 remains the single source of truth. Do not copy competition records into Google Sheets. Build a compact read-only search index in the dedicated COMPETITION_INDEX_CACHE KV namespace. New successful competition persistence marks the index dirty; rebuild no more frequently than once per 30 minutes, with a 60-minute fallback TTL and a 5-minute Mini App memory cache. Searches and keystrokes must never issue D1 queries. Serve a bounded stale index (up to 7 days) only when refresh fails, and mark it stale in the API response.

The general admin battle base includes parsed/review standard competition screenshots only. Exclude owner-epic-archive-v1 and every owner-only Sosiska event/bracket/help-metric payload. Preserve source links, author/caption and Telegram publication timestamps. Date filters mean Telegram publication date, not an inferred competition date; unknown dates remain unknown. Never infer a battle date or merge separate screenshots into a single event without verified evidence. RM/RK, battle/tournament, final/intermediate, review status and the green community row retain their stored meaning.


### Build compatibility for shared modules

A shared frontend module that supports a release line must not gate itself on one
exact patch build. Use an explicit compatible major/minor range (for example,
`0.6.x`) and keep incompatible release lines disabled when their contract may
differ. Add regression coverage for the original build, the current build, a
future patch in the same line, and at least one incompatible minor/major line.
Every new app entrypoint must keep its matching changelog, update both permanent
redirects, and preserve the complete Telegram launch query and hash.


### Cached startup and background refresh (10.12.2026)

Cached CRM content is displayed only after fresh Telegram membership/access approval. Scope persisted snapshots by API, verified user, role and membership; never persist session credentials or private admin payloads. Invalid/expired/different-scope data is discarded, explicit access denial clears both in-memory access and saved snapshot. A transient refresh failure preserves the last authorized screen. Compare raw server content before client decoration; identical refreshes preserve DOM and avatars. Background refreshes must preserve search/focus/scroll and must not navigate away from details/projects/admin state. Every loadSnapshot wrapper forwards arguments so forced refresh supersedes a pending request. A deferred entrypoint must finish registering feature wrappers before authentication reveals navigation, and version loaders must honor its declared current changelog.


### Small protected reads (10.12.2026)

Media, avatar, role and game-card authorization must not regenerate per-participant identities, history or award projections for the entire CRM. Reuse a fresh verdict only within the exact authenticated request/env/token scope. Each external invocation rechecks membership and admin changes; only concurrently pending probes may coalesce. Public visibility, private admin binding ownership, raw game/name/ID identity, owner-only metrics, streamed media and range semantics remain enforced. Performance checks must count actual crypto/upstream work through the complete Worker chain at realistic directory sizes; mocked frontend success responses alone are not evidence of authenticated backend success.


### Uniform list achievements and membership names (10.12.2026)

Small list awards share the longest existing capsule size, currently 112x36px. Measure visible capsule frames, not transparent PNG padding; retain the original artwork and any small crest ornament. Keep left award alignment and right identity/team alignment. Test both width and height on narrow screens. Membership team names and emblems share one line without truncating or changing raw CRM identity. Font fitting must respond to width/fonts/late image changes, preserve independent links, and require no extra backend requests.


### Own awards and award editing (10.12.2026)

Home/My Profile awards use the unique verified raw Telegram ID and the existing authorized snapshot, with no private-data or additional network fetch for display. Project awards open their corresponding projects; keep rank and team actions independent. Pin raw team/game metadata before visual emblem decoration instead of reconstructing identity from decorated text. The award editor must support compatible patch releases and both project codes, reuse authenticated journaled server writes, and update saved client awards only on server confirmation. Test Home and My Profile navigation, actual admin controls, grant/revoke and denied saves for member/admin layouts. Scope browser targets to the active panel or exact own card; await the dedicated participant profile before editing.


### Transient membership checks (11.12.2026)

A temporary Bot API transport/upstream failure is unavailable verification, never permission to open the app and never an authoritative membership denial. Retry only within a bounded live budget, including response-body deadlines and abort-ignoring transports. Respect definitive status changes and permanent failures without retry storms; never reuse a completed positive member/admin verdict across external requests. Frontend retry is limited to retryable MEMBERSHIP_UNAVAILABLE; keep Telegram signature validation, CRM eligibility and fresh live checks mandatory. Verify recovery, persistent failure, exit/demotion, permanent errors and unchanged protected-read costs.

## Battle-base reliability invariant (2026-12-11)

/admin-battle-base uses its own 35-second frontend budget; never restore the generic 5-second cutoff or GAS fallback. Bound the entire gateway fetch and body read. Verify current admin rights before any server cache read. Never use cached data after gateway 401/403 or failed live authorization. Stale indexes must retain their original timestamps, be visibly marked stale, and be no older than seven days. Client saved views are memory-only, scoped by authenticated session and exact filters, purged on denied access/session change. Transient refresh failures preserve matching displayed results; unrelated filters never reuse them. Keep slow-response, stalled-body, stale-age, denial and browser isolation regression tests in release CI.

## Telegram message navigation (2026-12-11)

Current entrypoint must have one window-capture click owner for Telegram anchors, including battle-base target=_blank source links and Specnaz history links. Use the current Telegram.WebApp.openTelegramLink on every activation; preserve exact message/thread URL and request fresh native resolution. Do not restore touchend navigation, timed duplicate calls, per-URL permanent locks or a requirement for focus/visibility events after native return. Preserve browser href fallback and external/modified/download behavior. Keep repeated touch/click/keyboard navigation and absent-return-event coverage in browser CI. Native Android acceptance must be distinguished from a controlled bridge fixture.

## Android Telegram navigation supersedes v0.6.27 SDK-only rule (2026-12-11)

Owner confirmed v0.6.27 did not fix repeated opens. For WebApp platform android, use main-frame navigation of the original HTTPS Telegram link so Telegram's native URL interceptor owns it; never use tg:// as a universal workaround (client protocol allowlist). Other platforms retain SDK routing. Keep exact message/topic/query destination, one navigation per click and no reload/timed retries. Tests must distinguish repeated SDK-call mocks from main-frame navigation/interception and from real native-phone acceptance. No claim of successful phone acceptance without user/runtime evidence.

## Android private-post sheet workaround supersedes v0.6.28 route (2026-12-11)

For supported Android private-post links only, v0.6.29 selects native openmessage through a fresh popup because that branch calls dismissAllWeb with retained tabs. Do not mistake repeated SDK-call or HTTP204 mocks for native sheet acceptance. Retain raw source href and exact numeric chat/post IDs. Unknown/comment/media parameters stay on the original route; other clients are unchanged. Do not use WebApp.close, reload, timed retries or duplicate navigations. Internal Android link/popup compatibility and topic/aggregate view behavior require real client acceptance; keep prior rejected releases explicitly rejected in state history.

## Runtime connectivity acceptance (2026-12-11)

Preserve live RM_NETWORK_ENABLED and RK_NETWORK_ENABLED settings when releasing isolated game Workers; do not overwrite operational settings from a stale staged default. Changes to a network flag require before/after binding inventory and rollback evidence. Public health200 or an upstream401 proves reachability only; it does not prove authenticated game reads. Home «Нет связи» can mean a failed status request. Record separately configuration restoration, authenticated game acceptance, protected Mini App delivery, and archive/index reads. Never declare both agents/base restored from a single configuration or mock test.

## Verified-member battle archive and opt-in Spy (2026-12-12)

Owner explicitly superseded admin-only visibility/access for the ordinary battle archive: use `/battle-base` and dedicated `/verify-battle-session` with fresh Telegram membership and CRM eligibility. Keep `/verify-admin-session` and all other admin routes strict; do not publish owner/epic records. Preserve the 35-second archive budget, session/filter-scoped memory cache and denied-access purging.

Public Spy observations are explicit admin opt-in, independently scheduled per game/team in a separate named DO instance. Never read or publish private-watch history or change private schedules when publishing. Use allowlist game-data projection only. Every public request needs current app access; every write needs current admin + CRM access, without a completed positive auth cache across requests. Disabling publication immediately denies history/download and invalidates in-progress download pagination. Member UI has view/download only. Keep full app browser checks, real workerd/SQLite isolation/permissions tests and fixture-vs-live acceptance distinctions.

## Spy must reuse the Sosiska viewer (2026-12-12)

Owner rejected the separate simplified public viewer. Keep one shared Sosiska rendering/interaction implementation with an explicit public mode, game-aware public transport, and server allowlisted public archive/report operations. Public mode must expose no tracking/interval/capture/folder-edit/admin-publish controls, and forged actions must not reach private mutations. Keep standard graph/roster/player/membership/history/comparison/date-export behavior. Public AI jobs use isolated named instances and recheck publication of every report team. Never satisfy UI parity by returning private watch history or owner-only metrics. Retain old public snapshot compatibility and cold-start public job isolation tests. Tile caption is «Отслеживание соперников».

## Published Spy full history supersedes separate-archive rule (2026-12-12)
Owner explicitly requested all accumulated Sosiska history for an enabled public team, including snapshots before publication. This narrow exception supersedes earlier no-private-history wording: gate exact game/team and live membership first, project only allowlisted basic game observations, and merge by original timestamp (private Sosiska wins an exact-time tie). No other teams, private schedules, HelpCount, owner event metrics, raw secrets or administrative operations may be exposed. Keep both observation sources intact. Recompute public changes and pin pagination/export/analysis to fixed source heads; validate requested heads against source. Current team/label requests must not build the full historical index. A bounded preparation response is retryable, access denial is not. Keep earlier-member profile, JSON Content-Type, long-archive, pagination, workerd/browser and revocation tests; distinguish actual native-phone and live network acceptance.


## Срок отслеживания — 21.12.2026
Новые обычные/публичные watches имеют независимый срок (80 часов по умолчанию, null — бессрочно). Действующие legacy watches без срока бессрочны. Первый истёкший срок обязывает остановить оба watches и удалить снимки/производные отчёты только точной пары game/teamId. Сохранять durable намерение очистки и блокировать повторное включение на время очистки; повторять ошибки. Не сбрасывать таймер при сохранении того же срока, не менять права или примыкающие данные. Таймер Cloudflare работает независимо от клиента.

## 22.12.2026 — напоминания о подписи «Спецназ»
Администраторы и владелец ЧП — только получатели напоминаний; они никогда не являются кандидатами на подпись «Спецназ» независимо от очков. Использовать свежие Telegram getChatAdministrators и getChatMember по raw ID, не hardcode имён/ников. Исключать всех текущих админов до bounded candidate scan, включая ранее сохранённые pending records; повторно проверять демотированных участников. Порог 14, private projection, прежний trigger и existing delivery dedupe сохраняются. Не изменять очки или права.
