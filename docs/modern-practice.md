# DotLearn · 100 коротких практикумов

**Как заниматься.** Выбери тему в библиотеке по названию или идентификатору. Прочитай задачу, закрой пример и попробуй восстановить его сам. После проверки объясни, что изменится при другом входе. У каждой темы есть русская и английская версии, один разобранный пример и три задания с проверкой.

Это самостоятельные практикумы, а не новые компиляторы. Два задания проверяют выбор и разбор ситуации, одно принимает точный фрагмент. Языковые примеры показывают небольшие участки программы и иногда предполагают уже созданные объекты, импорты или набор данных. Конфигурационные фрагменты вставляют в соответствующий раздел файла. Схемы интеграций показывают порядок действий, а не готовые сетевые вызовы. Для прохождения не нужны внешние ключи, рабочие аккаунты или отправка данных.

**How to study.** Search the library by title or slug. Read the goal, hide the example, reconstruct the missing fragment, then explain the changed case. Each unit contains two scored choices and one exact blank in each language. Examples are excerpts, not standalone programs. Integration diagrams are illustrative and do not send requests.

## Маршруты

- **Системная разработка**. Начни с `rust-edition-2024`, `rust-workspace-resolver` и `rust-entry-api`. Затем раздели обработку потока между рабочими потоками и реши, где ограничить очередь.
- **Интерфейс**. Опиши контракт ответа в `ts-satisfies`, проверь неизвестный ключ, отмени устаревший запрос и объяви результат без перемещения фокуса. Покрой поведение устойчивым тестом.
- **Сервис и данные**. Выбери Go или Python, определи границу времени ожидания и переход к обработке ошибок. В PostgreSQL отработай ограничения, стабильное чтение и атомарное обновление.
- **Эксплуатация**. Сравни готовность и живость, рассчитай резерв ресурсов, затем проверь разрешения, обращение с секретами и минимальный состав журналов.
- **Интеграции с моделями**. Отдели формат от достоверности, поиск от проверки источника, запрос инструмента от исполнения. Заверши сравнением на контрольных примерах и проверкой человеком.

## Программа / Index

Ссылки открывают файлы теории на выбранном языке. Задания находятся в соседнем каталоге `exercises`. Внизу каждой главы есть ссылка на документацию.

### Rust 2024 и стандартная библиотека · 20

1. [Переход на редакцию 2024](../topics/rust-edition-2024/theory/00-overview.ru.mdx) · [Moving to Edition 2024](../topics/rust-edition-2024/theory/00-overview.en.mdx)
2. [Общее рабочее пространство Cargo](../topics/rust-workspace-resolver/theory/00-overview.ru.mdx) · [Shared Cargo workspaces](../topics/rust-workspace-resolver/theory/00-overview.en.mdx)
3. [Счётчик без второго поиска](../topics/rust-entry-api/theory/00-overview.ru.mdx) · [Single-lookup counters](../topics/rust-entry-api/theory/00-overview.en.mdx)
4. [Двусторонняя очередь](../topics/rust-deque/theory/00-overview.ru.mdx) · [A double-ended queue](../topics/rust-deque/theory/00-overview.en.mdx)
5. [Пакеты фиксированного размера](../topics/rust-exact-chunks/theory/00-overview.ru.mdx) · [Fixed-width records](../topics/rust-exact-chunks/theory/00-overview.en.mdx)
6. [Совместное владение между потоками](../topics/rust-shared-arc/theory/00-overview.ru.mdx) · [Sharing immutable data across threads](../topics/rust-shared-arc/theory/00-overview.en.mdx)
7. [Время жизни блокировки](../topics/rust-mutex-scope/theory/00-overview.ru.mdx) · [Lock guard lifetime](../topics/rust-mutex-scope/theory/00-overview.en.mdx)
8. [Однократная инициализация](../topics/rust-once-lock/theory/00-overview.ru.mdx) · [One-time initialization](../topics/rust-once-lock/theory/00-overview.en.mdx)
9. [Поток с заимствованием](../topics/rust-scoped-thread/theory/00-overview.ru.mdx) · [Scoped thread borrowing](../topics/rust-scoped-thread/theory/00-overview.en.mdx)
10. [Обратное давление в канале](../topics/rust-backpressure/theory/00-overview.ru.mdx) · [Channel backpressure](../topics/rust-backpressure/theory/00-overview.en.mdx)
11. [Чтение строк с буфером](../topics/rust-buffered-lines/theory/00-overview.ru.mdx) · [Buffered line reading](../topics/rust-buffered-lines/theory/00-overview.en.mdx)
12. [Заимствования во время исполнения](../topics/rust-runtime-borrow/theory/00-overview.ru.mdx) · [Runtime borrow checks](../topics/rust-runtime-borrow/theory/00-overview.en.mdx)
13. [Копирование при изменении](../topics/rust-cow/theory/00-overview.ru.mdx) · [Copy on write](../topics/rust-cow/theory/00-overview.en.mdx)
14. [Цепочка операций с ошибкой](../topics/rust-result-chain/theory/00-overview.ru.mdx) · [Fallible pipelines](../topics/rust-result-chain/theory/00-overview.en.mdx)
15. [Расширения файлов без разбора строки](../topics/rust-paths/theory/00-overview.ru.mdx) · [File extensions without string splitting](../topics/rust-paths/theory/00-overview.en.mdx)
16. [Безопасные байтовые границы UTF-8](../topics/rust-utf8-boundaries/theory/00-overview.ru.mdx) · [Safe UTF-8 byte boundaries](../topics/rust-utf8-boundaries/theory/00-overview.en.mdx)
17. [Насыщение счётчика](../topics/rust-saturating/theory/00-overview.ru.mdx) · [Saturating counters](../topics/rust-saturating/theory/00-overview.en.mdx)
18. [Интервалы без календарных часов](../topics/rust-elapsed/theory/00-overview.ru.mdx) · [Timing without wall clocks](../topics/rust-elapsed/theory/00-overview.en.mdx)
19. [Проверяемое сужение типа](../topics/rust-try-from/theory/00-overview.ru.mdx) · [Checked narrowing](../topics/rust-try-from/theory/00-overview.en.mdx)
20. [Ленивый поиск в итераторе](../topics/rust-lazy-scan/theory/00-overview.ru.mdx) · [Lazy iterator search](../topics/rust-lazy-scan/theory/00-overview.en.mdx)

