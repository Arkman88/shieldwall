# Shieldwall — архитектурный аудит и план модульной перестройки

> Актуализация 10 декабря 2026 г.: этапы 0–7 выполнены. Исходный аудит ниже
> сохранён как история планирования; актуальный Renderer описан в разделе 16
> и в [MIGRATION_PROGRESS](MIGRATION_PROGRESS.md#этап-7--самостоятельный-threejs-renderer).

Дата: 9 декабря 2026 г. Статус: план, реализация миграции не выполнялась.

## 1. Границы аудита и основания решений

Цель — подготовить независимое TypeScript-ядро, переиспользуемые определения и поведение, React-интерфейс и отдельный Three.js-рендерер, сохранив наблюдаемое поведение текущего прототипа. Нужна последовательная экстракция существующих реализаций, а не новая боевая система. Полноценный ECS, worker, новый pathfinding, событийный пересчёт решений и новые игровые механики для этого не требуются.

Исследованы полностью `src/main.ts` (489 строк), `src/createClassDiagnostics.ts` (9 строк), `src/style.css`, `package.json`, `package-lock.json`, `tsconfig.json`, `index.html`, `.vscode/settings.json`, README, `docs/GAME_MECHANICS.md`, `docs/UNITS.md`; изучены сохранённые отчёт, summary и структура battle-1 в `diagnostics/stress-2026-12-09/`. Номера строк ниже относятся к текущему исходнику, до миграции.

На этом этапе создан только этот документ. Исходники и зависимости не менялись; новые модули не создавались; сборка, тесты и браузер не запускались. Описанные проверки являются планом для следующих этапов, а сведения о пяти боях — результатами уже сохранённого аудита.

Источники:

- [main.ts](../../src/main.ts) — источник истины для сохранения поведения.
- [createClassDiagnostics.ts](../../src/createClassDiagnostics.ts) — единственная существующая отдельная TS-функция диагностики.
- [package.json](../../package.json), [tsconfig.json](../../tsconfig.json), [index.html](../../index.html) — стек, компиляция и UI.
- [README](../../README.md) — история прототипа; отдельные исторические описания уже не отражают код.
- [GAME_MECHANICS](../GAME_MECHANICS.md), [UNITS](../UNITS.md) — проектная концепция и более широкий каталог, не текущий runtime-баланс.
- [Отчёт пяти боёв](../../diagnostics/stress-2026-12-09/report.txt), [summary](../../diagnostics/stress-2026-12-09/summary.json), [первый бой](../../diagnostics/stress-2026-12-09/battle-1.json), [Unit 109](../../diagnostics/stress-2026-12-09/unit-109-trace.json).

Суммарный SHA-256 последовательной конкатенации байтов `main.ts` и `createClassDiagnostics.ts` сейчас равен `0754b5f99b2f2c266d83fc51c43a0d941fc160f52058f5f07d33502ad297ead7` и совпадает с `sourceSha256` сохранённого summary. Отдельный SHA-256 `main.ts`: `083a3a6fa47e6bc184ee02d08d41a49f105582910eea19777e5e42408ad1f8d1`. Каталога `.git` в текущем проекте нет; ссылаться на Git-ревизию нельзя.

## 2. Текущая архитектура

### 2.1. Стек и конфигурация

| Элемент | Реализовано сейчас | Следствие для миграции |
|---|---|---|
| Зависимости | `three: ^0.187.0`; dev: `@types/three: ^0.187.0`, `typescript: ^5.8.3`, `vite: ^6.3.5` | Сохранить установленный стек и lockfile до отдельного этапа React; это диапазоны package.json, не заявление о последних версиях |
| React | Отсутствует; нет React DOM, JSX, React-компонентов | Добавлять отдельным этапом после изоляции ядра |
| Scripts | `dev`, `typecheck` (`tsc --noEmit`), `build` (`tsc --noEmit && vite build`) | Готовые проверки типов и сборки; тестового script нет |
| TS | ES2022, ESNext, Bundler, strict, noUncheckedIndexedAccess, DOM, noEmit; include `src` | Для React потребуется JSX; независимость core от DOM проверять дополнительно |
| Vite | Отдельного vite.config нет | Не вводить конфиг до реальной потребности React-интеграции |
| Разметка | Статический `index.html`, entry `/src/main.ts` | React должен получить владение UI без конкурирующих DOM-обновлений |
| Стили | `src/style.css`, подключение из main | Сначала сохранить внешний вид и CSS-классы |
| Настройки редактора | `.vscode/settings.json`: порт Live Server 5501 | Не настройка симуляции и не порт Vite |
| Версии | package/export 0.6.0; HTML 0.5.6; заголовок README 0.5.5 | Версию диагностического формата учитывать отдельно от косметической версии UI |
| Данные игры | `defs` и константы/числа внутри функций main | Переносить точные текущие значения; не подменять каталогом UNITS |
| Артефакты | Есть `dist/` и диагностические JSON | dist — результат сборки, не источник для рефакторинга |

### 2.2. Связи и запуск

`index.html → main.ts → three / createClassDiagnostics / style.css`.

Импорт `main.ts` сразу создаёт сцену, WebGLRenderer и DOM-обработчики, выполняет `reset(20)` и запускает requestAnimationFrame. Импортировать симуляцию в headless-среде сейчас нельзя без заглушек графики и DOM. Большинство функций замкнуты на переменные модуля, а не имеют явных зависимостей.

Данные `Unit` одновременно содержат боевое состояние, навигацию, диагностический трекер и GPU-представление. `makeUnit` одновременно создаёт бойца и геометрию; `reset` пересоздаёт армии, UI и сцену; `move` управляет группами, решениями при инвалидации, движением, атакой, лечением, уроном, толчками, смертью и логом. `simulationStep` пишет статус в DOM, а смерть непосредственно скрывает mesh.

### 2.3. Карта состояния и владельцев

| Текущее состояние | Назначение | Будущий владелец |
|---|---|---|
| `defs`, `Kind`, `Side` | Пять классов, параметры и стороны | Unit definitions / unit types |
| `units`, `unitById`, `nextId` | Упорядоченные экземпляры и поиск | SimulationContext / Units |
| `battleGroups`, `nextGroupId` | Упорядоченные технические группы | SimulationContext / Groups |
| `tacticalSpatialIndex` | Пространственные buckets со ссылками на Unit | World runtime внутри SimulationContext |
| `occupancyCosts` | Штраф занятых гексов | Navigation runtime внутри SimulationContext |
| `elapsed`, `finished`, `winner` | Время и результат боя | SimulationContext |
| `paused`, `simulationSpeed`, `accumulator`, `last` | Планирование шагов по wall clock | Integration / simulation runner |
| `logThrottle` | Ограничение сообщений лечения | Представление журнала; при переносе сохранить момент отсчёта по игровому времени |
| `selectedId`, `dragging`, `lastX`, `lastY`, `mouse`, `raycaster` | Выбор и камера | Integration / Rendering |
| `scene`, `camera`, `renderer`, свет, земля, стены, debugGroup/materials | Ресурсы визуализации | Rendering |
| `diagnosticClasses`, `diagnosticCounters`, `diagnosticSamples` | Интервальные события и история | Diagnostics session |
| `diagnosticSampleAt`, `previousDiagnosticPositions`, `diagnosticStartAt` | Частота срезов, предыдущие позиции, wall-clock metadata | Diagnostics session |
| `uiClock`, DOM-узлы | Частота публикации HUD и UI | Integration / React |

`units` содержит и погибших; они исключаются проверками alive, но сохраняют id и финальное состояние. `unitById` хранит ссылки на те же объекты, что и массив. Числовые id не следует заменять UUID или переупорядочивать.

## 3. Карточки ответственности существующих функций

В таблице перечислены все именованные функции main и отдельная диагностическая функция. «Зависимости» включают скрытые чтения и существенные записи; точный состав передаваемого контекста уточняется при извлечении тела без изменения алгоритма.

| Функция, строки main | Текущая ответственность и зависимости | Целевая область |
|---|---|---|
| `spatialKey`, 30 | Координаты → ключ bucket по размеру ячейки | World/spatial |
| `buildSpatialIndex`, 31–35 | Живые из source → Map; сохраняет порядок обхода и ссылки | World/spatial |
| `querySpatial`, 36–40 | Обход прямоугольника ячеек, дедупликация id; не точная проверка круга | World/spatial |
| `findUnit`, 61 | Поиск в глобальном unitById | Units; предпочтительно прямой доступ к карте, без бессодержательного сервиса |
| `log`, 65 | DOM-журнал, prepend, максимум 16 сообщений | React UI / integration |
| `resetDiagnostics`, 66 | Обнуляет историю, счётчики, позиции и время экспорта | Diagnostics |
| `captureDiagnosticSample`, 67–87 | Живые units, расстояния, движение, группы, счётчики; округление; ограничение 1200 | Diagnostics |
| `downloadDiagnostics`, 88–91 | Собирает JSON 0.6.0; читает army-size из DOM; Blob, URL, скачивание, log | Diagnostics serializer + browser export adapter |
| `key`, 93 | Ключ axial-гекса | World/hex |
| `axialToWorld`, 94 | Гекс → x/z | World/hex |
| `worldToAxial`, 95–101 | x/z → округление cube-координат → Hex | World/hex |
| `hexDistance`, 103 | Гекс-метрика | World/hex |
| `inBounds`, 104 | Центр гекса внутри ARENA с отступом 1 | World/navigation bounds |
| `makeUnit`, 105–114 | Выделяет id, таймеры, состояние, диагностический трекер; создаёт mesh/bar и scene.add | Разделить Units creation и Rendering creation |
| `makeArmy`, 115–131 | Повторяющийся состав, пять колонок-групп, порядок id, offsets | Army setup / Groups / Formation |
| `reset`, 132–136 | Удаляет meshes, сбрасывает бой, создаёт blue затем red, карты и диагностику; обновляет UI | Integration reset orchestration + core reset |
| `dist`, 137 | Евклидово расстояние x/z | Общий предметный примитив координат |
| `cellCenter`, 138 | Делегирует axialToWorld | Сначала перенести; позднее удалить дубль отдельной механической правкой |
| `rebuildOccupancyCosts`, 140–143 | Живые units → штрафы гексов; blue 3, red 2 | Movement/navigation |
| `occupiedPenalty`, 144–146 | Читает карту; аргумент unit сейчас не используется | Movement/navigation |
| `findPath`, 147–165 | Ограниченный A*, hex/arena/occupancy, лимит 900, порядок dirs и stable sort | Movement/navigation |
| `collectVisible`, 166–176 | Обновляет visibleHexes; spatial-кандидаты → союзники/враги по принадлежности видимым гексам | Perception |
| `approachPoint`, 177–183 | Точка подхода, распределение атакующих по id, spatial-кандидаты | Movement/approach |
| `planMovementRoute`, 184–199 | task key, directApproachKey, A*, routeIndex; считает requests/failures | Movement/navigation |
| `decide`, 201–235 | Приоритет раненого для healer, удержание врага, поиск, last-known, планирование маршрута | Behavior + Target selection |
| `updateGroupBounds`, 237–242 | Центры/AABB живых участников, минимальный размер 1 | Groups |
| `groupBoundsNear`, 243–245 | Пересечение расширенных AABB по x/z | Groups |
| `updateBattleGroups`, 246–281 | Перестраивает spatial; контакт, память, engaged, сдвиг anchor | Groups/group movement |
| `groupSlot`, 282 | anchor + formationOffset; fallback текущая позиция | Formation |
| `move`, 283–355 | Главный упорядоченный per-unit executor, бой/движение/лечение/толчки, затем separation/диагностика/bounds | Core orchestration; извлекать ветви постепенно |
| `followFormationSlot`, 356–366 | Прямой steering, скорость/ускорение/clamp, остановка; diagnostic writes | Movement |
| `followRoute`, 367–401 | Look-ahead и steering; завершение пути → direct task в том же шаге | Movement |
| `separate`, 402–413 | Четыре прохода broad phase, парная коррекция пересечений, arena clamp | Movement/separation |
| `tacticalTick`, 414–421 | Spatial + occupancy; решения по nextThinkAt в порядке units | Core scheduling |
| `simulationStep`, 422–428 | elapsed → tactical → move → победа → sample → log throttle | Core + observer hook; DOM вынести |
| `clearDebug`, 429–436 | Удаляет debug objects, dispose геометрий | Rendering/debug |
| `drawDebug`, 437–450 | Маршрут, AABB, slot, visible hexes выбранного живого бойца | Rendering/debug |
| `updateInspect`, 451–455 | HTML выбранного бойца/группы | React inspector |
| `updateUI`, 456–464 | Живые/общие counts, суммарные HP, время/скорость, inspector | UI snapshot + React HUD |
| `resize`, 465 | Aspect/projection и renderer size | Rendering lifecycle |
| `frame`, 482–488 | Wall delta, аккумулятор шагов, перенос positions/bars, render, HUD 5 Гц, следующий RAF | Разделить runner и render loop |
| `createClassDiagnostics`, отдельный файл 3–9 | Новый независимый объект нулевых счётчиков пяти классов | Diagnostics; уже пригоден для переноса |

Остальные исполняемые блоки:

- Строки 41–50: mount, камера, renderer, свет, земля, сетка и стены — сборка сцены.
- 63–64: debug-контейнер и общие материалы — графические ресурсы.
- 102: фиксированный порядок шести hex-направлений — часть маршрутизации.
- 466–472: resize, raycast выбора, pointer camera drag и wheel zoom. Два pointerdown-обработчика сейчас зарегистрированы по порядку: сначала selection, затем drag.
- 473–478: pause/reset/export/speed/army-size/debug обработчики.
- 479–489: начальный reset(20), wall-clock и запуск frame.

## 4. Поведенческие инварианты и обнаруженные зависимости

### 4.1. Реальный порядок одного шага

1. `elapsed += dt`, затем `tacticalTick()`.
2. Tactical строит spatial и occupancy по текущим позициям. В порядке массива units для живых с `elapsed + 1e-6 >= nextThinkAt` выполняет decide и `nextThinkAt += 1`. Tactical вызывается каждый STEP, а не раз в секунду для всей армии.
3. `move(dt)` сначала вызывает `updateBattleGroups(dt)`: повторный spatial build, затем последовательный обход групп и обновление bounds/anchor/contact/memory.
4. Для каждого живого unit в исходном порядке: начало диагностического измерения; cooldown/attackFlash уменьшаются; невалидная цель сбрасывается и немедленно вызывается decide.
5. Внутри этого же обхода выполняется одна ветвь: атака в дальности; подход к живому врагу; короткое следование last-known врагу; лечение/подход healer без врага; возврат в slot.
6. Атака сразу меняет HP цели, толчок и смерть. После ветви к текущему unit применяется его knock velocity и damping.
7. После всех units — `separate()` (четыре прохода), диагностическая оценка итогового перемещения, повторные bounds всех непустых групп.
8. Проверка наличия живых сторон и установка finished/winner, затем секундный диагностический срез, затем logThrottle decrement.

Нельзя заменить пункт 5 глобальными фазами «сначала движение всех → все атаки → все смерти»: поздние units видят последствия ранних атак уже в текущем шаге. Это изменит результат, даже если формулы прежние. Интерфейсы Combat нужны для синхронных вызовов в исходных точках, не для нового scheduler.

Spatial index хранит ссылки на mutable units: состав buckets фиксирован на момент build, сами координаты изменяются по ходу шага. Нельзя незаметно заменить это immutable-снимком, отсортированным запросом или перестроением перед каждой атакой. Occupancy строится до решений tactical и не пересчитывается посреди обхода. Group bounds обновляются последовательно: часть bounds противоположных групп при первом проходе ещё от предыдущего шага. Предварительное обновление bounds всех групп изменит существующий алгоритм.

### 4.2. Текущий баланс, единицы и числовые параметры

В прототипе координаты — world units, время — игровые секунды, speed — world units/с, `rate` — секунды между действиями, не действий/с. Определения из main:19–25 переносить буквально.

| Kind | HP | dmg | speed | range | rate, с | radius | vision | heal | push | color (только visual) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| infantry | 150 | 15 | 2.25 | 1.35 | .9 | .43 | 10 | — | — | 0xb9c4ce |
| spearman | 112 | 13 | 2.35 | 1.95 | 1 | .42 | 11 | — | 1.15 | 0x79b9e5 |
| cavalry | 180 | 22 | 3.45 | 1.65 | 1.15 | .58 | 14 | — | 1.45 | 0xd4ad5b |
| archer | 88 | 11 | 1.95 | 8.2 | 1.35 | .38 | 15 | — | — | 0x83b77b |
| healer | 78 | 2 | 2.2 | 1.25 | 1.45 | .38 | 10 | 18 | — | 0x58b8a6 |

Ключевые параметры вне defs, которые тоже являются поведением:

| Механизм | Значения/формула, которые сохранить |
|---|---|
| Время/пространство | STEP 1/20; HEX_SIZE 1.05; ARENA ±29/±17; tactical spatial cell 4; separation cell 1.5 |
| Создание | Пять групп на сторону; rows=ceil(count/5); сначала col, внутри row; исходный 20-элементный kinds-массив; x origin ±23, шаг колонок .82, z spacing 1.28 |
| Таймеры создания | `id: nextId++`, затем cooldown `.2 + (nextId % 5)*.09`, nextThinkAt `(nextId % 20)/20`: используют уже увеличенный nextId |
| Видимость | Hex-radius ceil(vision/(HEX_SIZE*1.5)); hex-distance фильтр `vision+HEX_SIZE`; spatial query vision+4; нет line-of-sight |
| Первичный захват врага | archer range+1.5; прочие 5.2, при group combat memory — vision; ближайший из видимых в этом пороге |
| Удержание | Живой назначенный враг сохраняется вне видимости; более близкий враг сам по себе его не заменяет |
| Last-known | Только вражеская сторона, активная память группы, age ≤2.5, distance >.9 |
| Подход | Кандидаты у цели в query 3.5; sort id; lateral offsets [-1,0,1]; reach max(range*.82, sum radii+.12) |
| Archer destination | max(4.8, range*.72) от цели; это точка маршрута, не новое правило отступления |
| Group | AABB padding 8.5; индивидуальный контакт строго <4.6; ready ≤max(7.5,vision*.8); query max(8,vision*.8); combat memory 3.5 с; anchor speed 1.75 |
| Formation leash | archer 13; остальные 9.5; при выходе — возврат в slot |
| Атака | distance ≤ range + target.radius*.45; hp -= dmg; cooldown=rate; attackFlash=.16; торможение exp(-10*dt) |
| Healer | В decide ранение hp<max-1 среди видимых allies; в move другой поиск: spatial query 40, ближайший раненый союзник кроме себя; лечит строго distance<2 и cooldown≤0, min(heal??18, недостающие HP) |
| Push | Один раз на пару attacker→target через knocked Set; impulse min(2.6,push*1.9), additive; route=[]; targetId сохраняется |
| Knock integration | x/z += knockV*dt; damping exp(-7.5*dt), компоненты <.02 обнуляются |
| Прямой steering | distance<.12 → торможение exp(-9*dt); desired speed min(speed,d*2.2); acceleration 7*dt |
| Route steering | Waypoint advance при <.72; lookAhead +4; endpoint <.18; acceleration 8*dt; speed cap |
| Separation | 4 прохода; пара только b.id>a.id; при d<.001 dx=.01,d=.01; overlap min((sumRadius-d)*.35,.07); затем arena clamp с radius |
| Диагностика | displacement<.12*dt при movementRequested; blocked после .5 с; samples по игровым секундам, 1200 записей; moving speed>.15 |
| Presentation | UI/debug примерно раз в .2 wall seconds; журнал 16 строк; heal logThrottle .3 игровых секунды |

Это перечень критических параметров, а не разрешение заменить оставшиеся литералы новыми defaults. На каждом переносе сверять всё тело функции. Радиус визуальной модели может отличаться внешне, collision radius остаётся характеристикой симуляции.

### 4.3. Особенности, которые нельзя менять как побочный эффект

- `querySpatial` возвращает кандидатов прямоугольника buckets без точного кругового фильтра. В частности, healer query 40 нельзя автоматически превратить в точную дальность лечения/обнаружения 40.
- Равные дистанции разрешаются текущим порядком buckets, массивов и stable sort. Добавление id tie-breaker изменит выбор.
- Лекарь в decide при видимом раненом очищает targetId, пишет союзника в lastKnownTarget и планирует маршрут по его id. В move healing-ветка идёт после ветки преследования врага; это два разных поиска поддержки. Унифицировать их во время экстракции нельзя.
- Push сбрасывает только route, не живую цель, routeIndex или knocked Set атакующего. Новая цель не должна сбрасывать память уже толкнутых врагов.
- Достигнутый hex endpoint запоминается directApproachKey. Прямой подход выполняется в том же шаге, а периодическое decide не должно заново строить завершённый участок при прежнем task key.
- `engaged` требует близкого контакта всех живых участников; ranged-атака не равнозначна остановке группы. contactRatio и combatUntil — разные величины.
- Когда врагов нет, winner сейчас выбирается `blue ? blue : red`; отдельного состояния ничьей нет. Не добавлять его в рамках миграции.
- Внутри `frame` while не перепроверяет finished: если бой закончился на первом из накопленных шагов, оставшиеся шаги кадра могут ещё выполняться. Сначала сохранить legacy runner; изменение правила остановки — отдельная правка после сравнения.
- `reset` сохраняет simulationSpeed и не обнуляет logThrottle явно. occupancyCosts очищается первым tacticalTick, а не reset. В отчёте после повторного reset остаются 13 записей occupancy; это не влияло на боевой исход. Назначить кэшу владельца можно без немедленного изменения жизненного цикла.
- Секундный JSON округлён и не является полным restart/replay snapshot: нет полного route, knocked, точных float, nextThinkAt и других полей. Диагностический экспорт нельзя использовать как сериализованное ядро без отдельного контракта.
- `attackFlash` влияет на diagnostic decisionReason. При выделении visuals нельзя просто убрать его из step: сначала оставить числовой таймер без Three.js, позднее отдельно решить, как сохранить диагностическую семантику.

GAME_MECHANICS описывает развитие, способности, фракции и группировку классов шире прототипа. UNITS использует другие параметры и частоты действий/с, тогда как rate прототипа — интервал. В частности, дальность и сила лечения там отличаются. Эти документы не импортируются runtime. Включать их значения, новые пики/кавалерийские механики, таланты, броню, снаряды или смену целей при push в миграцию нельзя.

## 5. Архитектурные области и правила зависимостей

| Область | Ответственность | Публичный контракт / граница |
|---|---|---|
| Core / Simulation | Владеет контекстом экземпляра, временем, порядком шага, завершением | createSimulation(config), resetSimulation, stepSimulation(context, dt); dt в runner фиксирован STEP |
| Entities / Units | UnitState, создание и стабильные id; lookup в контексте | createUnitState; тип UnitState; доступ к units/unitById без копии объектов |
| Entities / Groups | GroupState, состав, bounds/contact/memory | create group state, updateGroupBounds, updateBattleGroups |
| Unit Definitions / Balance | Неизменяемые текущие defs без цвета | UnitDefinition и readonly каталог по существующему Kind |
| Behavior / AI | Порядок правил, удержание/выбор цели, планирование задачи | decide; BehaviorDefinition; тип результата правила |
| Perception | Видимые гексы и пространственные кандидаты | collectVisible → enemies/allies, обновление visibleHexes |
| Movement | A*, task lifecycle, direct steering, knock integration, separation | findPath, planMovementRoute, followRoute, followFormationSlot, separate |
| Combat | Синхронная атака, урон, healing, push, смерть | tryAttack/applyDamage/tryHeal/applyKnockback/markDead в исходных точках |
| Formation | Начальные offsets, slot относительно anchor | groupSlot; параметры расстановки; не полноценный редактор строя |
| World | Hex-математика, arena, spatial primitive | Hex, axial/world conversion, key, distance, build/querySpatial, bounds |
| Rendering | Scene, камера, модели, bars, debug, picking, GPU lifecycle | create/render/sync/dispose, UnitRenderer, AnimationController |
| Diagnostics | Измерения, интервальные counters, samples, JSON schema | observer hooks, sample/reset/serialize; read-only доступ к бою |
| Configuration | Точный battle setup, arena/step, параметры механизмов | Существующие константы по владельцам, один источник каждого значения |
| Integration | Runner, команды UI, projections, lifecycle связывания | BattleSession с pause/speed/reset/select/export/subscribe |
| React UI | App, toolbar, HUD, inspector, настройки и будущие экраны | Стабильные UI snapshots и команды session |

Основное направление: `app → integration → simulation` и `app → rendering`; `integration → diagnostics`; `rendering → read-only simulation view`; `simulation → definitions/entities/world/behavior/movement/combat/groups`. Ядро не импортирует integration, diagnostics collector, rendering, React, Three.js, CSS, DOM, performance.now или Date.now. Разрешён переданный необязательный observer-контракт без браузерных типов; сам collector находится снаружи.

Внутри ядра зависимости строить направленно: world и entity types внизу; perception/navigation используют их; behavior использует perception и navigation; group movement использует spatial и entity state; orchestrator связывает системы. Combat не вызывает orchestrator; необходимость decide при смерти цели обрабатывает исходный per-unit executor. Импорты type-only не должны маскировать циклическое владение состоянием.

Не создавать service-класс для каждого helper. Модуль оправдан владением состоянием, инвариантом или контрактом. Named imports, прямые пути без barrel-файлов; чистый helper — отдельный одноимённый файл; код миграции должен следовать `clean-code-performance`. Массовую стилистическую переработку не совмещать с переносом алгоритмов.

## 6. Целевая структура каталогов

Это проект структуры, а не набор каталогов для немедленного создания. Файлы появляются только при переносе соответствующей ответственности. Имена новых систем ниже предварительные; существующие функции сохраняют имена там, где это упрощает проверку.

```text
src/
  main.tsx                         # Только подключение приложения
  app/
    App.tsx
    createBattleSession.ts         # Composition root и lifecycle
    style.css
  integration/
    createSimulationRunner.ts      # Accumulator, speed, pause, wall clock
    createBattleStore.ts           # Commands + стабильные UI snapshots
    createRenderView.ts            # Контракт чтения для renderer
    downloadDiagnostics.ts         # Browser-only Blob/URL
  simulation/
    core/
      simulationContext.ts
      createSimulation.ts
      resetSimulation.ts
      simulationStep.ts
      tacticalTick.ts
      updateUnitStep.ts            # Исходный упорядоченный executor move
    entities/
      units/
        unitState.ts
        createUnitState.ts
      groups/
        groupState.ts
        groupDefinition.ts
        updateGroupBounds.ts
        groupBoundsNear.ts
        updateBattleGroups.ts
    definitions/
      unitDefinition.ts
      unitDefinitions.ts
    setup/
      makeArmy.ts
      battleConfiguration.ts
    behavior/
      behaviorDefinition.ts
      behaviorDefinitions.ts
      decide.ts
      rules/                       # Только действительно извлечённые правила
    perception/
      collectVisible.ts
    movement/
      approachPoint.ts
      followFormationSlot.ts
      followRoute.ts
      separate.ts
      navigation/
        findPath.ts
        planMovementRoute.ts
        rebuildOccupancyCosts.ts
        occupiedPenalty.ts
    combat/
      tryAttack.ts
      applyDamage.ts
      tryHeal.ts
      applyKnockback.ts
      markDead.ts
    formation/
      groupSlot.ts
    world/
      worldConfiguration.ts
      position.ts
      hex/                         # Hex и отдельные helpers по имени
      spatial/                     # SpatialIndex, build/query/key
    observation/
      simulationObserver.ts        # Только TS-контракт, без collector
  rendering/
    createBattleRenderer.ts
    createBattleScene.ts
    unitVisualDefinition.ts
    unitVisualDefinitions.ts
    unitRenderer.ts
    animationController.ts
    controls/
    debug/
  diagnostics/
    diagnosticTypes.ts
    createClassDiagnostics.ts
    resetDiagnostics.ts
    captureDiagnosticSample.ts
    serializeDiagnostics.ts
  ui/
    BattleToolbar.tsx
    BattleHud.tsx
    UnitInspector.tsx
    BattleLog.tsx
```

Конфиги movement/behavior/groups следует держать рядом с владельцами, если после извлечения им действительно нужен отдельный файл. Не создавать общий constants.ts или utils.ts. Папки talents/results/group panels добавлять при реализации функций интерфейса, не как пустые заготовки аудита. Worker и asset pipeline в эту минимальную структуру не входят.

## 7. Модели данных: переиспользование существующих типов

### 7.1. UnitDefinition

Эволюция существующего `Def`, не новая параллельная схема. Оставить hp/dmg/speed/range/rate/radius/vision/heal?/push?; color перенести в UnitVisualDefinition. Идентификатор — существующий Kind, используемый как ключ каталога и unit.kind. Дополнительный definitionId пока дублирует kind и не нужен.

Определения readonly на уровне типов и доступны всем экземплярам; HP, cooldown, цели и маршруты в них не размещаются. Не добавлять effectiveStats до появления реальной механики модификаторов. Будущие таланты смогут менять индивидуальные характеристики через отдельно проверенную модель, но сейчас это изменило бы область задачи.

### 7.2. UnitState

Это текущий `Unit` без `mesh` и `bar`, а не второй объект с синхронизацией игрового состояния. Сохраняет:

- id/side/kind/groupId/formationOffset;
- x/z, vx/vz, knockVx/knockVz;
- hp/max, cooldown, alive, временно attackFlash для совместимости наблюдений;
- targetId, lastKnownTarget вместе со side, lastKnownAt;
- route/routeIndex/routeTaskKey/directApproachKey;
- nextThinkAt, visibleHexes, knocked.

Side, Kind, Hex переиспользовать; не вводить параллельные Team/UnitClass/NavigationCell. Отдельный Position x/z оправдан единым контрактом координат. Не менять плоское расположение полей на глубокое дерево одновременно с экстракцией.

`UnitDiagnosticState` не является боевой моделью. Сначала его можно оставить временным TS-only полем для эквивалентности. Затем перенести в observer-owned Map<id, UnitDiagnosticState>, сохранив порядок writes и значения attackStops/blocked. Core не читает diagnostic поля для выбора целей или формул движения; чтение holdingAttackRange нужно для подсчёта переходов диагностикой. Эту историю обязан хранить observer. Diagnostics-off и diagnostics-on должны давать идентичное боевое состояние.

### 7.3. GroupDefinition

Сейчас отдельного определения нет: `BattleGroup` — состояние, параметры технических колонок разбросаны между makeArmy и updateBattleGroups. Нужен один тип определения текущей технической группы, а не иерархия классов.

Definition описывает существующие advanceSpeed 1.75, contactDistance 4.6, broad-phase padding 8.5, combatMemorySeconds 3.5 и используемые формулы ready radius. Параметры пяти колонок/начальных offsets относятся к battle setup/formation, а не копируются в каждый GroupState. Пока политика одна, definition передаётся общим контекстом; `definitionId` в группе не нужен. Несколько типов групп — будущая потребность, не текущая реализация.

### 7.4. GroupState

Переименование `BattleGroup` с сохранением полей: id, side, anchor, pos, size, memberIds, engaged, contactRatio, combatUntil. pos/size уже обычные числовые объекты без Three.js. y=.5 и size.y=1 пока сохранить для inspector и debug AABB; упрощать до 2D отдельно после подтверждения совместимости. Не дублировать членов объектами units: memberIds ссылаются на единственный unitById.

### 7.5. BehaviorDefinition

Новый контракт нужен для композиции уже существующих ветвей, потому что сегодня поведение задано проверками kind. Это readonly описание упорядоченных decision rules и используемых политик подхода/захвата/leash/support. Каталог — обычный const-объект, не factory и не классы Infantry/Archer/Healer.

Правило получает unit и минимальный контекст и возвращает `handled` либо `notApplicable`. `handled` прекращает дальнейший выбор в этой фазе; выполнения сразу всех подходящих правил быть не должно. На первом этапе сохраняется существующая mutation-семантика decide и маршрутов; отдельный универсальный язык intents или behavior tree не нужен.

### 7.6. SimulationContext

Новый владелец существующих глобальных данных, не новый игровой объект. Содержит units, unitById, groups, nextId/nextGroupId, elapsed/finished/winner, tacticalSpatialIndex, occupancyCosts, точные ссылки на definitions/config и optional observer.

Один контекст — один независимый бой; нет module-level mutable карты/таймера, общих двум боям. Контекст не содержит scene, meshes, DOM, selectedId, pause/speed/wall accumulator, diagnosticSamples или timestamps экспорта. Параметры начального сценария хранить здесь как фактическую конфигурацию боя: экспорт не должен читать текущий select вместо уже созданной армии.

Observer — синхронный write-only канал наблюдений относительно ядра. Он не возвращает команды, не меняет состояние и не влияет на dt; collector не получает права мутировать entities. Исключение observer не должно оставлять бой частично исполненным: обработка ошибки и отключение сломанного наблюдателя принадлежат integration, с отдельным диагностическим сообщением. Асинхронные обработчики боевых правил не вводить.

## 8. Композиция поведения

### 8.1. Порядок decision rules

Извлечь decide в следующую неизменную последовательность:

1. Проверка alive и запись факта решения в observer.
2. collectVisible один раз; определение ownGroup/combatUntil.
3. Для healer: ближайший видимый раненый союзник по прежнему порогу, сброс вражеского targetId, запись last-known союзника и route; handled.
4. Общий механизм: удержание живой назначенной вражеской цели; иначе ближайший допустимый видимый враг по текущему acquireDistance.
5. Для выбранного врага: обновление памяти и route; правило точки назначения archer либо общий approachPoint; handled.
6. При отсутствии врага: ограниченное last-known enemy investigation в боевой памяти; handled.
7. Иначе searching_target, очистка маршрута и task keys.

Поддержка в fixed-step executor сохраняет собственный приоритет из раздела 4.1. Decision composition и step execution — разные фазы; перенос лечения на секундный tactical tick недопустим.

| Класс | Переиспользуемые правила | Специфика без копирования общей логики |
|---|---|---|
| Infantry | Perception, retain/acquire, approach, slot, direct fallback, damage, death | Текущие defs и обычный leash |
| Spearman | Тот же общий путь | push=1.15 через общий knockback; особой логики пики в коде нет |
| Cavalry | Тот же общий путь | radius/speed/damage/push=1.45 из defs; horse только visual |
| Archer | Те же retain/acquire/attack/damage/death/route | acquire range+1.5, route destination max(4.8, range*.72), leash 13 |
| Healer | Общие movement, fallback, enemy combat, cooldown и смерть | Priority visible wounded rule; отдельный fixed-step support query 40 и heal distance<2 |

Композиция должна позволить другому определению подключить существующее правило поддержки или ranged destination без копии decide. Не требуется запуск всех возможных правил для каждого unit: выбирается конкретный readonly набор. Spearman не разделять на копейщика и пикинёра при миграции: текущий Kind только один, нового класса в runtime нет.

## 9. Интерфейсы систем и порядок эффектов

Ниже — контракты будущего извлечения. Это не готовый новый API, подлежащий внедрению сразу. Типы контекста должны ссылаться на единый SimulationContext или его узкий Pick; не копировать карты и сущности. Реализация новых object arguments — с destructuring по требованиям clean-code-performance; существующие скалярные аргументы не оборачивать без причины.

| Интерфейс | Вход → выход | Эффекты и ограничения |
|---|---|---|
| Detection / `collectVisible` | unit, spatial, world/definitions → enemies/allies | Обновляет visibleHexes, сохраняет порядок кандидатов |
| Target selection | unit, candidates, group memory, elapsed → enemy/null | Чистый выбор возможен; сохранение targetId/lastKnown остаётся decision executor |
| Decision / `decide` | unit, context → void/handled result внутренних правил | Синхронно меняет текущие поля и route в прежнем порядке |
| Routing / `findPath` | start, goal, unit, occupancy/arena → Hex[] | Прежний A*, limit, dirs, tie order; никакой GPU/DOM |
| Task planning / `planMovementRoute` | unit, destination, targetId, navigation → void | Владеет task key, endpoint completion и счётчиками через observer |
| Direct motion / `followFormationSlot` | unit, slot, speed, dt → void | Меняет velocity/position; числовой clamp эквивалентный Three clamp |
| Route motion / `followRoute` | unit, speed, dt, hex config → boolean | true — путь обработан; false — немедленный direct fallback у вызывающего |
| Group motion / `updateBattleGroups` | context, dt → void | Прежний sequential bounds/contact/anchor update и spatial rebuild |
| Formation / `groupSlot` | unit, groups → x/z | Сохраняет fallback текущей позиции при отсутствии группы |
| Attack / `tryAttack` | attacker, target, definition, elapsed/dt → факт атаки | Вызывается внутри текущего per-unit turn; дальность/готовность проверяются как сейчас |
| Damage / `applyDamage` | source, target, amount → void | HP меняется сразу; нет очереди урона до конца шага |
| Healing / `tryHeal` | healer, найденный ally, def → факт лечения | Shared cooldown с атакой; cap max HP; threshold hp<max-1 и distance<2 сохраняются |
| Knockback / `applyKnockback` | attacker, target, push → void | Уникальность пары, additive velocity, route clear; до markDead |
| Death / `markDead` | target → void | hp=0, alive=false, targetId=null сразу; notification наружу, без mesh/log |
| Knock integration | unit, dt → void | После основной ветви конкретного unit, не после всех units |
| Separation / `separate` | units, world/definitions → void | Четыре прохода после unit loop; spatial и clamp прежние |
| Observation | решение/атака/лечение/движение; after-step state → void | Не определяет правила, не управляет entity state |
| Rendering | read-only view + render delta → draw | Только чтение simulation; собственные GPU и visual maps |

Атака должна сохранить порядок: counters → cooldown/flash → damage → push (включая смертельное попадание) → death. API damage не должен автоматически раньше вызывать смерть, иначе потеряется исходный push-порядок. Удобно оставить lifecycle в tryAttack, а applyDamage сделать только арифметикой.

Выборы цели и лечения сейчас не оформлены отдельными именованными функциями. Их интерфейсы — предлагаемое извлечение участков decide/move, а не найденные существующие сервисы. На первом шаге достаточно сохранить тела decide/move, передав контекст; дальнейшее дробление выполнять небольшими проверяемыми изменениями.

## 10. Независимость диагностики и визуального слоя

Диагностический collector получает события в исходных точках и after-step чтение. Интервальные counters и per-class counters остаются раздельными; reset и capture не сбрасывают боевые поля. Визуальный checkbox выключает только debug drawing: сейчас запись JSON идёт всегда, этот UX сохранить.

Сохранить schema 0.6.0: поля unit/group/classes, округление, blocked/stuck alias, интервальный смысл events и limit 1200. `movementBlockedDuration` определяется после separation; moving и attacking не эквивалентны blocked. Не заменять unknown предположением collision. `path_unavailable`, `collision`, `separation` есть в union причин, но наличие значения в типе не доказывает запись такой причины текущим кодом.

Отдельный serializer создаёт report из simulation state, collector и metadata; browser adapter только скачивает Blob. Date.now/ISO, speed, paused и фактическая setup-конфигурация приходят снаружи. Для публикации в UI — immutable summary с выбранной частотой; для точных regression traces — полноточные данные до округления. Последний неполный интервал счётчиков проверять отдельно, не менять незаметно штатный JSON.

UnitRenderer хранит `Map<unitId, visual instance>`: mesh/bar принадлежат ему. Core сообщает alive; renderer скрывает модель по состоянию или уведомлению. Picking возвращает unitId, а не Unit с mesh. Debug renderer читает route/visibleHexes/group bounds, не вызывает decide/findPath.

Сейчас reset удаляет meshes из scene без dispose их geometries/materials. clearDebug освобождает geometry, но вновь создаваемый материал slot marker не освобождает. Нельзя утверждать наличие измеренной утечки GPU: WebGL-аудита нет. При выделении renderer явно задать ownership, повторное использование и dispose; это отдельный graphics lifecycle шаг с собственной проверкой, не изменение боя.

## 11. Переход на React + TypeScript + Three.js

### 11.1. Что сохранить, перенести и добавить

Сохранить TypeScript/Vite/Three.js, математические реализации, fixed step, текущую геометрию, камеру/свет/поле и CSS. UI переписать на React после получения стабильного session API. Не требуется React Three Fiber: прямой imperative Three.js renderer уже удовлетворяет целевой технологии и позволяет отделить миграцию UI от графики.

Добавить на этапе React `react`, `react-dom`, dev typings `@types/react`, `@types/react-dom`; React plugin для Vite (`@vitejs/plugin-react`) нужен при выборе его интеграции и Fast Refresh. Совместимые конкретные версии сверить с установленными Vite/TypeScript при реализации, обновить lockfile одной контролируемой операцией. Аудит ничего не устанавливает и не предлагает одновременно обновлять Three.js/Vite. Настроить JSX `react-jsx`, entry main.tsx, минимальный Vite config только если используется plugin. Не нужны Redux, Zustand, R3F, ECS и новые animation libraries без отдельной потребности.

React отвечает за App, toolbar, HUD, unit/group inspector, настройки и журнал. Меню, talent editors и battle results — будущие компоненты поверх того же session/commands; их игровую логику этим аудитом не вводить. Three.js владеет сценой, камерой, светом, моделями, анимациями и эффектами. Simulation Core не импортирует React или Three.js ни напрямую, ни транзитивно через общие UI-типы.

### 11.2. Слой интеграции и частоты

BattleSession владеет жизненным циклом core, runner, renderer и collector. UI отправляет команды pause/resume, speed(1/2/4), reset(count), select(id), debug и export. Выбор бойца/камера/debug — presentation state; reset и смена скорости обрабатываются в определённых границах runner, без мутации ядра во время шага.

Runner принимает wall delta, поддерживает accumulator и вызывает только `simulationStep(STEP)` нужное число раз. Speed изменяет количество шагов, не dt и не rate. Начальная реализация сохраняет legacy `min(frameDelta,.1)` и правила batch completion для сравнения с пятью боями. Это уже отвязывает dt боя от render delta, но не гарантирует одинакового wall-time при зависшей/фоновой вкладке: время сверх .1 сейчас отбрасывается. Новую catch-up/background policy определить отдельным решением после сохранения baseline.

Three.js имеет собственный requestAnimationFrame loop и читает последнее завершённое состояние. Runner и render loop не должны оба выполнять simulationStep. Часы runner могут также использовать RAF, но принадлежат независимому scheduler и доступны для headless advance без renderer. Два RAF на main thread сами по себе не дают фонового исполнения; worker рассматривать только по профилю.

React подписывается на внешний store через useSyncExternalStore либо эквивалентный простой subscription adapter. Публиковать HUD примерно с прежними 5 Гц wall-time и сразу по pause/reset/finish/selection. getSnapshot должен возвращать прежний объект до следующей публикации, а не новую копию при каждом чтении. Не складывать все mutable units в React state и не вызывать setState из render loop. Unit meshes не рендерить как React-компонент на каждый simulation tick.

Для renderer допустим ограниченный read-only доступ к актуальным массивам после шага; не копировать весь бой на каждый draw. Immutable UI snapshots содержат только агрегаты/выбранную сущность. Интерполяция между предыдущим и текущим шагом возможна позже и только визуальная: она не меняет x/z ядра, range checks или picking-to-id контракт. Сначала оставить прямое отображение текущих координат.

### 11.3. UnitDefinition / UnitState / visuals

| Модель | Владелец и содержимое | Независимость |
|---|---|---|
| UnitDefinition | Core definitions: игровые параметры | Не содержит color/model/animation |
| UnitState | Core: конкретный боец, цели/движение/HP | Нет mesh/bar/Three.js |
| UnitVisualDefinition | Rendering: color, текущий procedural model key, visual scale/offset и доступные animations при появлении | Выбирается отдельным каталогом по Kind; может быть заменён skin без изменения defs |
| UnitRenderer | Rendering: создать/обновить/удалить model, HP bar, picking map | Читает state и visual definition, владеет GPU-ресурсами |
| AnimationController | Rendering: визуальные переходы/таймеры и позже AnimationMixer | Получает факты/состояние боя; не наносит урон по окончании клипа |

Текущая модель — цилиндр/голова/badge, для cavalry дополнительный box horse; анимационной системы и снарядов нет. AnimationController на первом этапе может не требовать отдельного исполняемого модуля до появления реальных анимаций: достаточно закрепить границу. `attackFlash` пока сохранить в core для диагностики; на будущие visual attack events переходить отдельно.

Один Kind должен отображаться разными UnitVisualDefinition при одинаковом боевом baseline. Визуальный scale не меняет collision radius; смена модели не пересоздаёт UnitState и не сбрасывает cooldown/target/route.

### 11.4. Жизненный цикл React

React mount создаёт session/renderer один раз для canvas container через effect/ref; cleanup останавливает RAF, снимает listeners/ResizeObserver/subscriptions, освобождает ресурсы и разрывает ссылки. Создание во время render компонента запрещено. В StrictMode повторный mount/unmount не должен удваивать loop, обработчики, армии или scenes. Reset боя не должен пересоздавать root React и renderer без необходимости.

Сначала React забирает toolbar, затем HUD/inspector/log. На переходном этапе допускается разделение DOM-владения по контейнерам: legacy функции не должны писать в узлы, которыми уже владеет React. Передача зоны React сопровождается удалением соответствующего старого обработчика/querySelector-update в той же реализации. Нельзя оставить два reset или два pause listener.

## 12. Порядок миграции и критерии готовности

Каждый этап — отдельное обозримое изменение; при несовпадении baseline следующий этап не начинается. Работоспособная legacy-сборка сохраняется до готовности нового подключения. Ветка/архив этапа при отсутствии Git должны обеспечивать возврат к предыдущему исходнику и lockfile; не хранить две постоянно развивающиеся боевые реализации в src.

| Этап | Что переносить | Критерий завершения |
|---|---|---|
| 0. Зафиксировать baseline | Хеши, фактический config, initialState, 5 JSON, точный legacy runner protocol | Есть неизменяемый эталон, понятны tail events и границы данных; текущий документ фиксирует имеющиеся основания |
| 1. Типы/definitions/world | Переименовать Def→UnitDefinition, BattleGroup→GroupState; извлечь hex/spatial и точные defs/config | Тот же main использует извлечённые функции; совпадают решения, маршруты, финал; нет новых балансных данных |
| 2. Разделить создание state/visual | makeUnit → createUnitState + renderer visual creation; отделить color; вынести clamp из Three.js-логики численно эквивалентно | UnitState не импортирует Three; initialState/id/offset/timers совпадают; старый UI работает |
| 3. Владение контекстом | units/maps/groups/clocks/result в SimulationContext; reset core отдельно от DOM/graphics | Два независимых контекста не делят mutable state; последовательные reset воспроизводимы; cache lifecycle явно сохранён |
| 4. Извлечь step без смены порядка | tacticalTick, move executor, group movement, routes, perception, combat bodies | Headless core работает без DOM/Three; сохраняются per-unit mutations, ordering и all baseline comparisons |
| 5. Изолировать диагностику | Observer-owned counters/tracking, collector/serializer/browser export; убрать UI side effects core | Diagnostics-on/off дают одинаковое боевое состояние; JSON 0.6.0 совместим; интервалы/attackFlash semantics сохранены |
| 6. Композиция поведения | Extract existing rules/policies, class configurations, синхронные combat helpers | Нет дублирования decide по классам; те же target/route/heal/push traces; новые механики отсутствуют |
| 7. Renderer + integration | Lifecycle, visual map, picking ids, legacy-compatible runner, собственный render loop | Renderer не меняет core; один scheduler шагов; reset очищает visuals/listeners; baseline с прежним протоколом совпал |
| 8. React shell | Dependencies/JSX/main.tsx/App, canvas host, затем toolbar и HUD/inspector/log | Единственный владелец каждой UI-зоны, нет per-frame React state; команды работают; типы и build проходят |
| 9. Итоговая приёмка | Полный regression protocol и целевой UI/GPU lifecycle прогон по отдельному запросу | Доказана эквивалентность боя, независимость FPS по шагам, корректность mount/reset/unmount; ограничения измерений задокументированы |

Если изоляция observation требует небольшого промежуточного TS-only diagnostic поля или callback-порта, это допустимый переходный контракт; его удаление входит в завершение этапа 5. Не оставлять временную совместимость бессрочно. Извлечение combat helpers возможно внутри этапа 4, а их окончательная композиция — в 6; не переносить код повторно ради структуры.

## 13. Риски миграции

| Риск | Почему реален | Мера контроля |
|---|---|---|
| Новый порядок фаз | Атаки и смерти внутри последовательного move | Сохранить executor; сравнивать полноточный state каждого шага |
| Порядок кандидатов | Spatial traversal + stable sort влияют на ближайшего при равенстве | Не сортировать/дедуплицировать иным способом; trace targetId |
| Смена момента индексации | Mutable references/buckets и sequential group bounds | Зафиксировать точки rebuild и порядок групп |
| Ошибка id/timers | nextId++ стоит раньше вычисления cooldown/nextThinkAt | Exact initialState comparison |
| Потеря direct task | Route completion и directApproachKey предотвращают повторный путь | Trace routeTaskKey/directApproachKey; 188 переходов эталона |
| Унификация healer | Decide и fixed-step ищут союзников по-разному | Переносить две ветви отдельно, общий только вычислительный механизм |
| Push/death sequencing | Импульс применяется до смерти, route сбрасывается без target | Проверять knocked/knock velocity/target и lethal push |
| Неверная единица rate | В UNITS указана частота, в main интервал | Не пересчитывать rate; явные единицы в документе |
| Скрытое исправление дефектов | Кэши/reset/финальные target refs выглядят неидеально | Поведение сохранять; исправления отдельной задачей с новым baseline |
| Frame batching | finished внутри while не останавливает остаток batch | Legacy runner protocol и отдельная проверка adapter policy |
| Observer воздействует на бой | Mutable context или исключения collector | Read-only/write-only boundary; диагностический A/B прогон |
| React лишняя работа | Новые snapshots каждый render, setState в RAF | Стабильный snapshot и публикация 5 Гц/по командам |
| Удвоение loop/listeners | React lifecycle/StrictMode | Идемпотентный cleanup, один владелец scheduler |
| Ресурсы Three.js | Per-unit geometries/materials, debug material allocation | Явный ownership/dispose; GPU измерения отдельным прогоном |
| Рост стоимости | A* sort/900, 4 separation passes, diagnostics nearest O(n²), debug recreation | Перенос не объявлять оптимизацией; профиль на сопоставимом сценарии, оптимизация отдельно |
| Слишком широкая модель | Концепция фракций/талантов шире работающего боя | Не реализовывать будущие правила и full ECS в ходе экстракции |

## 14. Проверка сохранения поведения

### 14.1. Что уже подтверждено сохранёнными материалами

Пять последовательных боёв в одном Node VM-процессе запускали оригинальный исходник с реальной математикой/объектами Three.js и заглушками DOM/WebGLRenderer/RAF. Frame подавался с 60 Гц, speed=4, reset(100), STEP=.05. Это не браузерное/GPU измерение. Сам исполняемый harness в текущем дереве не найден; имеются JSON, report и trace. Для будущей автоматизации harness нужно воспроизводимо восстановить по протоколу, а не выдавать артефакты за готовый npm test.

На сторону: infantry 45, spearman 20, cavalry 10, archer 15, healer 10; всего 200 units и 10 групп. В пяти боях совпадают initialState и канонические samples/finalState/totalEvents, указанный в отчёте SHA-256 `c2e7dcae082438615a280fd2265ce778cc26d80d942be77dad8030b3fd01a06e`. Не сравнивать этот digest с байтами всего JSON, содержащего разную metadata.

| Контрольная метрика | Эталон каждого боя |
|---|---:|
| Elapsed export / точное summary elapsed | 53.25 / 53.24999999999911 |
| Победитель / выжившие blue:red | blue / 15:0 |
| Attacks / kills | 2025 / 185 |
| Heals / pushes | 119 / 327 |
| Path requests / failures | 4300 / 0 |
| Completed-route direct transitions / rebuilt completed route | 188 / 0 |
| Идентичные последовательные пути | 1418; включают перепланирование незавершённых задач |
| Samples / stuck в секундных samples | 53 / 0 |
| Unknown observations / максимум blocked одновременно | 22 / 1 |
| Максимальный blocked duration по шагам | .55 с |

Сумма штатных samples не включает финальный неполный интервал: attacks 2023, kills 184, pathRequests 4294; `audit.tailEvents` добавляет 2, 1 и 6 соответственно. Сравнивать totals с totals, samples с samples. Ноль stuck в samples не означает ноль кратковременных блокировок: trace Unit 109 подтверждает отмену steering движением separation; её длительность .55 с проходит между срезами.

В финале у units 1,2,3,4,11,12,22,24,30 остаются targetId=120 погибшего врага; это допустимый текущий эталон, а не повод автоматически чистить ссылки раньше. Старые 13 occupancy entries после повторного reset не использованы до rebuild. Сравнение с более старым внешним логом имело пять округлённых отличий .01, их происхождение не доказано; это не обоснование вводить общий допуск .01 для будущей миграции.

### 14.2. Проверки на этапах реализации

1. **Снимок до первого шага.** Точно сравнить порядок массива, id/side/kind/groupId, positions/offsets, hp/max, cooldown, nextThinkAt, targets/routes/task keys, lastKnown, knocked, velocities, groups, карты и timers. Mesh identity проверять только в visual adapter. Проверить пять reset в одной session и два независимых core instances.
2. **Дифференциальный replay.** Legacy и извлечённый core получают одинаковые dt=.05, setup и последовательность команд. Сравнивать после каждого шага полный внутренний state без округления, маршруты и их индексы, решения, цели, cooldown, HP, knock, group anchors/bounds/memory; остановиться на первом расхождении. Array/Map/Set порядок сохранять при канонизации там, где он влияет на исполнение. В одинаковом JS-runtime ожидать точного совпадения; float tolerance вводить только после установленной причины, с описанием конкретного поля.
3. **Сверка сохранённых артефактов.** Для режима legacy frame 60 Гц/4× повторить пять боёв; сопоставить 53 samples, finalState и totalEvents с учётом tail. Исключить из digest generatedAt/startedAt/PID и иные нестабильные metadata. Идентичный исход/число убийств без совпадения траекторий недостаточен.
4. **Focused regression по границам.** Завершение route с direct fallback в том же шаге; повторный decide прежней задачи; смена task endpoint; A* failure fallback; сохранение живого врага вне видимости/после push; смерть цели до и после собственного turn; healer wounded ally/враг/last-known ally; shared cooldown; повторный push той же пары; lethal push; последний kill и хвост batch. Это существенные свойства, а не тесты структуры файлов.
5. **Время и FPS.** Подать runner разные frame-разбиения 30/60/144 Гц и скорости 1/2/4; сравнить state после одинакового числа simulation steps и одинакового simulation time. Отдельно проверить pause/resume/reset и legacy clamp .1; не требовать равного wall-time при отброшенном lag. Для финала различать ядро на точном шаге kill и legacy adapter после окончания frame batch.
6. **Изоляция.** Импортировать и исполнять core без window/document/WebGL/React/Three. Для его проверочной TS-конфигурации использовать ES-библиотеку без DOM и проверить прямые/транзитивные импорты; текущий общий tsconfig с DOM сам по себе этого не доказывает. Observer включён/выключен/ошибка collector — боевое состояние неизменно.
7. **Штатные проверки.** После реальных TS-изменений выполнить `npm run typecheck` и `npm run build`. Не повторять всю матрицу на документационных правках. Регрессионный harness добавлять при реализации существенного выделения ядра; сейчас новых тестов нет.
8. **UI и ресурсы.** По отдельному запросу целево проверить React команды, selection, HUD, debug, restart, resize, StrictMode mount/unmount, отсутствие дублирующих listeners/RAF и освобождение ресурсов. GPU/WebGL/FPS и draw calls измерять в реальном браузере; headless-эквивалентность боя их не подтверждает.

### 14.3. Итоговые критерии готовности архитектуры

- Ядро — независимый TypeScript без React/Three/DOM и import-time запуска приложения.
- Существующие определения и состояния переиспользованы; нет двойных Unit/Group моделей с синхронизацией боя.
- Поведение классов составляется из общих правил; специфика подключается данными/отдельными правилами без копии общей боевой логики.
- Порядок tactical, group, per-unit movement/combat, knock, separation и observations сохранён и подтверждён replay.
- Один игровой класс допускает замену visual definition без смены боевых данных и сброса unit state.
- Runner отделён от Three render loop; React получает редкие стабильные snapshots и команды; нет обновления приложения на каждом кадре.
- Все эталонные сравнения пройдены; известные отклонения оформлены отдельно, а не скрыты ослаблением критериев.
- Типы/сборка проходят; UI/GPU-проверки имеют отдельные результаты и не подменяются Node VM-аудитом.


## 15. Фактическая архитектура после этапа 6

Этап 6 завершён 10 декабря 2026 г.; [полный отчёт](MIGRATION_PROGRESS.md#этап-6--полная-организация-архитектуры)
содержит дерево src, владельцев, точную карту переносов и результаты проверок.
История исходного аудита и предыдущих этапов не пересматривается.

Уточнения первоначального проекта структуры по фактическим обязанностям:

- Entry остаётся main.ts; React/JSX не добавлены. Он подключает app/startApplication.
- Общие независимые примитивы находятся в core/math и core/types.
- Simulation lifecycle/context находятся в simulation/core; системы непосредственно
  в behavior/perception/movement/combat/formation/world, без промежуточного systems.
- UnitDefinition остаётся контрактом Simulation, конкретный каталог принадлежит
  data/unitDefinitions. Game/balance собирает конфигурацию из data и конкретных
  game/units/behaviorDefinitions. UNITS.md не является runtime-каталогом.
- Kind в Simulation — открытый строковый ключ; конкретный Kind Shieldwall выводится
  из ключей реального data-каталога в game/units. Side blue/red остаётся существующим
  протоколом двух противников, а не системой фракций.
- Начальный порядок армии/колонки/origins/spacing передаются через ArmySetup из data.
  Не добавлены пустые factions/abilities/talents/campaigns и новые runtime-механики.
- Concrete support/targeting/leash принадлежат игровым BehaviorDefinition наборам;
  системы не проверяют имена классов. Порядок правил/ветвей/арифметика сохранены.
- Observer contracts и read-only SimulationView принадлежат simulation/observation;
  collector/interval counters/samples/JSON schema — diagnostics. Browser export и
  pause/speed/wall-clock accumulator — integration.
- Существующий HUD/inspector находятся в ui, debug adapter — rendering. Сборка
  старой сцены/picking/RAF/visual synchronization остаётся в app до этапов 7/8;
  полноценный renderer и React в этап 6 не входят.

Перенос tracker в observer-owned Map оценён, но UnitState.diagnostic и attackFlash
сохранены для полного совпадения истории наблюдений также без observer. Нет скрытого
глобального tracker или обязательного collector. Удаление этих полей потребует
отдельного протокола всех tracking writes/history, не ослабляющего on/off и baseline
проверки. Это разрешённое ограничение этапа 6, подробно обоснованное в отчёте.

Направление зависимостей: app → game/data composition, integration, diagnostics,
rendering, ui; integration → simulation; game → data + simulation contracts;
data → simulation contracts; diagnostics/rendering/ui → read-only simulation
contracts + core; simulation → core. Обратных зависимостей Simulation на эти домены
нет; 78 TS-модулей проверены на циклы, включая type-only импорты.

Все обязательные команды прошли; пять боёв дали 5325 точных пошаговых совпадений
с неизменным baseline, без допусков. Следующий этап автоматически не начинается.

## 16. Фактическая архитектура после этапа 7

10 декабря 2026 г. выделен самостоятельный Three.js Renderer. История этапов 0–6
выше сохранена. React и этап 8 не начинались.

```text
src/rendering/
  core/
    createBattleRenderer.ts    # Публичный API, композиция и lifecycle графики
    rendererTypes.ts           # BattleRenderer, параметры и метрики
    simulationRenderView.ts    # Узкий read-only контракт
    renderLoop.ts              # Собственный идемпотентный RAF
  scene/
    createBattleScene.ts       # Scene, camera, WebGLRenderer, lights, cleanup
    createBattlefield.ts       # Прежние поле, сетка и стены
  units/
    unitRenderer.ts            # Map<unitId, UnitVisualState>, sync, HP, удаление
    createUnitVisual.ts        # Procedural model, отдельные model/root/HP bar
    disposeUnitVisual.ts
    unitVisualState.ts
    unitVisualDefinition.ts
    unitVisualDefinitions.ts
  groups/groupRenderer.ts     # Bounds, anchor, направление существующих групп
  animation/animationController.ts
  controls/cameraController.ts
  controls/picking.ts
  debug/debugRenderer.ts
  resources/resourceManager.ts
```

### Контракт и связь систем

`createBattleRenderer({ container, simulationView, onUnitSelect?,
getVisualDefinition? })` возвращает:

- `start()` / `stop()` — только render loop, без изменения паузы/скорости боя;
- `resize()` — размеры собственного контейнера и projection matrix;
- `reset()` — удаление прежних visual instances, очистка selection и создание
  графики текущего view; Simulation не сбрасывается;
- `setDebug(boolean)` — только графическая диагностика;
- `setCameraMode('free' | 'overview')` — drag/zoom или обзор;
- `setSelectedUnit(id | null)` — внешний выбор без изменения игровых данных;
- `setSimulationView(view)` — полная замена источника без нового Renderer;
- `getMetrics()` — FPS, frames, draw calls/triangles, CPU-время синхронизации
  юнитов/debug, число обновлений HP bars, CPU-owned/GPU-resident ресурсы;
- `dispose()` — окончательное идемпотентное завершение; start после него ничего
  не запускает. Для нового lifecycle создаётся новый Renderer.

`SimulationRenderView` содержит readonly units (включая погибших), unitById,
battleGroups, elapsed и world config (arena, hexSize). Вложенные UnitState и
GroupState read-only, в том числе маршруты, Map и Set. Это прежние игровые модели,
а не вторая модель бойца. integration/createSimulationRenderView возвращает живые
getters: массивы/карты/объекты не копируются каждый кадр. Замена массива units
сигнализирует reset, также доступен явный renderer.reset(). Контракт не содержит
runner, behavior policies, spatial/occupancy caches и mutation API.

App связывает Core, Runner, Diagnostics, Renderer и прежний DOM UI. В app больше
нет импортов Three.js, построения сцены, доступа к mesh/bar, picking или debug
рисования. Integration передаёт read-only view, callback выбора передаёт только ID
или null; App разрешает его через Simulation для inspector. Пустой клик снимает
выбор, drag не выбирает, смерть/reset исключают старый selection. Выбор групп
раньше не поддерживался и отдельной командой не добавлялся.

Два независимых RAF: App планирует advanceSimulationRunner, Renderer планирует
только графику. Ни один render delta не попадает в Core. Pause сохраняет камеру и
picking интерактивными; ×1/×2/×4 меняют только runner. pagehide и Vite HMR dispose
снимают UI listeners через AbortController, завершают оба RAF и Renderer.

### Юниты, группы, анимации и debug

UnitRenderer владеет картой визуалов, историей анимаций и последними HP ratios.
Позиции берутся из UnitState; ориентация модели — из velocity. Визуальные radius,
scale, heightOffset, color, mounted и model отделены от боевого UnitDefinition.
Исходные размеры/цвета моделей сохранены. Resolver getVisualDefinition позволяет
одному Kind иметь разные оформления; замена definition пересоздаёт только visual.
HP bar меняется только при изменении ratio; приватный материал каждой полоски
позволяет менять её цвет, не затрагивая соседей. Погибший визуал кратко наклоняется
и скрывается; его состояние/ID остаются в Simulation. При удалении бойца из view
визуал и принадлежащие ему ресурсы освобождаются.

AnimationController хранит только визуальную историю: idle, movement, attack
(attackFlash), hit/healing (разность HP), knockback (knock velocity), death (alive).
Смерть скрывается через .35 render seconds; движение использует simulation elapsed,
так что пауза не продолжает шагание. Процедурные hit/death transitions могут закончиться
на паузе. Урон, cooldown, цели, маршруты и результаты боя от анимаций не зависят.
Полный поток событий не вводился: промежуточные события между render frames могут
визуально объединяться, особенно при ускорении. Skeletal clips/asset pipeline отсутствуют.

GroupRenderer читает существующие bounds/pos/anchor, рисует границы, anchor и линию
направления pos→anchor; групповых правил не рассчитывает. Эти overlays видны в debug.
DebugRenderer показывает slots живых членов, выбранный маршрут, его endpoint,
выбранную цель и visible hexes. Используются только чистые projection helpers
axialToWorld/formationSlot. Нет decide/findPath/collectVisible/simulationStep.
Обновление overlays ограничено 5 Гц по render clock; выключение debug освобождает
динамические геометрии и не влияет на диагностический collector/JSON.

### Владение ресурсами

| Владелец | Ресурсы и освобождение |
|---|---|
| Renderer | ResourceManager, scene owner, loops, controls, resize observer; dispose снимает обработчики и RAF |
| Scene owner | Поле/стены/сетка и их scope; DirectionalLight.shadow.dispose освобождает созданные Three shadow targets; WebGLRenderer.dispose/forceContextLoss, удаление canvas |
| ResourceManager | Reference counts, shared cache, scopes; ресурс освобождается при последнем release, ключ удаляется из cache |
| Unit visual | Собственный scope, отдельный HP material; общие geometry/body/head/badge/horse materials удерживаются reference counts до последнего пользователя |
| GroupRenderer | Постоянный scope общих bounds/ring/heading ресурсов, экземпляры очищаются при reset |
| DebugRenderer | Постоянный scope материалов/ring и заменяемый scope маршрутных/hex геометрий; clear/dispose освобождают динамические ресурсы |

Resource scopes поддерживают BufferGeometry, Material, Texture, WebGLRenderTarget;
trackTree учитывает геометрии, массивы материалов и стандартные texture properties.
Будущие custom shader uniforms/внешние assets должны явно регистрироваться через own,
а не предполагать автоматический поиск произвольного графа объектов. Внутренние shadow
render targets принадлежат LightShadow, поэтому GPU texture count отличается от
счётчика textures в ResourceManager. Instancing/батчинг и новые зависимости не добавлялись.

### Подтверждение

Реальный Chrome 158 / WebGL2 / ANGLE Metal Apple M4, viewport 1440×1000, DPR 1:
200 юнитов, около 60 FPS; 1018 calls на паузе без debug, 1247 с выбранным бойцом и
debug. CPU синхронизация юнитов примерно .07–.10 мс/кадр, debug около .60 мс на
перерисовку (5 Гц). 22 owned geometry / 219 materials; без debug 18 GPU geometries,
3 внутренних GPU textures. 10 reset сохраняют показатели, dispose даёт нулевые
owned scopes/materials/geometries и GPU geometries/textures. Это измерение одного
устройства/коротких окон; долгий soak, другие GPU и предельная пропускная способность
не проверялись. Подробности и воспроизведение: [отчёт этапа 7](MIGRATION_PROGRESS.md#этап-7--самостоятельный-threejs-renderer),
[JSON браузерного прогона](stage7/browser-report.json), [проверки Renderer](../../scripts/rendering/README.md).

Typecheck, build, test:simulation, test:rendering, browser и отдельные проверки
архитектуры/combat/behavior/formation/core sequence прошли. Пять регрессионных боёв:
все 5325 шагов совпали с неизменным baseline точно, без допусков; Simulation Core,
баланс и JSON 0.6.0 не изменены. Сохранилось прежнее предупреждение bundle >500 kB.

## 17. Итоговая архитектура этапа 8 — React application

React entry: `src/app/main.tsx` → `App.tsx`. Единственный composition root —
`integration/createBattleSession.ts`; дублирующего app/createBattleSession нет.
App создаёт сессию в effect после появления canvas container, запускает её и
освобождает в cleanup. Во время React render Simulation/Renderer не создаются.
Прежние main.ts, startApplication.ts и DOM updateUI/updateInspect удалены.

```text
app/main.tsx → StrictMode → App (effect owns BattleSession)
  ui/components/BattleScreen → useBattleSnapshot → useSyncExternalStore
  ui/components/{BattleControls,BattleHud,UnitInspector,GroupInspector,BattleLog}
                            │ snapshots + commands
integration/createBattleSession (единственный composition root)
  ├─ SimulationContext ← game/defaultSimulationConfig ← data
  ├─ createSimulationRunner → advanceSimulationRunner → simulationStep
  ├─ createDiagnosticCollector → observer + JSON 0.6.0
  ├─ createBattleStore ← createBattleSnapshot (detached UI projection)
  └─ createBattleRenderer ← createSimulationRenderView (live readonly getters)
```

Контракт Session/Store/UI находится в `integration/battleSessionTypes.ts` и не
импортирует Simulation, Three.js или React. Session предоставляет start, pause,
resume, reset({armySize}), setSpeed(1|2|4), selectUnit, selectGroup, setDebug,
exportDiagnostics, subscribe/getSnapshot и dispose. Session координирует команды,
не содержит боевых правил. Simulation — единственный владелец HP/координат/целей.

Runner владеет собственным RAF, wall-clock last и accumulator. Сохранены STEP,
clamp .1, скорость как число fixed steps и хвост batch после завершения боя.
Pause сохраняет accumulator, resume/reset обновляют wall-clock; reset очищает
accumulator. Dispose идемпотентен, в том числе при вызове из callback кадра.
Renderer имеет отдельный RAF, React не вызывает игровые шаги.

Store владеет только публикацией и подписками. getSnapshot возвращает прежний
объект до publish. UI projection содержит агрегаты обеих армий/HP/времени,
pause/speed/winner/debug, сведения только о выбранных unit/group, список ID групп,
интервальные diagnostic counters и последние 16 сообщений. Mutable UnitState,
SimulationContext, Three objects, Map/Set и маршруты в React не передаются.
Вложенные координаты/состав группы/counters отделены от изменяемого Core.
Обычный HUD публикуется примерно 5 Гц по wall time, при паузе/завершённом бое
периодические публикации отсутствуют. Команды/selection/reset публикуются сразу;
завершение публикуется после окончания legacy batch. Toolbar мемоизирован по
стабильной session и скалярным управляющим props.

Picking передаёт ID в Session, Session меняет selection, публикует UI и вызывает
Renderer.setSelectedUnit. Выбор бойца также открывает сведения о его группе;
группу можно выбрать в select, а бойца — из её состава. Renderer не поддерживал
raycast групп; новая параллельная picking-система не вводилась. Постоянный золотой
маркер unit selection работает без debug. Маркер владеет одним geometry/material
scope; reset скрывает его, dispose освобождает. Resize суженного canvas расширяет
вертикальный frustum, сохраняя горизонтальный обзор обеих армий. Reset не двигает
камеру. Прежний drag/zoom и графический стиль сохранены.

Live SimulationRenderView отражает каждую мутацию завершившегося step немедленно,
без копирования контекста и без push через React. Renderer читает его на своём
кадре; reset явно синхронизирует визуалы до публикации нового UI snapshot.
Debug остаётся графическим переключателем и не отключает diagnostic collector.
Observer маршрутизируется без повторного начисления counters. Heal сообщения
сохраняют legacy throttle .3 simulation seconds; для требуемых attack сообщений
есть отдельный throttle .3, не меняющий heal protocol или результаты регрессии.
Победа записывается в журнал один раз, включая многократные finish callbacks хвоста batch.

StrictMode включён в entry. Каждому effect setup соответствует отдельная сессия;
cleanup прекращает Runner, Store publication/subscriptions, Renderer RAF,
ResizeObserver, camera listeners и все GPU scopes/context/canvas. При HMR
root.unmount запускает тот же cleanup, pagehide завершает сессию идемпотентно.
Ни одной сессии или армии на уровне import-time globals нет.

TypeScript использует react-jsx; Vite 6 обрабатывает TSX штатным esbuild, отдельный
React plugin не нужен. React 19.2.1/react-dom и типы добавлены без обновления прежних
зависимостей. Fast Refresh не подключён; Vite применяет обычную перезагрузку.

Архитектурная проверка охватывает .ts/.tsx и type-only imports: 103 модуля,
нет циклов; Simulation/Core не имеют внешних зависимостей, Rendering не импортирует
React, UI импортирует только session contracts. Изоляция Core проверяется отдельной
компиляцией с ES2022 без DOM и Three types.

[Полный отчёт этапа 8](stage8/REPORT.md) содержит браузерные результаты,
измерения React/FPS/GPU, пять точных регрессионных боёв, список файлов и ограничения.
История этапов 1–7 выше сохранена.