### TypeScript · 8

21. [Контракт без потери вывода типа](../topics/ts-satisfies/theory/00-overview.ru.mdx) · [Check a shape without widening it](../topics/ts-satisfies/theory/00-overview.en.mdx)
22. [Исчерпывающий разбор вариантов](../topics/ts-exhaustive/theory/00-overview.ru.mdx) · [Exhaustive union checks](../topics/ts-exhaustive/theory/00-overview.en.mdx)
23. [Проверка имён полей](../topics/ts-keyof/theory/00-overview.ru.mdx) · [Checked property names](../topics/ts-keyof/theory/00-overview.en.mdx)
24. [Тип элемента массива](../topics/ts-indexed-access/theory/00-overview.ru.mdx) · [Array element types](../topics/ts-indexed-access/theory/00-overview.en.mdx)
25. [Обязательные поля формы](../topics/ts-mapped/theory/00-overview.ru.mdx) · [Required form fields](../topics/ts-mapped/theory/00-overview.en.mdx)
26. [Фильтр объединения](../topics/ts-conditional/theory/00-overview.ru.mdx) · [Filtering a union](../topics/ts-conditional/theory/00-overview.en.mdx)
27. [Тип результата асинхронного запроса](../topics/ts-awaited/theory/00-overview.ru.mdx) · [Async result types](../topics/ts-awaited/theory/00-overview.en.mdx)
28. [Неизвестный ключ словаря](../topics/ts-index-safety/theory/00-overview.ru.mdx) · [Missing dictionary keys](../topics/ts-index-safety/theory/00-overview.en.mdx)

### Браузерные API · 8

29. [Отмена ненужного запроса](../topics/browser-abort/theory/00-overview.ru.mdx) · [Cancelling a stale request](../topics/browser-abort/theory/00-overview.en.mdx)
30. [Ошибки HTTP в fetch](../topics/browser-response-ok/theory/00-overview.ru.mdx) · [HTTP errors in fetch](../topics/browser-response-ok/theory/00-overview.en.mdx)
31. [Повторяющиеся параметры URL](../topics/browser-query-values/theory/00-overview.ru.mdx) · [Repeated URL parameters](../topics/browser-query-values/theory/00-overview.en.mdx)
32. [Отложенная загрузка карточек](../topics/browser-intersection/theory/00-overview.ru.mdx) · [Lazy loading cards](../topics/browser-intersection/theory/00-overview.en.mdx)
33. [Размеры контейнера](../topics/browser-resize/theory/00-overview.ru.mdx) · [Container dimensions](../topics/browser-resize/theory/00-overview.en.mdx)
34. [События между вкладками](../topics/browser-tabs/theory/00-overview.ru.mdx) · [Cross-tab events](../topics/browser-tabs/theory/00-overview.en.mdx)
35. [Независимый снимок данных](../topics/browser-clone/theory/00-overview.ru.mdx) · [Independent data snapshots](../topics/browser-clone/theory/00-overview.en.mdx)
36. [Движение независимо от частоты кадров](../topics/browser-frame-time/theory/00-overview.ru.mdx) · [Frame-rate independent motion](../topics/browser-frame-time/theory/00-overview.en.mdx)

### Серверные приложения на Go · 8

37. [Ограничение времени запроса](../topics/go-deadline/theory/00-overview.ru.mdx) · [Request deadlines](../topics/go-deadline/theory/00-overview.en.mdx)
38. [Ошибки с контекстом](../topics/go-wrapped-errors/theory/00-overview.ru.mdx) · [Wrapped errors](../topics/go-wrapped-errors/theory/00-overview.en.mdx)
39. [Жизненный цикл HTTP-ответа](../topics/go-response-body/theory/00-overview.ru.mdx) · [HTTP response lifecycle](../topics/go-response-body/theory/00-overview.en.mdx)
40. [Транзакция через database/sql](../topics/go-db-tx/theory/00-overview.ru.mdx) · [Transactions with database/sql](../topics/go-db-tx/theory/00-overview.en.mdx)
41. [Числа при декодировании JSON](../topics/go-json-numbers/theory/00-overview.ru.mdx) · [Numbers in JSON decoding](../topics/go-json-numbers/theory/00-overview.en.mdx)
42. [Инициализация сервиса](../topics/go-once/theory/00-overview.ru.mdx) · [Service initialization](../topics/go-once/theory/00-overview.en.mdx)
43. [Эталонные даты Go](../topics/go-time-format/theory/00-overview.ru.mdx) · [Reference layouts in Go](../topics/go-time-format/theory/00-overview.en.mdx)
44. [Чтение с верхней границей](../topics/go-limited-reader/theory/00-overview.ru.mdx) · [Bounded reads](../topics/go-limited-reader/theory/00-overview.en.mdx)

### Python для сервисов · 8

45. [Связанные задачи asyncio](../topics/python-task-group/theory/00-overview.ru.mdx) · [Structured asyncio tasks](../topics/python-task-group/theory/00-overview.en.mdx)
46. [Лимит параллельных операций](../topics/python-semaphore/theory/00-overview.ru.mdx) · [Concurrency limits](../topics/python-semaphore/theory/00-overview.en.mdx)
47. [Контекст отдельного запроса](../topics/python-context-vars/theory/00-overview.ru.mdx) · [Request-local context](../topics/python-context-vars/theory/00-overview.en.mdx)
48. [Вытеснение записей кэша](../topics/python-lru-cache/theory/00-overview.ru.mdx) · [Cache eviction](../topics/python-lru-cache/theory/00-overview.en.mdx)
49. [Повторяющийся местный час](../topics/python-zone-fold/theory/00-overview.ru.mdx) · [Ambiguous local times](../topics/python-zone-fold/theory/00-overview.en.mdx)
50. [Десятичное округление](../topics/python-decimal-rounding/theory/00-overview.ru.mdx) · [Decimal rounding](../topics/python-decimal-rounding/theory/00-overview.en.mdx)
51. [Результаты по мере готовности](../topics/python-completed/theory/00-overview.ru.mdx) · [Completion order](../topics/python-completed/theory/00-overview.en.mdx)
52. [Параметры SQLite](../topics/python-sqlite-binding/theory/00-overview.ru.mdx) · [SQLite parameters](../topics/python-sqlite-binding/theory/00-overview.en.mdx)

### PostgreSQL · 10

53. [Ранги без пропусков](../topics/sql-window-rank/theory/00-overview.ru.mdx) · [Gapless ranking](../topics/sql-window-rank/theory/00-overview.en.mdx)
54. [Рекурсивное выражение WITH](../topics/sql-recursive/theory/00-overview.ru.mdx) · [Recursive CTEs](../topics/sql-recursive/theory/00-overview.en.mdx)
55. [NULL в агрегатах](../topics/sql-null-aggregate/theory/00-overview.ru.mdx) · [NULL in aggregates](../topics/sql-null-aggregate/theory/00-overview.en.mdx)
56. [Атомарный счётчик PostgreSQL](../topics/sql-upsert/theory/00-overview.ru.mdx) · [Atomic PostgreSQL counters](../topics/sql-upsert/theory/00-overview.en.mdx)
57. [Снимок транзакции PostgreSQL](../topics/sql-snapshot/theory/00-overview.ru.mdx) · [PostgreSQL transaction snapshots](../topics/sql-snapshot/theory/00-overview.en.mdx)
58. [Индекс открытых заказов](../topics/sql-partial-index/theory/00-overview.ru.mdx) · [An index for open orders](../topics/sql-partial-index/theory/00-overview.en.mdx)
59. [Неизвестный результат NOT IN](../topics/sql-null-not-in/theory/00-overview.ru.mdx) · [Unknown results in NOT IN](../topics/sql-null-not-in/theory/00-overview.en.mdx)
60. [Устойчивые страницы результатов](../topics/sql-stable-pages/theory/00-overview.ru.mdx) · [Stable result pages](../topics/sql-stable-pages/theory/00-overview.en.mdx)
61. [Текст из JSONB](../topics/sql-json-text/theory/00-overview.ru.mdx) · [Text extraction from JSONB](../topics/sql-json-text/theory/00-overview.en.mdx)
62. [Ограничения обязательного значения](../topics/sql-check-null/theory/00-overview.ru.mdx) · [Required values and checks](../topics/sql-check-null/theory/00-overview.en.mdx)

### Docker и Kubernetes · 10

63. [Многоэтапная сборка](../topics/ops-stages/theory/00-overview.ru.mdx) · [Multi-stage builds](../topics/ops-stages/theory/00-overview.en.mdx)
64. [Кэш слоёв Docker](../topics/ops-layer-cache/theory/00-overview.ru.mdx) · [Docker layer cache](../topics/ops-layer-cache/theory/00-overview.en.mdx)
65. [Секрет только на этапе сборки](../topics/ops-build-secrets/theory/00-overview.ru.mdx) · [Build-time secrets](../topics/ops-build-secrets/theory/00-overview.en.mdx)
66. [Готовность зависимости Compose](../topics/ops-compose-ready/theory/00-overview.ru.mdx) · [Compose dependency readiness](../topics/ops-compose-ready/theory/00-overview.en.mdx)
67. [Пробы готовности Kubernetes](../topics/ops-probes/theory/00-overview.ru.mdx) · [Kubernetes readiness probes](../topics/ops-probes/theory/00-overview.en.mdx)
68. [Резервирование ресурсов Pod](../topics/ops-capacity/theory/00-overview.ru.mdx) · [Pod resource requests](../topics/ops-capacity/theory/00-overview.en.mdx)
69. [Обновления без планового простоя](../topics/ops-rolling/theory/00-overview.ru.mdx) · [Rolling deployments](../topics/ops-rolling/theory/00-overview.en.mdx)
70. [Порт сервиса и приложения](../topics/ops-service-port/theory/00-overview.ru.mdx) · [Service and target ports](../topics/ops-service-port/theory/00-overview.en.mdx)
71. [Наложение заданий CronJob](../topics/ops-cron-overlap/theory/00-overview.ru.mdx) · [CronJob overlap](../topics/ops-cron-overlap/theory/00-overview.en.mdx)
72. [Бюджет добровольных остановок](../topics/ops-disruptions/theory/00-overview.ru.mdx) · [Disruption budgets](../topics/ops-disruptions/theory/00-overview.en.mdx)

### Playwright и измерение производительности · 6

73. [Устойчивые локаторы Playwright](../topics/quality-locators/theory/00-overview.ru.mdx) · [Stable Playwright locators](../topics/quality-locators/theory/00-overview.en.mdx)
74. [Ожидание результата в Playwright](../topics/quality-retry-assertions/theory/00-overview.ru.mdx) · [Retrying assertions](../topics/quality-retry-assertions/theory/00-overview.en.mdx)
75. [Изоляция двух пользователей](../topics/quality-isolation/theory/00-overview.ru.mdx) · [Two-user isolation](../topics/quality-isolation/theory/00-overview.en.mdx)
76. [Управляемый ответ API](../topics/quality-route-mock/theory/00-overview.ru.mdx) · [Controlled API responses](../topics/quality-route-mock/theory/00-overview.en.mdx)
77. [Интервалы User Timing](../topics/quality-measure/theory/00-overview.ru.mdx) · [User Timing spans](../topics/quality-measure/theory/00-overview.en.mdx)
78. [Пакетная обработка измерений](../topics/quality-perf-observer/theory/00-overview.ru.mdx) · [Observing performance entries](../topics/quality-perf-observer/theory/00-overview.en.mdx)

### Доступность интерфейса · 4

79. [Связь подписи и поля](../topics/a11y-labels/theory/00-overview.ru.mdx) · [Linking a label to a field](../topics/a11y-labels/theory/00-overview.en.mdx)
80. [Декоративные изображения](../topics/a11y-decorative/theory/00-overview.ru.mdx) · [Decorative images](../topics/a11y-decorative/theory/00-overview.en.mdx)
81. [Фокус в модальном окне](../topics/a11y-modal-focus/theory/00-overview.ru.mdx) · [Modal focus handling](../topics/a11y-modal-focus/theory/00-overview.en.mdx)
82. [Сообщение без переноса фокуса](../topics/a11y-status/theory/00-overview.ru.mdx) · [Status without moving focus](../topics/a11y-status/theory/00-overview.en.mdx)

### Безопасная разработка · 8

83. [Хранение паролей](../topics/defense-password-storage/theory/00-overview.ru.mdx) · [Password storage](../topics/defense-password-storage/theory/00-overview.en.mdx)
84. [Границы cookie сессии](../topics/defense-session-cookie/theory/00-overview.ru.mdx) · [Session cookie boundaries](../topics/defense-session-cookie/theory/00-overview.en.mdx)
85. [Минимальные журналы событий](../topics/defense-redaction/theory/00-overview.ru.mdx) · [Minimal event logs](../topics/defense-redaction/theory/00-overview.en.mdx)
86. [Права на конкретный объект](../topics/defense-object-access/theory/00-overview.ru.mdx) · [Object authorization](../topics/defense-object-access/theory/00-overview.en.mdx)
87. [Ротация секрета сервиса](../topics/defense-rotation/theory/00-overview.ru.mdx) · [Rotating service secrets](../topics/defense-rotation/theory/00-overview.en.mdx)
88. [Синтаксис и смысл входных данных](../topics/defense-validation/theory/00-overview.ru.mdx) · [Syntax versus semantics](../topics/defense-validation/theory/00-overview.en.mdx)
89. [Защита изменений при cookie-сессии](../topics/defense-request-intent/theory/00-overview.ru.mdx) · [Protecting cookie-authenticated changes](../topics/defense-request-intent/theory/00-overview.en.mdx)
90. [Проверка удостоверения сервера](../topics/defense-tls-identity/theory/00-overview.ru.mdx) · [Verifying server identity](../topics/defense-tls-identity/theory/00-overview.en.mdx)

### Интеграции с моделями · 10

91. [Ответ по JSON Schema](../topics/ai-schema/theory/00-overview.ru.mdx) · [Schema-constrained responses](../topics/ai-schema/theory/00-overview.en.mdx)
92. [Вызов инструмента и его результат](../topics/ai-tool-boundary/theory/00-overview.ru.mdx) · [Tool calls versus execution](../topics/ai-tool-boundary/theory/00-overview.en.mdx)
93. [Сравнение векторов текста](../topics/ai-embeddings/theory/00-overview.ru.mdx) · [Comparing text vectors](../topics/ai-embeddings/theory/00-overview.en.mdx)
94. [Поиск перед ответом](../topics/ai-grounding/theory/00-overview.ru.mdx) · [Retrieval before generation](../topics/ai-grounding/theory/00-overview.en.mdx)
95. [Контрольная выборка для модели](../topics/ai-evaluation/theory/00-overview.ru.mdx) · [Held-out model evaluation](../topics/ai-evaluation/theory/00-overview.en.mdx)
96. [Маршрутизация спорных сообщений](../topics/ai-moderation/theory/00-overview.ru.mdx) · [Routing flagged messages](../topics/ai-moderation/theory/00-overview.en.mdx)
97. [Повторное использование префикса](../topics/ai-prompt-cache/theory/00-overview.ru.mdx) · [Reusing a prompt prefix](../topics/ai-prompt-cache/theory/00-overview.en.mdx)
98. [Сопоставление пакетных результатов](../topics/ai-batch-ids/theory/00-overview.ru.mdx) · [Matching batch results](../topics/ai-batch-ids/theory/00-overview.en.mdx)
99. [Потоковый вывод без ложного завершения](../topics/ai-streaming/theory/00-overview.ru.mdx) · [Streaming and completion](../topics/ai-streaming/theory/00-overview.en.mdx)
100.  [Проверка человеком перед действием](../topics/ai-human-review/theory/00-overview.ru.mdx) · [Human review before action](../topics/ai-human-review/theory/00-overview.en.mdx)

## Проверка каталога / Validation

Из корня проекта после установки зависимостей выполни `pnpm validate`. Для отдельной темы можно запустить `node --import tsx src/cli/validate-topics.ts --slug rust-edition-2024` в `packages/lesson-engine`. Проверка охватывает структуру, MDX, ссылки на задания и совпадение форматов для обоих языков. Она не исполняет показанные в теории фрагменты Rust, Go и других языков.
