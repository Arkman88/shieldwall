# Начало архитектурной миграции

Дата: 9 декабря 2026 г. Утверждённый план: [ARCHITECTURE_PLAN.md](ARCHITECTURE_PLAN.md).

## Этап 0 — baseline

Git отсутствовал; создан репозиторий. Baseline-коммит:
`18e6252fce01cd1f286606a1f1eaa2e49de9342d`.

Добавлен `.gitignore`: исключены node_modules, dist, .vscode, временные файлы,
секреты .env и локальная диагностика. Явно сохранены пять исторических battle JSON,
summary.json, report.txt и unit-109-trace.json как материалы регрессии.
Архитектурный план и исходники вошли в исходный коммит без изменения.

Проверки: `npm run typecheck` и `npm run build` успешны. На этапе 0 harness ещё
не существовал: регрессию неизменённого baseline подтвердил следующий этап,
до начала переноса моделей. Vite сообщает прежнее предупреждение о chunk >500 kB;
дробление bundle не входит в эти этапы.

Изменённые файлы этапа: `.gitignore`; добавлена история Git. Исходники не менялись.

## Этап 1 — воспроизводимая регрессия

Добавлены `scripts/regression/{baseline.json,createBrowserEnvironment.mjs,
createBattleVm.mjs,assertExact.mjs,runRegression.mjs,README.md}` и команда
`npm run regression` в package.json. Зависимости и lockfile не менялись.

Harness использует исходники из baseline-коммита и текущие исходники в двух Node VM.
Оригинальные reset/frame/step/decide/findPath выполняются без замены боевых формул.
В каждом VM пять боёв последовательно; reset(100), speed=4, frameHz=60.

Исторические JSON содержат точное initialState и округлённые секундные samples,
но не полные траектории. Поэтому сохранённые данные сверяются напрямую без
допусков, а полные состояния/маршруты/решения сравниваются после каждого шага
между baseline-исходником и текущим кодом. Это ограничение исторического формата,
а не приблизительное сравнение и не разрешение ослабить критерии.

Проверки до выделения моделей:

- `npm run typecheck` — PASS.
- `npm run build` — PASS, прежнее предупреждение размера bundle.
- Синтаксис всех четырёх .mjs через `node --check` — PASS.
- `npm run regression` — PASS во всех пяти боях без допусков.

| Бой | Шагов | Frames | Время, с | Blue:red | Атак | Убийств | Лечений | Толчков |
|---|---:|---:|---:|---|---:|---:|---:|---:|
| 1 | 1065 | 799 | 53.24999999999911 | 15:0 | 2025 | 185 | 119 | 327 |
| 2 | 1065 | 799 | 53.24999999999911 | 15:0 | 2025 | 185 | 119 | 327 |
| 3 | 1065 | 799 | 53.24999999999911 | 15:0 | 2025 | 185 | 119 | 327 |
| 4 | 1065 | 799 | 53.24999999999911 | 15:0 | 2025 | 185 | 119 | 327 |
| 5 | 1065 | 799 | 53.24999999999911 | 15:0 | 2025 | 185 | 119 | 327 |

Также точно совпали все сохранённые initialState, configuration, simulation,
53 samples каждого боя, finalState, tailEvents и totalEvents; маршруты и состояния
после всех 5325 шагов совпали с baseline. Исходники боя на этом этапе неизменны.

## Этап 2 — подготовка моделей

Перенесены без новых игровых полей и без изменения чисел:

- `Def` → `UnitDefinition` (color отделён от боевых параметров).
- `Unit` → `UnitState` без mesh/bar и без Three.js-типов.
- `BattleGroup` → `GroupState`; существующие pos/size, memory/contact сохранены.
- `Side`, `Kind`, `Hex` и типы диагностического трекера.
- Точный каталог пяти классов → unitDefinitions.
- HEX_SIZE, STEP, ARENA и размеры двух spatial cells → battleConfiguration.
- Цвета → UnitVisualDefinition/unitVisualDefinitions; ссылки mesh/bar → UnitVisualState.

Новые файлы приложения:

```text
src/
  simulation/
    entities/units/unitTypes.ts
    entities/units/unitState.ts
    entities/groups/groupState.ts
    definitions/unitDefinition.ts
    definitions/unitDefinitions.ts
    setup/battleConfiguration.ts
    world/hex/hex.ts
  diagnostics/unitDiagnosticState.ts
  rendering/unitVisualDefinition.ts
  rendering/unitVisualDefinitions.ts
  rendering/unitVisualState.ts
```

`main.ts` подключает модели прямыми named imports. Временный локальный
`Unit = UnitState & UnitVisualState` сохраняет текущий runtime-объект и wiring;
полноценный renderer и раздельное создание state/mesh не реализованы на этом этапе.
Diagnostic tracker и attackFlash пока остаются полями UnitState по утверждённому
плану; выделение observer — следующий отдельный архитектурный этап.

Для соблюдения coding conventions namespace Three.js в main заменён named imports;
используется та же MathUtils.clamp, не новая формула. Вся геометрия и её создание
остались в main. Цвет badge берётся из visual catalogue; значения прежние.

Harness дополнительно проверяет текущие combat+visual definitions против старого
объединённого определения. Наблюдательный код присоединяется в памяти до
transpile, чтобы корректно разрешались вынесенные TS-import aliases; боевые
исходники и эталоны при этом не патчатся. Загрузка Three.js в harness переведена
на named ESM imports без deprecated require('three').

Результаты после переноса:

- Typecheck и build — PASS; прежнее предупреждение chunk >500 kB осталось.
- Модели simulation отдельно компилируются с lib ES2022, types=[] без DOM/Three/React.
- Сверка 41 именованной функции main с baseline после TS-transpile — PASS:
  тела идентичны с учётом механического удаления THREE-префикса и новой ссылки
  на цвет в makeUnit. Ни одна боевая ветвь, формула или последовательность не изменена.
- Пять регрессионных боёв — PASS с теми же результатами, что в таблице этапа 1:
  каждый 1065 шагов / 799 frames / 53.24999999999911 с / blue:red 15:0 /
  2025 атак / 185 убийств / 119 лечений / 327 отталкиваний.
- Все 5325 пошаговых состояний, полные маршруты/цели, HP, knock state, группы,
  решения и диагностические counters совпали с baseline точно, без допусков.
- Во всех пяти JSON совпали configuration/simulation/initialState/samples/finalState,
  а также tail/total events; исходные fixtures и report не изменялись.

Изменены main.ts и два файла harness (разрешение imports и проверка visual definitions),
добавлены перечисленные модели; обновлён этот отчёт. package-lock и зависимости
не менялись. React, ECS и state-management libraries не устанавливались.
UI/браузер/GPU не проверялись: в рамках этих этапов выполнялась headless-регрессия.

## Этап 3 — раздельное создание и хранение state/visual

Добавлены:

- `src/simulation/entities/units/createUnitState.ts` — создаёт существующий UnitState
  целиком, получает ID из прежнего счётчика main; таймеры вычисляются по id+1,
  как раньше после nextId++. Нет runtime-imports, Three.js и DOM.
- `src/rendering/createUnitVisual.ts` — создаёт прежние mesh, HP bar, геометрии и
  материалы по UnitState, UnitDefinition (radius) и UnitVisualDefinition (color),
  добавляет mesh в сцену и возвращает существующий UnitVisualState.
  Боевые поля не изменяет.
- `src/rendering/disposeUnitVisual.ts` — удаляет mesh из сцены и освобождает
  принадлежащие ему геометрии и материалы.

Изменены `src/main.ts`, `src/rendering/unitVisualState.ts`,
`scripts/regression/createBattleVm.mjs` и этот отчёт.

В main удалены makeUnit и пересечение UnitState & UnitVisualState. Армии создают
сначала состояние, затем визуал; визуалы хранятся отдельно в Map по ID.
units/unitById/spatial buckets содержат только UnitState. Порядок групп, бойцов,
ID, offsets, начальных координат, timers и добавления в массивы/карты сохранён.
Reset освобождает старые visual resources, очищает visual map и создаёт новые.
Picking, скрытие при смерти и обновление HP bar используют карту визуалов.
Полноценный renderer, контекст и другие системы не извлекались.

Проверки:

- `npm run typecheck` и `npm run build` — PASS; прежнее предупреждение chunk >500 kB.
- createUnitState и его транзитивные типы компилируются с ES2022, types=[], без
  DOM/Three; функция исполняется в отдельной Node VM без imports/DOM/WebGL.
- Регрессионный harness дополнительно проверяет отсутствие mesh/bar у игровых
  объектов, один визуал на бойца, привязку к сцене и dispose всех старых unit
  geometries/materials при последовательных reset.
- Пять эталонных боёв — PASS, точное совпадение без допусков: 5325 пошаговых
  состояний, маршрутов, целей, решений и counters; сохранённые initialState,
  configuration/simulation/samples/finalState, tail/total events совпали.
  Каждый бой: 1065 шагов, 799 frames, 53.24999999999911 с, blue:red 15:0,
  2025 атак, 185 убийств, 119 лечений, 327 отталкиваний.

Оставшиеся зависимости от Three.js: main по-прежнему создаёт сцену, камеру,
renderer, окружение и debug, выполняет picking/обновление визуалов и непосредственно
скрывает mesh при смерти. Математический clamp в main остаётся MathUtils.clamp;
его перенос относится к дальнейшему отделению вычислительных систем.
UnitVisualState/createUnitVisual/disposeUnitVisual закономерно зависят от Three.js.
UnitState и createUnitState от Three.js не зависят. Diagnostic и attackFlash
сохранены в UnitState по плану. UI/браузер/GPU не проверялись.

## Этап 4 — SimulationContext

Новый `src/simulation/simulationContext.ts` использует прежние UnitState/GroupState.
Один context владеет:

- units, unitById, battleGroups;
- nextId, nextGroupId;
- elapsed, finished, winner;
- tacticalSpatialIndex (включая buckets со ссылками на те же units), occupancyCosts;
- config: armySize, hexSize, fixedStep, arena, spatialCellSize,
  separationCellSize и unitDefinitions.

`createSimulation(config)` создаёт независимый экземпляр и инициализирует обе
армии. `resetSimulation(context, config)` пересоздаёт units/groups/lookup/spatial,
сбрасывает IDs/время/результат конкретного экземпляра. Конфигурация, arena и записи
существующих UnitDefinition копируются по значениям: разные бои и входной config
не разделяют изменяемые данные. Это экземпляры прежних моделей, не новые модели.

В reset сохранён прежний жизненный цикл: occupancyCosts не очищается и сохраняет
идентичность Map; её записи очищает первый tacticalTick. Tactical spatial index
перестраивается на reset и в тех же точках шага. Сохранены порядок колонок/рядов,
blue перед red, состав армий, ID, offsets, группы и timers по id+1.

main обращается напрямую к context, без зеркальных globals или синхронизации
копий. Reset приложения сначала освобождает прежние visuals, вызывает reset core,
создаёт visuals в порядке context.units, затем сбрасывает диагностику и UI.
Экспорт берёт armySize из фактического context.config, а не из DOM select.
Pause, speed, batching и точки вызова диагностических функций сохранены.
Алгоритмы decide/move/combat/navigation/group/separation/step остаются в main;
извлечены только setup армий и общий builder spatial index, нужный reset.

Новые файлы этого этапа:

- `src/simulation/{simulationContext,createSimulation,resetSimulation}.ts`;
- `src/simulation/setup/{defaultSimulationConfig,createArmyState}.ts`;
- `src/simulation/world/spatial/{spatialKey,buildSpatialIndex}.ts`;
- `scripts/simulation/checkContextIndependence.mjs`;
- `scripts/regression/contextObservation.mjs`.

Изменены main.ts, package.json (команда test:simulation), два существующих файла
регрессионного harness (createBattleVm/runRegression), README стенда и этот отчёт.
Предыдущие изменения этапа 3 сохранены; зависимости/lockfile/fixtures не менялись.

В main пока остаются globals приложения:

- simulationSpeed, paused, accumulator, last, uiClock;
- selectedId, dragging, lastX/lastY, mouse, raycaster;
- unitVisuals, scene/camera/renderer, mount/logEl, окружение, debugGroup/materials;
- logThrottle (показы сообщений лечения, отсчёт по игровому dt, reset его не обнуляет);
- diagnosticClasses, diagnosticSamples, diagnosticCounters, diagnosticSampleAt,
  previousDiagnosticPositions, diagnosticStartAt — прежний сборщик/экспорт;
- статические hex dirs и тела ещё не извлечённых алгоритмов.

Контекст не содержит графику, DOM, React, scheduler или диагностические samples и
wall timestamps. В main всё ещё есть прямые UI/visual side effects боевого шага;
это остаётся ограничением текущего этапа, самостоятельный step API не вводился.

Результаты:

- `npm run typecheck` — PASS.
- `npm run build` — PASS, прежнее предупреждение chunk >500 kB.
- `npm run test:simulation` — PASS: два одинаковых контекста 20×20; рекурсивная
  проверка отсутствия общих изменяемых объектов/массивов/Map/Set/config/definitions;
  300 реальных шагов первого боя; второй точно неизменен; reset первого и ещё пять
  reset не меняют второй; начальное состояние воспроизводится, occupancy сохраняется.
- Транзитивные модули контекста компилируются с ES2022/types=[] без DOM/Three.
  Headless-стенд запрещает внешние импорты проверяемого кода; тела функций берёт
  прямо из main через AST, предоставляет только порты эффектов приложения и clamp.
  Ни Three.js, ни WebGL не загружаются; второй реализации алгоритмов в тесте нет.
- `npm run regression` — PASS во всех пяти последовательных боях. Все 5325
  пошаговых состояний/маршрутов/решений/событий, ordered unitById, часы кадров,
  полные runtime states сразу после reset (включая старые occupancy entries) и
  сохранённые JSON совпали с baseline точно, без допусков.
- Каждый бой: 1065 шагов / 799 frames / 53.24999999999911 с / blue:red 15:0 /
  2025 атак / 185 убийств / 119 лечений / 327 отталкиваний.
- UI/браузер/GPU не проверялись. React/ECS/новые механики не добавлялись.

## Оставшиеся задачи (не выполнялись)

1. Извлечь системы из main с сохранением текущего sequential executor.
2. Выделить observer/diagnostics, затем композицию behavior rules.
3. Создать самостоятельные renderer и integration runner.
4. После этих отдельных этапов подключить React UI по плану.

Дальнейшая архитектурная миграция требует следующего задания; автоматически не начата.

## Этап 5.1 — World / Hex и Spatial

Создан `src/simulation/world/spatial/querySpatial.ts`. Изменены:

- `src/simulation/world/hex/hex.ts`;
- `src/main.ts`;
- `scripts/regression/createBattleVm.mjs`;
- `scripts/simulation/checkContextIndependence.mjs`;
- `scripts/regression/README.md`;
- этот документ.

Из main в существующий hex.ts перенесены key, axialToWorld, worldToAxial,
hexDistance и inBounds. Формулы, порядок операций и правила округления сохранены;
hexSize/arena берутся из явно переданного существующего SimulationConfig.
Тривиальная обёртка cellCenter удалена: её вызовы используют axialToWorld напрямую.
Hex-функции собраны в hex.ts согласно прямому требованию этапа.

querySpatial перенесён в отдельный одноимённый модуль. Он получает SimulationContext
для прежнего размера ячейки по умолчанию и исходный SpatialIndex; explicit cellSize
сохранён для separation. spatialKey/buildSpatialIndex уже существовали после этапа 4,
повторно не создавались и не менялись. Все обращения main переведены на модули.

Сохранены tactical cell=4, separation cell=1.5, порядок cx → cz → bucket,
дедупликация по id с первым найденным объектом, исходные ссылки UnitState,
отбор alive при построении, прямоугольный broad-phase без кругового фильтра.
querySpatial не добавляет повторной alive-фильтрации: устаревший bucket возвращает
те же объекты до следующего rebuild, как раньше.

SimulationContext остаётся единственным владельцем tacticalSpatialIndex;
второй постоянный индекс и зеркальное состояние не вводились. Существующий временный
индекс separation и точки перестроения оставлены в main без изменений.
Detection/perception, pathfinding, movement, group movement, combat и behavior
остались в main; изменены только их обращения к извлечённым примитивам.

Зависимости: hex использует только type Hex и type SimulationConfig;
spatial — существующие type UnitState/SpatialIndex/SimulationContext,
buildSpatialIndex вызывает существующий spatialKey. Runtime-зависимостей от Three.js,
DOM, rendering и внешних пакетов у world нет. Изменяемых module-level состояний нет.
UnitState не дублируется. Конфигурация, package.json, lockfile и baseline fixtures
в рамках этапа 5.1 не менялись. Предыдущие изменения этапов 3–4 сохранены.

Проверки этапа 5.1:

- `npm run typecheck` — PASS.
- `npm run build` — PASS; прежнее предупреждение bundle >500 kB.
- `npm run test:simulation` — PASS: независимость контекстов, 300 реальных шагов,
  reset и повторные reset; дополнительно порядок buckets/results, дедупликация,
  исходные ссылки, alive-only build, устаревшие buckets, отрицательные координаты,
  отсутствие кругового отсечения, явный cellSize и пустой индекс.
- Транзитивные зависимости context + hex + querySpatial компилируются с
  lib ES2022/types=[], без DOM/Three. Headless-загрузчик запрещает внешние imports.
- Синтаксис изменённых .mjs — PASS.
- `npm run regression` — PASS: все пять последовательных боёв, 5325 полных
  пошаговых состояний/маршрутов/решений/событий совпали с baseline
  `18e6252fce01cd1f286606a1f1eaa2e49de9342d` точно, без допусков.
  Дополнительно совпали упорядоченные результаты каждого querySpatial за каждый
  шаг, включая separation. Проверки завершаются при первом расхождении;
  расхождений не обнаружено. Все сохранённые JSON и reset/frame checks совпали.
  Каждый бой: 1065 шагов / 799 frames / 53.24999999999911 с / blue:red 15:0 /
  2025 атак / 185 убийств / 119 лечений / 327 отталкиваний.

UI/браузер/GPU не проверялись. Следующий этап не начат.

## Этап 5.2 — Perception

Создан `src/simulation/systems/perception/collectVisible.ts`.
Изменены `src/main.ts`, `scripts/simulation/checkContextIndependence.mjs`,
`scripts/regression/createBattleVm.mjs`, `scripts/regression/README.md` и этот отчёт.
Предыдущие незакоммиченные изменения этапов сохранены.

Интерфейс: `collectVisible(context: SimulationContext, unit: UnitState): PerceptionResult`.
Результат содержит `enemies: UnitState[]`, `allies: UnitState[]` и
`visibleHexes: ReadonlySet<string>`. Массивы содержат исходные UnitState;
visibleHexes — тот же Set бойца, очищенный и заполненный в прежнем порядке.
ReadonlySet задаёт контракт чтения результата, не создаёт копию состояния.
Никаких дополнительных данных для существующего decide не требуется.

Алгоритм сохранён:

- Центр — worldToAxial по фактическому config.hexSize.
- Hex-radius — ceil(vision / (hexSize * 1.5)); обход dq, затем dr.
- Видимый гекс — hexDistance * hexSize * 1.5 <= vision + hexSize.
- Spatial query — прежний tacticalSpatialIndex, область vision + spatialCellSize.
- Кандидаты обходятся без сортировки, исключаются погибшие и сам наблюдатель;
  попадание проверяется по visibleHexes, разделение — по side.
- Проверка line-of-sight отсутствует, дополнительные правила не вводились.

Perception только обновляет visibleHexes и возвращает окружение. В ней нет записи
в targetId/lastKnownTarget, выбора приоритетной цели, движения, маршрутизации,
атак или вызова decide. Выбор целей и тактические приоритеты остались в main.
Вызов decide заменён на collectVisible(context, u); локальная реализация удалена.
Второй spatial index не создаётся, состоянием по-прежнему владеет SimulationContext.

Зависимости: существующие type UnitState/SimulationContext, World hex-функции
hexDistance/key/worldToAxial и Spatial querySpatial. Конфигурация берётся из
контекста. Нет Three.js, DOM, внешних пакетов и изменяемого module-level состояния.
UnitState сохраняет прежнюю type-only зависимость от UnitDiagnosticState;
сборщик диагностики Perception не импортирует. Остальные системы остаются в main.

Проверки:

- `npm run typecheck` — PASS.
- `npm run build` — PASS; прежнее предупреждение chunk >500 kB.
- `npm run test:simulation` — PASS: независимые контексты, 300 реальных шагов,
  reset/повторные reset, существующие Spatial-проверки; отдельный сценарий Perception
  подтверждает точный порядок allies/enemies/visibleHexes, исходные ссылки и Set,
  фильтры self/alive/hex, видимость по гексу при нулевом vision, неизменность
  spatial index и всех полей состояния, кроме visibleHexes наблюдателя.
- Perception и транзитивные зависимости компилируются с lib ES2022/types=[]
  без DOM/Three; headless VM запрещает внешние runtime-imports.
- Синтаксис изменённых .mjs и git diff --check — PASS.
- `npm run regression` — PASS: все пять боёв, все 5325 полных пошаговых
  состояний/маршрутов/решений/событий совпали с baseline
  `18e6252fce01cd1f286606a1f1eaa2e49de9342d` точно, без допусков.
  Отдельно совпали упорядоченные allies/enemies/visibleHexes каждого вызова
  collectVisible до сортировок в decide и результаты каждого querySpatial,
  включая вызов внутри Perception. Первых расхождений не было.
  Сохранённые JSON, reset runtime states/caches и frame clocks также совпали.
  Каждый бой: 1065 шагов / 799 frames / 53.24999999999911 с / blue:red 15:0 /
  2025 атак / 185 убийств / 119 лечений / 327 отталкиваний.

UI/браузер/GPU не проверялись. Следующий этап не начат.

## Этап 5.3 — Navigation / Pathfinding

Созданы в `src/simulation/systems/movement/navigation/`:

- `findPath.ts` — прежний A* и фиксированный порядок шести направлений;
- `planMovementRoute.ts` — состояние задачи маршрутизации;
- `rebuildOccupancyCosts.ts` — пересчёт прежней карты занятости;
- `occupiedPenalty.ts` — чтение штрафа гекса;
- `approachPoint.ts` — точка подхода к уже выбранной цели.

Также создан `scripts/simulation/checkNavigation.mjs`. Изменены `src/main.ts`,
`scripts/simulation/checkContextIndependence.mjs`, `scripts/regression/createBattleVm.mjs`,
`scripts/regression/README.md` и этот документ. Предыдущие изменения сохранены.

Интерфейсы:

- `findPath(context, start, goal): Hex[]`; start/goal используют существующий
  `Pick<UnitState, 'x' | 'z'>`. Пустой массив означает прежнюю неудачу поиска.
- `planMovementRoute(context, unit, destination, targetId): RoutePlanningResult`;
  результат `{ pathRequested: boolean, pathFailed: boolean }` позволяет main
  обновить прежние диагностические счётчики без зависимости Navigation от collector.
- `rebuildOccupancyCosts(context): void` сохраняет identity Map контекста.
- `occupiedPenalty(context, hex): number`. Старый неиспользуемый параметр forUnit
  удалён; он никогда не влиял на штраф. Соответственно A* не требует отдельного unit.
- `approachPoint(context, unit, target)` возвращает x/z по прежним формулам.

Аудит подтвердил принадлежность approachPoint навигации: функция рассчитывает
точку подхода к переданной цели, распределяя уже назначенных атакующих по ID;
противника и тактический приоритет она не выбирает. Archer-specific destination
по-прежнему вычисляется в decide, выбор раненого/врага и память цели остались в main.

Сохранены A* с лимитом 900, исходный порядок направлений, native stable sort без
нового tie-breaker, строгая проверка улучшения gScore, порядок вставки open/came,
проверки bounds и восстановление маршрута. Occupancy обходит живых units в исходном
порядке, суммирует blue=3/red=2; карта не заменяется. Build/query Spatial не менялись.
SimulationContext остаётся владельцем occupancy и индекса; параллельных карт нет.

Планировщик устанавливает прежний task key и routeIndex=0. При совпадении
прежнего directApproachKey очищает route и пропускает A*, сохраняя ключ завершённого
участка. Иначе сбрасывает directApproachKey и строит маршрут; пустой путь возвращает
признак неудачи. Main учитывает запрос/неудачу по возвращённым флагам в исходной
ветви decide. Маршруты остаются теми же полями UnitState, второй модели нет.

followRoute, followFormationSlot, separate, завершение маршрута, движение групп,
бой и тактические решения не переносились. В main удалены заменённые реализации,
направления A* и неиспользуемые hex-imports; вызовы получают явный context.

Оставшиеся зависимости Navigation: существующие UnitState/SimulationContext,
World hex API, Spatial querySpatial (для approachPoint), конфигурация unitDefinitions.
planMovementRoute вызывает findPath, findPath читает occupiedPenalty. Perception
остаётся отдельной системой для decide. Navigation не импортирует Three.js, DOM,
renderer, collector, main или внешние пакеты; изменяемого состояния модуля нет.
Прежние type-only диагностические поля UnitState сохраняются по плану.

Проверки:

- `npm run typecheck` — PASS.
- `npm run build` — PASS; прежнее предупреждение chunk >500 kB.
- `npm run test:simulation` — PASS: независимые контексты, 300 реальных шагов,
  reset/повторные reset, прежние Spatial/Perception checks; новые проверки Navigation
  сравнивают с извлечённым baseline A* точные маршруты и порядок чтения occupancy
  при равных стоимостях, штрафах, одинаковом start/goal и недоступной цели до лимита.
  Проверены веса и identity occupancy, task/direct keys, routeIndex, last_known,
  неудача пути и отсутствие повторного A* для завершённого grid-участка.
- Все новые TS-модули и транзитивные зависимости компилируются с ES2022/types=[],
  без DOM/Three. Загрузчик headless VM запрещает внешние runtime-imports.
- Синтаксис изменённых/нового .mjs — PASS.
- `npm run regression` — PASS: пять боёв, все 5325 пошаговых состояний, полные
  маршруты/routeIndex/routeTaskKey/directApproachKey, события path/decide и counters
  совпали с baseline `18e6252fce01cd1f286606a1f1eaa2e49de9342d` точно, без допусков.
  Совпали также Spatial/Perception order, сохранённые JSON, reset caches и frame
  clocks. Расхождений не обнаружено; проверки останавливаются на первом отличии.
  Каждый бой: 1065 шагов / 799 frames / 53.24999999999911 с / blue:red 15:0 /
  2025 атак / 185 убийств / 119 лечений / 327 отталкиваний.
- `git diff --check` и `git diff --cached --check` — PASS.

Баланс, параметры, зависимости package/lockfile и fixtures не менялись.
UI/браузер/GPU не проверялись. Этап 5.3 завершён; следующий этап не начат.

## Этап 5.4 — Formation / Group Movement

Созданы в `src/simulation/systems/formation/`:

- `updateGroupBounds.ts` — исходный AABB живых участников;
- `groupBoundsNear.ts` — исходная проверка расширенных bounds;
- `updateBattleGroups.ts` — последовательное обновление групп, контакта, памяти
  и продвижения anchor, включая исходное перестроение tacticalSpatialIndex;
- `formationSlot.ts` — anchor + formationOffset;
- `groupSlot.ts` — поиск группы, получение позиции слота и fallback на текущие x/z;
- `createFormationOffset.ts` — прежняя формула offsets из createArmyState;
- `withinFormationLeash.ts` — исходная проверка расстояния до слота, archer=13,
  остальные=9.5, со строгим сравнением <.

Добавлен `scripts/simulation/checkFormation.mjs`. Изменены `src/main.ts`,
`src/simulation/setup/createArmyState.ts`, `scripts/simulation/checkContextIndependence.mjs`,
`scripts/regression/README.md` и этот документ. Предыдущие изменения сохранены.

SimulationContext остаётся владельцем battleGroups, units/unitById и spatial index.
Новые модели групп, индексы и параллельное состояние не создавались. Formation
использует существующие GroupState/UnitState/SimulationContext и Spatial build/query.
updateBattleGroups вызывает updateGroupBounds/groupBoundsNear; groupSlot вызывает
formationSlot. Setup использует createFormationOffset с прежним порядком создания
армий/групп/бойцов. У Formation нет зависимостей от Three.js/DOM/Perception/Navigation,
рендера или диагностики; она не выбирает цели и не меняет боевые поля бойцов.
Прежний Spatial-поиск в updateBattleGroups служит исключительно расчёту контакта
и памяти группы; новых правил обнаружения не добавлено.

Порядок исполнения сохранён: move сначала вызывает updateBattleGroups(context, dt),
далее выполняется прежний последовательный per-unit executor. В конце move после
separate и диагностического измерения остаётся прежнее повторное обновление bounds.
Группы не пересчитывают все AABB заранее: поздние группы по-прежнему читаются со
старыми bounds до своего прохода. Прежние padding=8.5, contact<4.6, ready radius,
combat memory=3.5 и anchor speed=1.75 сохранены; пустые группы/отсутствие живых
оппонентов обрабатываются как раньше. Истёкший combatUntil автоматически не очищается.

Групповая часть движения теперь в Formation: anchor advance, slot/offset и leash.
Индивидуальные followFormationSlot, followRoute и separate остались в main.
В ветке подхода прежний if(fromAnchor<leash) заменён эквивалентным
withinFormationLeash; вызовы route/direct approach/возврата в слот остались на своих
местах. Navigation/Direct Movement не объединялись с групповым управлением.
Также в main остались decide, combat/healing/knockback, step orchestration,
диагностика, UI, визуализация, reset приложения и debug.

Проверки:

- `npm run typecheck` — PASS.
- `npm run build` — PASS; прежнее предупреждение chunk >500 kB.
- `node scripts/simulation/checkFormation.mjs` — PASS: bounds/минимальный размер/
  identity pos и size, включительная граница padding, offsets для разных rows,
  anchor slot/fallback, точные границы leash. На локальных групповых fixtures
  полное состояние совпало с исходными групповыми функциями baseline: полный и
  частичный контакт, продвижение anchor, старые bounds следующих групп, пустые
  группы, погибшие оппоненты, обновление/истечение памяти, перестроение spatial
  и исходные ссылки UnitState. Расхождений поведения не обнаружено.
- Formation и транзитивные зависимости компилируются с lib ES2022/types=[]
  без DOM/Three; headless-загрузчик запрещает внешние runtime imports.
- Синтаксис изменённого/нового .mjs — PASS; diff проверен.

Полная регрессия пяти боёв и test:simulation не запускались согласно ограниченной
проверке этого подэтапа. Локальный стенд не запускает simulationStep или полный бой.
UI/браузер/GPU не проверялись. Изменений порядка взаимодействия систем не внесено.
Этап 5.4 завершён; следующий этап не начат.

## Этап 5.5 — Combat

Созданы в `src/simulation/systems/combat/`:

- `tryAttack.ts` — проверка живого бойца/цели, стороны, дистанции и cooldown;
  синхронная атака и последовательность damage → push → death;
- `applyDamage.ts` — только вычитание dmg из HP, без автоматической смерти;
- `tryHeal.ts` — проверка доступности лечения, дистанции/cooldown и прежнее
  ограничение величины лечения недостающим HP;
- `applyKnockback.ts` — прежний импульс, защита attacker→target через knocked,
  очистка только route с сохранением живой назначенной цели и остальных route keys;
- `markDead.ts` — прежние hp=0, alive=false, targetId=null;
- `combatObserver.ts` — только тип синхронных callback-портов регистрации событий.

Также создан `scripts/simulation/checkCombat.mjs`. Изменены `src/main.ts`,
`scripts/simulation/checkContextIndependence.mjs`, `scripts/regression/README.md`
и этот документ. Предыдущие изменения сохранены.

Интерфейсы:

- `tryAttack(context, unit, target, observer?): AttackResult`, где результат —
  `not-attacked | attacked | killed`. Unit definitions берутся из текущего context;
  target допускает null/undefined. Функция не выбирает и не назначает цель.
- `applyDamage(target, definition): void`.
- `applyKnockback(unit, target, definition, observer?): boolean` — был ли толчок.
- `markDead(target): void`.
- `tryHeal(unit, target, definition, observer?): number | null` — величина лечения
  или отсутствие действия. Сохранены healer/без вражеской цели, живой раненый союзник
  кроме себя, hp<max-1, distance<2, cooldown<=0, heal??18 и Math.min по недостающим HP.
- `CombatObserver` содержит необязательные onAttack/onPush/onKill/onHeal с исходными
  UnitState. Collector, UI и rendering не входят в контракт.

Порядок сохранён по фактическому исходнику. Уменьшение cooldown и attackFlash по dt
остаётся в начале прежнего per-unit executor до обработки цели. В range-ветке main
сохраняет attack-stop диагностику и торможение. Затем tryAttack регистрирует атаку,
ставит cooldown=rate и attackFlash=.16, применяет damage, push и только потом смерть.
Push регистрируется перед knocked.add и изменением knock velocity; kill — перед
markDead. После результата killed main немедленно скрывает mesh и пишет прежний лог,
до продолжения обхода. Все операции остаются внутри исходного последовательного
обхода units; отдельной фазы атак нет. Порядок событий и записей проверен локально
против исходных ветвей baseline без допусков.

Для лечения onHeal вызывается в прежней точке перед расчётом amount; затем HP,
cooldown и прежний main log/throttle. Оба поисковых механизма лекаря остались
неизменны в вызывающем коде: видимые allies в decide и spatial query 40 в move.
В main также остались валидация/перевыбор цели, outer range-ветка, diagnostic reasons,
attack-stop счётчик, таймеры, индивидуальное движение, интеграция knock velocity
в координаты и прежнее затухание exp(-7.5*dt)/порог .02. Эти движения не переносились
в Combat; изменена только выдача боевого импульса. Navigation/Formation/Separation
и порядок их вызовов не менялись.

Combat использует существующие UnitState/UnitDefinition/SimulationContext; не
содержит Three.js, React, DOM, Rendering, UI, выбора целей, поиска окружения,
маршрутизации или глобального изменяемого состояния. Единственная зависимость
наблюдения — type CombatObserver; реальные счётчики остаются в main.
Прежние type-only диагностические поля UnitState сохраняются по плану.

Проверки:

- `npm run typecheck` — PASS.
- `npm run build` — PASS; прежнее предупреждение chunk >500 kB.
- `node scripts/simulation/checkCombat.mjs` — PASS. Точные локальные сравнения
  с извлечёнными baseline-ветвями: смертельная/несмертельная атака, cooldown,
  нанесение урона, толчок до смерти, повторная атака без повторного толчка,
  лечение/ограничение max HP/недоступность по дистанции и cooldown; совпали полные
  изменения состояния и порядок диагностических событий/записей. Отдельно проверены
  applyDamage без автосмерти, отсутствие/смерть/сторона цели, погибший атакующий,
  совпадающие координаты толчка, исходная живая назначенная цель и route metadata.
- Все Combat-модули и транзитивные типы компилируются с lib ES2022/types=[] без
  DOM/Three; headless-загрузчик запрещает внешние runtime-imports.
- Синтаксис нового/изменённого .mjs и diff — PASS.

Изменений поведения локальные проверки не выявили. Полная регрессия пяти боёв
и test:simulation не запускались; локальный тест не исполняет simulationStep
или полный бой. UI/браузер/GPU не проверялись. Следующий этап не начат.

## Этап 5.6 — Behavior / AI

Созданы в `src/simulation/systems/behavior/`:

- `decide.ts` — общий синхронный исполнитель упорядоченных правил;
- `targetSelection.ts` — удержание назначенного живого врага и выбор видимого;
- `targetMemory.ts` — прежняя запись lastKnownTarget/lastKnownAt;
- `behaviorDefinition.ts` — типы BehaviorDefinition/BehaviorRule;
- `behaviorDefinitions.ts` — статические наборы пяти существующих классов;
- `canFollowLastKnown.ts` — прежнее условие использования памяти, общее для decide/move;
- `targetApproachPoint.ts` — выбор прежней archer destination либо Navigation approachPoint;
- `resolveMovementTarget.ts` — прежняя немедленная инвалидация цели внутри unit turn;
- `behaviorObserver.ts` — необязательные синхронные порты диагностических counters.

Также создан `scripts/simulation/checkBehavior.mjs`. Изменены `src/main.ts`,
`scripts/simulation/checkContextIndependence.mjs`, `scripts/regression/createBattleVm.mjs`,
`scripts/regression/README.md` и этот документ. Предыдущие изменения сохранены.
Дополнительные функции устраняют повтор условия lastKnown и отделяют специализированную
точку подхода, немедленную инвалидацию и диагностику; новых моделей сущностей нет.

BehaviorDefinition содержит readonly rules и targeting (`standard | archer`). Общий
список правил: `engage-enemy → investigate-last-known → search`. Infantry/spearman/
cavalry используют один definition, archer — тот же список с targeting=archer.
Healer добавляет `support-wounded` перед общим списком. decide исполняет правила
последовательно; первое применимое правило завершает решение. Копий AI по классам,
Behavior Tree, ECS, фабрик и универсального языка поведения нет.

Контракты:

- `decide(context, unit, observer?): void`;
- `targetSelection(context, unit, enemies, groupCombatActive): UnitState | null`;
- `targetMemory(context, unit, target): void` записывает x/z/side и elapsed;
- `canFollowLastKnown(context, unit, groupCombatActive): boolean` с TS narrowing;
- `targetApproachPoint(context, unit, target)` возвращает x/z;
- `resolveMovementTarget(context, unit, observer?)` возвращает прежнюю цель после
  проверки и при необходимости немедленного decide;
- BehaviorObserver: onDecision, onRoutePlanned с существующим RoutePlanningResult,
  onTargetInvalidated. Реальные counters остаются в main.

Порядок и семантика сохранены: alive → факт решения/lastDecisionTime → один вызов
Perception → память группы → раненый видимый союзник для healer → retain/acquire →
память/задача подхода → lastKnown → searching_target с очисткой route/task keys.
Живой назначенный враг сохраняется вне видимости, память о нём обновляется по прежним
реальным координатам; потеря видимости не считается смертью. Равные расстояния
разрешаются прежним stable sort и порядком кандидатов без id tie-breaker.
Захват обычных классов: group combat active ? vision : 5.2; archer: range+1.5.
Archer destination: max(4.8, range*.72), с исходной формулой нормализации.

LastKnown не исправлялся: только вражеская сторона, активная память группы,
age<=2.5 и distance>.9. Просроченная/союзная память не очищается новым правилом.
Healer по-прежнему сначала ищет раненого среди видимых allies, сбрасывает targetId,
записывает союзника в lastKnown и планирует задачу с ID союзника; реально не лечит.
Его отдельный spatial-поиск 40 и лечебная операция в move остались прежними.
Navigation строит маршруты и владеет состоянием задачи; Behavior только выбирает
назначение и вызывает существующий planMovementRoute с прежними аргументами.

Инвалидация отсутствующей/погибшей/союзной цели вызывается в прежнем месте move после
уменьшения cooldown/flash и до боевой/двигательной ветви. Сначала регистрируется
инвалидация и очищается targetId, затем немедленно выполняется decide; следующий
unit не обрабатывается раньше этого. Periodic nextThinkAt, условие elapsed+1e-6,
инкремент +=1 и порядок units остались в tacticalTick без изменений.

В main остались расписание tacticalTick и sequential move, выбор физической ветви
исполнения, вызовы Combat/Navigation direct fallback/Formation, независимый поиск
лекаря в move, таймеры/knock integration/Separation, диагностические адаптеры,
визуализация и UI. Условие last-known в move делегируется общему Behavior helper;
само физическое следование памяти осталось на прежнем месте. Ни новый scheduler,
ни новый порядок фаз не вводились.

Зависимости Behavior: существующие UnitState/SimulationContext/UnitDefinition через
context, Perception collectVisible, Navigation planMovementRoute/approachPoint,
состояние памяти Formation через battleGroups. Combat остаётся вызываемым из move;
Behavior не вызывает атак/лечения/урона и не зависит от renderer/DOM/Three/React.
Нового spatial index, глобального изменяемого состояния или копий сущностей нет.
Прежние диагностические поля UnitState сохраняются по плану.

Проверки:

- `npm run typecheck` — PASS.
- `npm run build` — PASS; прежнее предупреждение chunk >500 kB.
- `node scripts/simulation/checkBehavior.mjs` — PASS: 19 локальных сценариев,
  полное состояние/маршруты/routeIndex/ключи/counters точно совпали с извлечёнными
  исходными decide и invalidation baseline. Проверены ближайший враг/stable ties,
  удержание невидимой живой цели, смерть/союзная/отсутствующая цель, граница/истечение/
  сторона/близость lastKnown и память группы, archer acquisition/destination/retain,
  healer priority/fallback/невидимый союзник, погибший unit и завершённая grid-задача.
  Отдельно совпало состояние с observer и без него; nextThinkAt не изменился.
- Behavior и транзитивные зависимости компилируются с lib ES2022/types=[] без
  DOM/Three. Headless-загрузчик запрещает внешние runtime imports.
- Синтаксис нового/изменённых .mjs и diff — PASS.

Изменений поведения локальные проверки не выявили. Полная регрессия пяти боёв
и test:simulation не запускались; локальный стенд не исполняет simulationStep или
полный бой. UI/браузер/GPU не проверялись. Следующий этап не начат.

## Этап 5.7 — Simulation Orchestrator

Созданы:

- `src/simulation/core/simulationStep.ts` — самостоятельная точка одного шага;
- `src/simulation/core/tacticalTick.ts` — spatial/occupancy и прежнее расписание решений;
- `src/simulation/core/updateUnitStep.ts` — синхронный per-unit executor;
- `src/simulation/core/simulationObserver.ts` — расширение существующих BehaviorObserver
  и CombatObserver синхронными уведомлениями stop/death/healed/finished/step completed;
- `src/simulation/systems/movement/followFormationSlot.ts`;
- `src/simulation/systems/movement/followRoute.ts`;
- `src/simulation/systems/movement/separate.ts`;
- `src/simulation/systems/movement/clamp.ts` — точное прежнее выражение MathUtils.clamp;
- `scripts/simulation/checkCoreSequence.mjs` — локальная проверка последовательности.

Изменены `src/main.ts`, `scripts/simulation/checkContextIndependence.mjs`,
`scripts/regression/createBattleVm.mjs`, `scripts/regression/README.md` и этот документ.
Предыдущие изменения сохранены. Существующий `src/simulation/simulationContext.ts`
используется напрямую: дубликат в core, новый контекст или re-export не создавались.

Из main полностью удалены tacticalTick, move, followFormationSlot, followRoute,
separate, simulationStep и определение победителя. Перенос оставшихся Movement
helpers необходим для самостоятельного Core; новых формул/алгоритмов не добавлено.
MathUtils в main остался только для камеры; игровой clamp теперь не импортирует Three.

Публичный контракт: `simulationStep(context: SimulationContext, dt: number,
observer?: SimulationObserver): void`. Для headless-запуска достаточно существующего
createSimulation/defaultSimulationConfig и вызовов simulationStep с dt. Ни main,
ни создание сцены/DOM/renderer не нужны. Observer не обязателен для исполнения
Perception/Behavior/Navigation/Formation/Combat/Movement и завершения боя.

Порядок: elapsed+=dt → tactical spatial build/occupancy/decide в порядке units и
nextThinkAt+=1 → updateBattleGroups с исходным дополнительным spatial build →
последовательные живые units → Separation → оценка диагностического displacement →
повторные bounds непустых групп → победитель → onStepCompleted. В ходе unit turn
сохраняются таймеры, немедленная инвалидация/decide, исходная ветвь атаки/подхода/
lastKnown/поддержки/возврата в слот, затем knock integration/damping. Смерть, push
и урон видны следующим бойцам в том же шаге. Общих фаз движения/атак нет.

Core использует уже выделенные системы. Behavior сам вызывает Perception и
Navigation; Formation обновляет собственные данные в прежней последовательности.
Контекст по-прежнему единственный владелец units/groups/lookup/spatial/occupancy/
часов/результата. Временные separation buckets сохранены, новых индексов нет.

В main остались создание сцены/визуалов, picking/camera/debug, DOM/UI, reset
приложения, collector/export диагностических JSON, HTML-журнал и observer-адаптеры.
Уведомление onDeath скрывает mesh/пишет лог в прежней точке, onHealed сохраняет
logThrottle, onBattleFinished обновляет статус/лог. onStepCompleted выполняет прежний
секундный diagnostic sample и только затем уменьшает logThrottle. Collector,
wall timestamps и browser download не попали в Core. Behavior/Combat counters
сохранили свои прежние callback-точки; attackStops подключён через onAttackStop.

Wall-clock frame/requestAnimationFrame, pause, speed, accumulator, last и uiClock
остались во внешнем коде приложения; отдельный новый runner не вводился. FixedStep
и условие while исходные. Core не читает системное время, не определяет speed,
не навязывает dt и не останавливает оставшиеся вызовы finished batch. Прежний
результат при отсутствии обеих живых сторон (red) также сохранён.

Проверки:

- `npm run typecheck` — PASS.
- `npm run build` — PASS; прежнее предупреждение chunk >500 kB.
- `npm run test:simulation` — PASS: 300 настоящих production Core steps без main,
  независимые контексты/конфигурации/definitions/Maps/Sets, reset и повторные reset,
  прежние Spatial/Perception/Navigation проверки. AST-извлечение боевых функций из
  main и заглушки эффектов приложения из этой проверки удалены.
- `node scripts/simulation/checkCoreSequence.mjs` — PASS: точная последовательность
  tactical/groups/unit turns, смерть до следующего бойца, пропуск погибшего,
  немедленный re-decide, damage/push/death, Separation/bounds/winner/observer;
  periodic decisions и nextThinkAt, произвольный переданный dt, legacy finished batch.
  С observer и без observer итоговое игровое состояние точно совпало.
- Core и все транзитивные типы компилируются с lib ES2022/types=[] без DOM/Three.
  Headless VM не предоставляет DOM/WebGL, запрещает внешние imports и чтение Date;
  main не загружается. Нет React/RAF/renderer/system-time зависимостей Core.
- Синтаксис новых/изменённых .mjs и diff — PASS.
- `npm run regression` — PASS: пять последовательных боёв, все 5325 пошаговых
  состояний/маршрутов/routeIndex/task/direct keys/решений/событий/counters совпали
  с baseline `18e6252fce01cd1f286606a1f1eaa2e49de9342d` точно, без допусков.
  Совпали порядок Spatial/Perception, полные группы/память, reset runtime caches,
  frame clocks и все сохранённые JSON. Первых расхождений не обнаружено.
  Каждый бой: 1065 шагов / 799 frames / 53.24999999999911 с / blue:red 15:0 /
  2025 атак / 185 убийств / 119 лечений / 327 отталкиваний.

Оставшиеся ограничения: диагностический tracker и attackFlash пока остаются
существующими полями UnitState; Core обновляет tracker в исходных точках, сам
collector остаётся снаружи. Внешний runner и renderer пока собраны в main,
отдельных integration/renderer lifecycle-модулей этот этап не создаёт.
UI/браузер/GPU/FPS не проверялись. Fixture/baseline/config/package/lockfile не менялись.
Этап 5.7 завершён; следующий этап не начат.


## Этап 6 — полная организация архитектуры

Дата завершения: 10 декабря 2026 г. **ЭТАП 6 ЗАВЕРШЁН.**

### Сверка исходного состояния и принятая карта работ

Перед переносом изучены ARCHITECTURE_PLAN, история MIGRATION_PROGRESS, весь текущий
набор моделей/систем, импорты и регрессионные стенды. Рабочее дерево в начале задачи
не содержало изменений. Фактическое состояние соответствует отчёту 5.7:
production simulationStep/tacticalTick/updateUnitStep и системы уже выделены;
UnitState/GroupState/UnitDefinition используются в единственном экземпляре модели;
collector, renderer wiring, DOM и frame оставались в main. Tracker и attackFlash
действительно ещё находились в UnitState. Завершённые этапы не переоткрывались.

В исходном ARCHITECTURE_PLAN описание монолитного main и отсутствия Git/harness —
исторический аудит до миграции, а не фактическое состояние после 5.7. В исходном
README регрессионного стенда раздел этапа 4 также описывает прежнее AST-извлечение;
после 5.7 test:simulation уже вызывает production Core. Эти исторические сведения
не использовались как основание повторно выделять завершённые системы.

Карта переноса: сначала общие math/types и core lifecycle; затем плоские домены
simulation вместо промежуточного systems; далее каталог/наборы поведения Shieldwall
и данные setup; затем collector/serializer, browser export и внешний runner;
наконец существующие DOM projections/debug adapter и composition root.
Новых игровых механик, зависимостей и параллельных моделей не введено.

### Фактическая структура src

```text
src/
├── app/
│   ├── startApplication.ts
│   └── style.css
├── core/
│   ├── math/
│   │   ├── clamp.ts
│   │   └── distanceXZ.ts
│   └── types/
│       ├── positionXZ.ts
│       └── readOnly.ts
├── data/
│   ├── armySetup.ts
│   ├── battleConfiguration.ts
│   └── unitDefinitions.ts
├── diagnostics/
│   ├── createClassDiagnostics.ts
│   ├── createDiagnosticCollector.ts
│   ├── diagnosticTypes.ts
│   └── serializeDiagnostics.ts
├── game/
│   ├── balance/
│   │   └── defaultSimulationConfig.ts
│   └── units/
│       ├── behaviorDefinitions.ts
│       └── unitKind.ts
├── integration/
│   ├── downloadDiagnostics.ts
│   └── simulationRunner.ts
├── rendering/
│   ├── createDebugView.ts
│   ├── createUnitVisual.ts
│   ├── disposeUnitVisual.ts
│   ├── unitVisualDefinition.ts
│   ├── unitVisualDefinitions.ts
│   └── unitVisualState.ts
├── simulation/
│   ├── behavior/
│   │   ├── behaviorDefinition.ts
│   │   ├── canFollowLastKnown.ts
│   │   ├── decide.ts
│   │   ├── resolveMovementTarget.ts
│   │   ├── targetApproachPoint.ts
│   │   ├── targetMemory.ts
│   │   └── targetSelection.ts
│   ├── combat/
│   │   ├── applyDamage.ts
│   │   ├── applyKnockback.ts
│   │   ├── markDead.ts
│   │   ├── tryAttack.ts
│   │   └── tryHeal.ts
│   ├── core/
│   │   ├── createSimulation.ts
│   │   ├── resetSimulation.ts
│   │   ├── simulationContext.ts
│   │   ├── simulationStep.ts
│   │   ├── tacticalTick.ts
│   │   └── updateUnitStep.ts
│   ├── definitions/
│   │   └── unitDefinition.ts
│   ├── entities/
│   │   ├── groups/
│   │   │   └── groupState.ts
│   │   └── units/
│   │       ├── createUnitState.ts
│   │       ├── unitState.ts
│   │       └── unitTypes.ts
│   ├── formation/
│   │   ├── createFormationOffset.ts
│   │   ├── formationSlot.ts
│   │   ├── groupBoundsNear.ts
│   │   ├── groupSlot.ts
│   │   ├── updateBattleGroups.ts
│   │   ├── updateGroupBounds.ts
│   │   └── withinFormationLeash.ts
│   ├── movement/
│   │   ├── navigation/
│   │   │   ├── approachPoint.ts
│   │   │   ├── findPath.ts
│   │   │   ├── occupiedPenalty.ts
│   │   │   ├── planMovementRoute.ts
│   │   │   ├── rebuildOccupancyCosts.ts
│   │   │   └── routePlanningResult.ts
│   │   ├── followFormationSlot.ts
│   │   ├── followRoute.ts
│   │   └── separate.ts
│   ├── observation/
│   │   ├── behaviorObserver.ts
│   │   ├── combatObserver.ts
│   │   ├── simulationObserver.ts
│   │   ├── simulationView.ts
│   │   └── unitDiagnosticState.ts
│   ├── perception/
│   │   └── collectVisible.ts
│   ├── setup/
│   │   ├── armySetup.ts
│   │   └── createArmyState.ts
│   └── world/
│       ├── hex/
│       │   └── hex.ts
│       ├── spatial/
│       │   ├── buildSpatialIndex.ts
│       │   ├── querySpatial.ts
│       │   └── spatialKey.ts
│       └── worldConfiguration.ts
├── ui/
│   ├── updateInspect.ts
│   └── updateUI.ts
└── main.ts
```

Каталоги factions/abilities/talents/formations/campaigns в game не создавались:
соответствующих самостоятельных runtime-систем пока нет. Side — две технические
стороны blue/red, не новая модель фракций. Нет пустых модулей, barrel-реэкспортов
или второго дерева старой реализации.

### Владельцы моделей, данных и состояния

| Сущность | Единственный владелец / контракт |
|---|---|
| Clamp, евклидово расстояние x/z | core/math; точные прежние выражения |
| PositionXZ, рекурсивный ReadOnly | core/types; общие координаты и граница чтения |
| SimulationContext/SimulationConfig, create/reset/step | simulation/core; экземпляр боя и порядок исполнения |
| UnitState/createUnitState, GroupState | simulation/entities; без mesh/bar/цветов/DOM |
| UnitDefinition | simulation/definitions; прежняя модель Def с теми же боевыми полями |
| Конкретные hp/dmg/speed/range/rate/radius/vision/heal/push | data/unitDefinitions; только пять действующих runtime-классов |
| Конкретный Shieldwall Kind | game/units/unitKind: keyof реального каталога; не отдельная модель юнита |
| Simulation Kind | Открытый строковый ключ определения; движок не импортирует каталог Shieldwall |
| Side | simulation/entities/units/unitTypes; существующий двухсторонний протокол blue/red |
| BehaviorDefinition/BehaviorRule | simulation/behavior; контракт упорядоченной композиции |
| Наборы rules/targeting/support/formationLeash по классам | game/units/behaviorDefinitions; передаются в конфигурации |
| Сборка defaultSimulationConfig | game/balance; связывает data с контрактами Simulation |
| Размеры мира, fixedStep, размеры spatial cells | data/battleConfiguration; значения не изменены |
| Исходный порядок состава, 5 колонок, origins ±23, spacing .82/1.28 | data/armySetup; simulation/setup исполняет переданную конфигурацию |
| Hex/arena geometry contract | simulation/world/worldConfiguration; Hex больше не зависит от полного context |
| Карты spatial/occupancy, units/groups/lookup, IDs и время боя | Каждый SimulationContext; прежний порядок и lifecycle |
| SimulationObserver/BehaviorObserver/CombatObserver | simulation/observation; синхронные уведомления без collector |
| SimulationView/ObservedUnit | simulation/observation; рекурсивные read-only типы тех же объектов, без копий состояния |
| UnitDiagnosticState | simulation/observation; совместимая история наблюдения в UnitState, ограничение ниже |
| Counters/classes/samples, previousPositions, sampleAt, startedAt | diagnostics/createDiagnosticCollector; отдельное состояние каждого collector |
| JSON 0.6.0 / report | diagnostics/serializeDiagnostics и diagnosticTypes |
| Blob/URL/скачивание | integration/downloadDiagnostics; форматирование JSON не попадает в Core |
| Pause/speed/last/accumulator и fixed-step batch | integration/simulationRunner; now приходит от приложения |
| UI clock, selection, application reset, RAF, эффекты onDeath/onHealed/finished | app/startApplication; composition root существующего приложения |
| HTML HUD/inspector | ui/updateUI и ui/updateInspect; существующая разметка сохранена |
| UnitVisualDefinition/catalog/state/create/dispose | rendering; независимые визуальные определения и GPU-ресурсы |
| Debug geometry/materials/group | rendering/createDebugView; старый адаптер с владением создаваемыми ресурсами |
| Стили | app/style.css; подключаются приложением |

Конфигурация требует согласованного каталога: каждому создаваемому kind должны
соответствовать UnitDefinition и BehaviorDefinition. Это прежний инвариант создания
бойцов; index assertions выражают его без добавления условий в hot path. Состав
Shieldwall дополнительно типизирован ключами фактического data-каталога.
Reset копирует определения, каждый behavior/rules array, armySetup/kinds и arena:
два контекста не делят изменяемые конфигурации. Общие rule templates внутри game
не становятся общим изменяемым runtime-состоянием.

### Карта зависимостей

```text
main → app
app → game → data → simulation contracts
app → integration → simulation
app → diagnostics → simulation/observation + core
app → rendering → simulation read-only view/contracts
app → ui → simulation read-only view
simulation/core → behavior/perception/movement/combat/formation/setup/world/entities
simulation → core/math + core/types
core → только core
```

Файловых циклов нет, включая type-only импорты. Simulation не импортирует game,
data, diagnostics collector, integration, rendering, ui, CSS, Three.js, React или DOM.
Game и data не импортируют rendering/UI. Visual definitions не импортируются
боевыми определениями. Collector и serializer принимают read-only view; изменение
боевого состояния из диагностики запрещено также типами вложенных Map/Set/массивов.
Observer не возвращает команды и остаётся необязательным.

Порядок шага не менялся: elapsed → tactical spatial/occupancy/decisions → groups →
последовательные unit turns с немедленными damage/push/death/invalidation →
Separation → blocked tracking → group bounds → winner → onStepCompleted.
Collector sample выполняется до уменьшения logThrottle. Счётчики сохраняют прежние
callback-точки. В runner сохранены clamp .1, множитель speed и выполнение остатка
fixed-step batch после finished. Reset не меняет speed/last/logThrottle и сохраняет
occupancy до первого tacticalTick, как baseline.

### Полная карта переносов файлов

Пути ниже относительно корня репозитория. Перенос сопровождается исправлением
прямых импортов; старые forwarding modules не оставлены.

| Исходный путь | Итоговый путь |
|---|---|
| `src/createClassDiagnostics.ts` | `src/diagnostics/createClassDiagnostics.ts` |
| `src/diagnostics/unitDiagnosticState.ts` | `src/simulation/observation/unitDiagnosticState.ts` |
| `src/main.ts` | `src/app/startApplication.ts` |
| `src/simulation/core/simulationObserver.ts` | `src/simulation/observation/simulationObserver.ts` |
| `src/simulation/createSimulation.ts` | `src/simulation/core/createSimulation.ts` |
| `src/simulation/definitions/unitDefinitions.ts` | `src/data/unitDefinitions.ts` |
| `src/simulation/resetSimulation.ts` | `src/simulation/core/resetSimulation.ts` |
| `src/simulation/setup/battleConfiguration.ts` | `src/data/battleConfiguration.ts` |
| `src/simulation/setup/defaultSimulationConfig.ts` | `src/game/balance/defaultSimulationConfig.ts` |
| `src/simulation/simulationContext.ts` | `src/simulation/core/simulationContext.ts` |
| `src/simulation/systems/behavior/behaviorDefinition.ts` | `src/simulation/behavior/behaviorDefinition.ts` |
| `src/simulation/systems/behavior/behaviorDefinitions.ts` | `src/game/units/behaviorDefinitions.ts` |
| `src/simulation/systems/behavior/behaviorObserver.ts` | `src/simulation/observation/behaviorObserver.ts` |
| `src/simulation/systems/behavior/canFollowLastKnown.ts` | `src/simulation/behavior/canFollowLastKnown.ts` |
| `src/simulation/systems/behavior/decide.ts` | `src/simulation/behavior/decide.ts` |
| `src/simulation/systems/behavior/resolveMovementTarget.ts` | `src/simulation/behavior/resolveMovementTarget.ts` |
| `src/simulation/systems/behavior/targetApproachPoint.ts` | `src/simulation/behavior/targetApproachPoint.ts` |
| `src/simulation/systems/behavior/targetMemory.ts` | `src/simulation/behavior/targetMemory.ts` |
| `src/simulation/systems/behavior/targetSelection.ts` | `src/simulation/behavior/targetSelection.ts` |
| `src/simulation/systems/combat/applyDamage.ts` | `src/simulation/combat/applyDamage.ts` |
| `src/simulation/systems/combat/applyKnockback.ts` | `src/simulation/combat/applyKnockback.ts` |
| `src/simulation/systems/combat/combatObserver.ts` | `src/simulation/observation/combatObserver.ts` |
| `src/simulation/systems/combat/markDead.ts` | `src/simulation/combat/markDead.ts` |
| `src/simulation/systems/combat/tryAttack.ts` | `src/simulation/combat/tryAttack.ts` |
| `src/simulation/systems/combat/tryHeal.ts` | `src/simulation/combat/tryHeal.ts` |
| `src/simulation/systems/formation/createFormationOffset.ts` | `src/simulation/formation/createFormationOffset.ts` |
| `src/simulation/systems/formation/formationSlot.ts` | `src/simulation/formation/formationSlot.ts` |
| `src/simulation/systems/formation/groupBoundsNear.ts` | `src/simulation/formation/groupBoundsNear.ts` |
| `src/simulation/systems/formation/groupSlot.ts` | `src/simulation/formation/groupSlot.ts` |
| `src/simulation/systems/formation/updateBattleGroups.ts` | `src/simulation/formation/updateBattleGroups.ts` |
| `src/simulation/systems/formation/updateGroupBounds.ts` | `src/simulation/formation/updateGroupBounds.ts` |
| `src/simulation/systems/formation/withinFormationLeash.ts` | `src/simulation/formation/withinFormationLeash.ts` |
| `src/simulation/systems/movement/clamp.ts` | `src/core/math/clamp.ts` |
| `src/simulation/systems/movement/followFormationSlot.ts` | `src/simulation/movement/followFormationSlot.ts` |
| `src/simulation/systems/movement/followRoute.ts` | `src/simulation/movement/followRoute.ts` |
| `src/simulation/systems/movement/navigation/approachPoint.ts` | `src/simulation/movement/navigation/approachPoint.ts` |
| `src/simulation/systems/movement/navigation/findPath.ts` | `src/simulation/movement/navigation/findPath.ts` |
| `src/simulation/systems/movement/navigation/occupiedPenalty.ts` | `src/simulation/movement/navigation/occupiedPenalty.ts` |
| `src/simulation/systems/movement/navigation/planMovementRoute.ts` | `src/simulation/movement/navigation/planMovementRoute.ts` |
| `src/simulation/systems/movement/navigation/rebuildOccupancyCosts.ts` | `src/simulation/movement/navigation/rebuildOccupancyCosts.ts` |
| `src/simulation/systems/movement/separate.ts` | `src/simulation/movement/separate.ts` |
| `src/simulation/systems/perception/collectVisible.ts` | `src/simulation/perception/collectVisible.ts` |
| `src/style.css` | `src/app/style.css` |

Дополнительное разделение бывшего main:

- Collector/reset/sample/counters → diagnostics/createDiagnosticCollector.ts.
- Типы диагностического JSON → diagnostics/diagnosticTypes.ts.
- Построение report → diagnostics/serializeDiagnostics.ts.
- Browser download → integration/downloadDiagnostics.ts.
- Накопление времени и fixed-step loop → integration/simulationRunner.ts.
- DOM HUD/inspector → ui/updateUI.ts и ui/updateInspect.ts.
- Debug rendering → rendering/createDebugView.ts.
- Корень main.ts теперь только импортирует app/startApplication.

RoutePlanningResult вынесен из исполняемого planner в собственный type contract;
BehaviorObserver больше не зависит от модуля планировщика. WorldConfiguration
разрывает обратную type-зависимость hex → SimulationContext → UnitState → hex.

### Устранённые проблемы и удалённые временные решения

- Удалён промежуточный simulation/systems и все старые пути импортов.
- Concrete defs, default config и исходный состав больше не принадлежат Core.
- Удалён import игрового behaviorDefinitions из Simulation: композиция поступает
  через context.config, без скрытого глобального каталога.
- Удалены проверки имён archer/healer в системах: targeting/support/leash задаёт
  game; tryHeal проверяет наличие лечебной характеристики. Для действующих
  определений это тот же путь исполнения, подтверждённый baseline.
- Удалена зависимость UnitState от diagnostics-домена: тип tracking принадлежит
  observation-контрактам Simulation, collector находится снаружи.
- Удалены collector/schema/browser export/runner/HUD/debug из корневого main.
- Конкретные классы исключены из создания class counters: collector создаёт их
  в порядке ключей переданного каталога, сохраняя прежний JSON для Shieldwall.
- Признак mounted вынесен в UnitVisualDefinition: Kind не определяет horse geometry
  внутри createUnitVisual. Тот же боевой unit допускает разные переданные visual
  definitions без изменения характеристик или создания нового UnitState.
- Диагностические и визуальные потребители используют read-only типы, а не копию
  UnitState/GroupState. GPU-ссылки остаются только в visual Map по ID.
- Старые входные пути не поддерживаются временными re-export адаптерами;
  тесты и instrumentation обновлены на реальные модули.
- При очистке debug geometry освобождается также принадлежащий marker material;
  shared line materials не освобождаются при очистке отдельного рисунка.

### Обоснованные ограничения и оставшиеся временные поля

**UnitState.diagnostic и attackFlash сохранены осознанно.** Проведена оценка
observer-owned Map по ID: collector уже владеет interval history, но per-unit tracker
обновляется в нескольких точках Behavior/Movement/Core, а holdingAttackRange читает
предыдущий переход для attackStops. attackFlash (.16 и пошаговое уменьшение)
определяет attacking/holding_attack_range и последующую историю. Удаление полей
в пользу Map, существующей только при подключённом observer, перестало бы сохранять
полное состояние наблюдений при observer off. Делать observer обязательным,
прятать fallback tracker в глобальную карту или исключать эти поля из точного
сравнения на этом этапе не стали. Для полного удаления нужен отдельно согласованный
протокол переноса всех writes/history с эквивалентной семантикой on/off.

Это явное ограничение модели, а не зависимость Core от collector: tracking не
выбирает цели, не меняет HP/урон/координаты и не управляет боевыми ветвями.
Все его поля и attackFlash продолжают входить в точный пошаговый baseline snapshot;
проверки не ослаблены. Перенос в observer Map сейчас не выдаётся за выполненный.

Две стороны blue/red, пять начальных технических групп по умолчанию, общие
параметры существующих механизмов и исходная политика победителя сохраняются;
не создавались система фракций или абстрактный framework многопользовательских команд.
Числа самих алгоритмов A*/движения/formation/combat не выносились массово ради
косметики; конкретный runtime balance и battle setup имеют единственного владельца.

Scene/camera/environment, picking, listeners и покадровая синхронизация visual Map
пока остаются явно в app/startApplication. Это существующая сборка приложения,
не второй renderer; полноценный renderer lifecycle и новый UI относятся к этапам
7/8. Новый Three.js Renderer, React, R3F, анимации, ECS, Workers и игровые системы
фракций/талантов/кампаний не создавались. Синхронное распространение исключения
из observer сохраняет прежний контракт; новая политика восстановления не вводилась.

### Проверки и результаты

| Команда / проверка | Результат |
|---|---|
| npm run typecheck | PASS |
| npm run build | PASS; прежнее предупреждение Vite chunk >500 kB |
| npm run test:simulation | PASS |
| node scripts/simulation/checkArchitecture.mjs | PASS: 78 TS-модулей, разрешение прямых импортов, границы доменов, нет runtime/type-only циклов |
| node scripts/simulation/checkFormation.mjs | PASS: geometry/slots/leash/contact/memory и локальные baseline comparisons |
| node scripts/simulation/checkCombat.mjs | PASS: точные damage/heal/push/death mutations и порядок событий |
| node scripts/simulation/checkBehavior.mjs | PASS: 19 локальных baseline-сценариев, маршруты/цели/counters |
| node scripts/simulation/checkCoreSequence.mjs | PASS: порядок systems/unit turns, immediate death/invalidation, observer optional, dt и finished batch |
| ES2022 lib/types=[] + headless external-import prohibition | PASS: транзитивная независимость Core от DOM/Three/React |
| Запрет Date в Core sequence VM | PASS: Core не читает wall clock |
| Два SimulationContext, 300 production steps, reset и 5 повторных resets | PASS: нет разделяемых mutable objects/config/Map/Set; occupancy lifecycle сохранён |
| Настоящий collector on/off, 300 steps | PASS: полное состояние совпадает после каждого шага, включая tracker/flash |
| Независимые collectors, reset и сериализация | PASS: export не меняет бой; схема/metadata 0.6.0, интервальные counters и final state сохранены |
| Замена всех пяти class names внешними ключами, 300 steps | PASS: после нормализации только имён units/groups совпадают точно; в Core нет ветвей по именам классов |
| node --check изменённых .mjs | PASS |
| git diff --check и git diff HEAD --check | PASS |
| npm run regression | PASS: 5 последовательных боёв, 5325 точных шагов |

Baseline остаётся `18e6252fce01cd1f286606a1f1eaa2e49de9342d`, его source SHA-256
`0754b5f99b2f2c266d83fc51c43a0d941fc160f52058f5f07d33502ad297ead7`.
Baseline/fixture JSON, package.json, package-lock и зависимости не менялись.
Harness меняет только in-memory instrumentation: разрешает новый entry module,
читает counters/runner из их владельцев и наблюдает настоящий step внутри runner.
Snapshot keys/поля/точность и остановка на первом расхождении сохранены.

| Бой | Шагов | Frames | Точное время, с | Победитель / blue:red | Атак | Убийств | Лечений | Толчков |
|---|---:|---:|---:|---|---:|---:|---:|---:|
| 1 | 1065 | 799 | 53.24999999999911 | blue / 15:0 | 2025 | 185 | 119 | 327 |
| 2 | 1065 | 799 | 53.24999999999911 | blue / 15:0 | 2025 | 185 | 119 | 327 |
| 3 | 1065 | 799 | 53.24999999999911 | blue / 15:0 | 2025 | 185 | 119 | 327 |
| 4 | 1065 | 799 | 53.24999999999911 | blue / 15:0 | 2025 | 185 | 119 | 327 |
| 5 | 1065 | 799 | 53.24999999999911 | blue / 15:0 | 2025 | 185 | 119 | 327 |

Для каждого боя точно совпали reset/runtime caches и initialState, каждый полный
пошаговый UnitState (включая routes/routeIndex/task/direct keys/HP/цели/таймеры/
tracker), все GroupState/память, порядок spatial queries/perception/decide/path,
события, counters, frame clocks/accumulator, 53 samples и finalState.
Общие counters каждого боя: decisions 6326, pathRequests 4300, pathFailures 0,
attacks 2025, kills 185, pushes 327, heals 119, targetInvalidations 1114.
Хвост последнего интервала: decisions 9, pathRequests 6, attacks 2, kills 1;
остальные tail counters равны 0. Итоговые события не потеряны при переносе collector.
Ни допусков, ни фильтрации известных особенностей baseline не добавлено.

Исторические samples округлены, поэтому полные маршруты сверяются с исполняемым
baseline-исходником, а сохранённые JSON — по реально содержащимся полям. Wall-clock
metadata generatedAt/startedAt проверяется как корректная metadata, но не сравнивается
по равенству между запусками. UI/браузер/WebGL/GPU/FPS не проверялись и успешной
сборкой не подтверждаются.

### Изменённые и новые файлы

Полный список существующих итоговых файлов, затронутых этапом (удалённые исходные
пути перечислены в карте переносов выше):

```text
docs/architecture/ARCHITECTURE_PLAN.md
docs/architecture/MIGRATION_PROGRESS.md
scripts/regression/README.md
scripts/regression/contextObservation.mjs
scripts/regression/createBattleVm.mjs
scripts/simulation/checkArchitecture.mjs
scripts/simulation/checkBehavior.mjs
scripts/simulation/checkCombat.mjs
scripts/simulation/checkContextIndependence.mjs
scripts/simulation/checkCoreSequence.mjs
scripts/simulation/checkFormation.mjs
scripts/simulation/checkNavigation.mjs
src/app/startApplication.ts
src/app/style.css
src/core/math/clamp.ts
src/core/math/distanceXZ.ts
src/core/types/positionXZ.ts
src/core/types/readOnly.ts
src/data/armySetup.ts
src/data/battleConfiguration.ts
src/data/unitDefinitions.ts
src/diagnostics/createClassDiagnostics.ts
src/diagnostics/createDiagnosticCollector.ts
src/diagnostics/diagnosticTypes.ts
src/diagnostics/serializeDiagnostics.ts
src/game/balance/defaultSimulationConfig.ts
src/game/units/behaviorDefinitions.ts
src/game/units/unitKind.ts
src/integration/downloadDiagnostics.ts
src/integration/simulationRunner.ts
src/main.ts
src/rendering/createDebugView.ts
src/rendering/createUnitVisual.ts
src/rendering/unitVisualDefinition.ts
src/rendering/unitVisualDefinitions.ts
src/simulation/behavior/behaviorDefinition.ts
src/simulation/behavior/canFollowLastKnown.ts
src/simulation/behavior/decide.ts
src/simulation/behavior/resolveMovementTarget.ts
src/simulation/behavior/targetApproachPoint.ts
src/simulation/behavior/targetMemory.ts
src/simulation/behavior/targetSelection.ts
src/simulation/combat/applyDamage.ts
src/simulation/combat/applyKnockback.ts
src/simulation/combat/markDead.ts
src/simulation/combat/tryAttack.ts
src/simulation/combat/tryHeal.ts
src/simulation/core/createSimulation.ts
src/simulation/core/resetSimulation.ts
src/simulation/core/simulationContext.ts
src/simulation/core/simulationStep.ts
src/simulation/core/tacticalTick.ts
src/simulation/core/updateUnitStep.ts
src/simulation/entities/groups/groupState.ts
src/simulation/entities/units/unitState.ts
src/simulation/entities/units/unitTypes.ts
src/simulation/formation/createFormationOffset.ts
src/simulation/formation/formationSlot.ts
src/simulation/formation/groupBoundsNear.ts
src/simulation/formation/groupSlot.ts
src/simulation/formation/updateBattleGroups.ts
src/simulation/formation/updateGroupBounds.ts
src/simulation/formation/withinFormationLeash.ts
src/simulation/movement/followFormationSlot.ts
src/simulation/movement/followRoute.ts
src/simulation/movement/navigation/approachPoint.ts
src/simulation/movement/navigation/findPath.ts
src/simulation/movement/navigation/occupiedPenalty.ts
src/simulation/movement/navigation/planMovementRoute.ts
src/simulation/movement/navigation/rebuildOccupancyCosts.ts
src/simulation/movement/navigation/routePlanningResult.ts
src/simulation/movement/separate.ts
src/simulation/observation/behaviorObserver.ts
src/simulation/observation/combatObserver.ts
src/simulation/observation/simulationObserver.ts
src/simulation/observation/simulationView.ts
src/simulation/observation/unitDiagnosticState.ts
src/simulation/perception/collectVisible.ts
src/simulation/setup/armySetup.ts
src/simulation/setup/createArmyState.ts
src/simulation/world/hex/hex.ts
src/simulation/world/spatial/buildSpatialIndex.ts
src/simulation/world/spatial/querySpatial.ts
src/simulation/world/worldConfiguration.ts
src/ui/updateInspect.ts
src/ui/updateUI.ts
```

Новые самостоятельные контракты/модули: core/math/distanceXZ, core/types/positionXZ
и readOnly, data/armySetup, game/units/unitKind, simulation/setup/armySetup,
world/worldConfiguration, navigation/routePlanningResult, observation/simulationView,
collector/types/serializer, integration runner/download, rendering debug adapter,
ui projections и scripts/simulation/checkArchitecture. Остальные файлы — переносы,
связанные импорты и изменения существующих контрактов, без параллельной реализации.

Все критерии этапа 6 выполнены с явно сохранённым совместимым per-unit diagnostic
tracking, разрешённым условиями этапа. Этапы 7 и 8 не начаты.

## Этап 7 — самостоятельный Three.js Renderer

Дата: 10 декабря 2026 г. **ЭТАП 7 ЗАВЕРШЁН.** Этап 8 не начинался.

### Результат и состав изменений

Графика полностью вынесена из app/startApplication в самостоятельный Renderer.
Итоговое дерево, контракты и владельцы подробно описаны в
[разделе 16 архитектуры](ARCHITECTURE_PLAN.md#16-фактическая-архитектура-после-этапа-7).
Rendering содержит core, scene, units, groups, animation, controls, debug, resources;
пустые effects/lighting/lifecycle wrappers не создавались.

Пять прежних unit-модулей перенесены из rendering/ в rendering/units и дополнены.
createDebugView заменён debug/debugRenderer; прежние реализации удалены.
Созданы core/{createBattleRenderer,rendererTypes,simulationRenderView,renderLoop},
scene/{createBattleScene,createBattlefield}, units/unitRenderer,
groups/groupRenderer, animation/animationController, controls/{cameraController,picking},
resources/resourceManager и integration/createSimulationRenderView. App теперь только
связывает системы, UI и отдельный runner RAF; добавлен Vite HMR cleanup.

Публичный API: start/stop/resize/reset/setDebug/setCameraMode/setSelectedUnit/
setSimulationView/getMetrics/dispose. Внутренние Scene, camera, meshes и WebGLRenderer
не выходят в App. onUnitSelect получает unitId|null. SimulationRenderView — живые
read-only units/unitById/battleGroups/elapsed/world config без покадрового копирования
контекста и без mutation API. UnitState/GroupState и все файлы Simulation/Game/Data
остались неизменны.

UnitRenderer хранит Map по существующему ID; обновляет позиции, ориентацию,
процедурные состояния и HP bars, освобождает удалённые visuals. VisualDefinition
владеет радиусом модели, масштабом/смещением и цветом; боевой radius не используется
для построения модели. Resolver позволяет менять visual одного Kind без изменения
HP, скорости, cooldown, targetId, маршрута и других полей. AnimationController
производит idle/movement/attack/hit/knockback/death/healing из существующего состояния,
не вызывает боевых операций. GroupRenderer показывает bounds/anchor/direction;
DebugRenderer — slots, route/endpoint, target и visible hexes. Диагностический
collector продолжает работу при выключенных overlays; JSON не менялся.

Reference-counted ResourceManager и scopes явно владеют общими geometry/materials,
индивидуальными HP materials, debug ресурсами, текстурами/targets. Удаление unit
освобождает его scope; reset очищает карту/animation/debug/selection, общие ресурсы
живут до последнего пользователя. Scene owner освобождает окружение, shadow targets,
WebGLRenderer/context и canvas. Camera listeners, resize observer/window listener и
render RAF имеют единый cleanup. Runner остаётся отдельным и не вызывается Renderer.

### Реальный браузерный и GPU-прогон

Использован локальный Playwright с настоящим Google Chrome 158.0.8127.109,
headless, WebGL 2.0, ANGLE Metal Renderer Apple M4; 1440×1000, DPR 1.
Встроенный Browser runtime не был доступен; Playwright найден в локальном npm cache,
зависимости/lockfile игры не менялись. Vite запускался локально. WebGLRenderer/DOM/
RAF/Simulation не заменялись заглушками. Тестовые exports и счётчики вводятся только
перехватом ответов в тесте, production globals для тестирования отсутствуют.

Артефакты: [полный JSON](stage7/browser-report.json),
[200 юнитов](stage7/200-units.png), [группы/debug](stage7/200-units-debug.png),
[бой, HP, цели и маршруты](stage7/combat.png).

Все 16 сценариев — PASS:

- Создание реального WebGLRenderer, поле, 200 visuals и 200 живых units.
- Pause: elapsed неизменен, render frames продолжаются.
- Повторный start даёт один render RAF; stop/start не останавливает runner.
- Picking передаёт ID; пустой клик отменяет выбор; drag не выбирает бойца.
- Drag/zoom/overview камеры работают; resize синхронизирует canvas с контейнером.
- Debug/группы/slots/маршруты/hexes/target отображаются; overlays выключаются.
- 10 последовательных reset: 200 visuals, прежние GPU/CPU counts, прежнее число
  renderer listeners, ровно два независимых RAF; selection очищен.
- Picking после повторных reset работает с новыми visuals.
- ×1/×2/×4: за окна ~2 wall seconds elapsed растёт соответственно на 2/4/8 секунд,
  renderer сохраняет около 60 FPS и отдельный RAF.
- Движение, HP, смерть/завершение боя отображаются; диагностический JSON скачивается.
- Источник view заменяется на пустой и восстанавливается без изменения Simulation.
- Повторный dispose удаляет canvas, renderer listeners/RAF и все owned ресурсы;
  GPU geometries/textures = 0; start/reset после dispose не создают ресурсов.
- Dispose App завершает оставшийся runner RAF; ошибок страницы/console.error нет.

Первый прогон выявил ошибку измерителя listeners: в общий счётчик попадал обработчик
инфраструктуры браузерного теста. Счётчик ограничен регистрациями из Rendering;
последующие прогоны прошли. Это была ошибка стенда, а не скрытая утечка Renderer.

### Производительность при 200 units

Значения последнего прогона; draw calls — последний реальный кадр окна с учётом
проходов Three.js. Во время боёв число живых меняется, поэтому поздний ×4/debug
нельзя сравнивать с ранним ×1 как одинаковую сцену. Для сравнения debug приведены
две неподвижные сцены с 200 живыми и выбранным бойцом.

| Сценарий | FPS | Calls | Owned geometry | Materials | GPU geometry | Unit sync, мс/кадр | Debug, мс/redraw | Изменений HP bar за окно |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Pause, debug off | 59.998 | 1018 | 22 | 219 | 18 | .102 | 0 | 0 |
| Pause, debug on | 60.000 | 1247 | 23 | 219 | 23 | .075 | .600 | 0 |
| Running ×1 | 60.010 | 1026 | 22 | 219 | 18 | .090 | 0 | 0 |
| Running ×2 | 60.000 | 1026 | 22 | 219 | 18 | .072 | 0 | 0 |
| Running ×4 | 60.000 | 1073 | 22 | 219 | 18 | .077 | 0 | 365 |
| Running ×4, debug | 60.004 | 771 | 25 | 219 | 25 | .070 | .600 | 806 |

GPU textures = 3 во всех окнах (внутренние shadow resources). На паузе HP bars не
переписываются каждый кадр. Unit sync включает анимации, позиции и HP updates;
это CPU-время, а не GPU timing. Debug перестраивается максимум 5 раз/с.
После десяти reset counts совпали с исходными, после dispose owned geometry/materials/
textures/targets/scopes и GPU geometry/textures равны нулю. Проверен ограниченный
lifecycle, а не доказано отсутствие любых возможных утечек при произвольном использовании.
Instancing/батчинг не внедрялись; измерение не показало необходимости усложнять picking.

### Технические проверки и точная регрессия

- npm run typecheck — PASS.
- npm run build — PASS; прежнее предупреждение chunk >500 kB.
- npm run test:simulation — PASS.
- npm run test:rendering — PASS: типовой read-only контракт; reference counts;
  geometry/material/texture/render target dispose; 200 visuals; 300-step exact
  renderer-on/off; coordinates/HP; model swap; removal; 10 resets; семь animation
  states; повторные start/stop/restart/dispose RAF.
- npm run test:rendering:browser — PASS, 16 реальных WebGL-сценариев.
- checkArchitecture/checkCombat/checkBehavior/checkFormation/checkCoreSequence — PASS.
- npm run regression — PASS; baseline и historical fixtures неизменны, без допусков.

| Бой | Шагов | Frames | Точный elapsed, с | Blue:red | Атак | Убийств | Лечений | Толчков |
|---|---:|---:|---:|---|---:|---:|---:|---:|
| 1 | 1065 | 799 | 53.24999999999911 | 15:0 | 2025 | 185 | 119 | 327 |
| 2 | 1065 | 799 | 53.24999999999911 | 15:0 | 2025 | 185 | 119 | 327 |
| 3 | 1065 | 799 | 53.24999999999911 | 15:0 | 2025 | 185 | 119 | 327 |
| 4 | 1065 | 799 | 53.24999999999911 | 15:0 | 2025 | 185 | 119 | 327 |
| 5 | 1065 | 799 | 53.24999999999911 | 15:0 | 2025 | 185 | 119 | 327 |

Все 5325 полноточных состояний, маршруты, цели, HP, группы, события, решения,
counters и сохранённые JSON sections совпали. Regression VM адаптирован к новому
composition root, HMR и location каталога visual definitions. Визуальные проверки
старой карты mesh вынесены в самостоятельный rendering suite: battle assertions,
baseline source digest и протокол 60 Гц/×4 не ослаблены.

### Ограничения и завершение

Процедурные модели без skeletal/asset pipeline; transient hit/heal могут объединяться
между кадрами. Group picking не добавлялся (в прототипе его не было). Общие стандартные
текстуры поддержаны scope/trackTree; будущие custom uniform assets требуют явного own.
FPS получен на одном M4/Chrome, в коротких ~2-секундных окнах, без long-running soak,
других GPU/браузеров и без оценки максимального FPS сверх частоты RAF.
Эти ограничения не являются невыполненными требованиями текущего этапа.

Все критерии этапа 7 выполнены: самостоятельный Renderer, сохранённый Core, scene/unit/
group/animation/camera/picking/debug, GPU ownership/lifecycle, независимые loops,
reset/start/stop/dispose, реальный WebGL с 200 units, измеренные FPS/calls,
точная регрессия, обновлённые документы. **ЭТАП 7 ЗАВЕРШЁН.**

## Этап 8 — React application и final integration

10 декабря 2026 г. Прежний DOM bootstrap заменён React App с effect-owned
BattleSession. Единственный composition root находится в integration. Перенесены
controls, HUD, unit inspector и battle log; добавлен требуемый group inspector
на существующих данных групп. Runner, Renderer и React имеют независимые циклы;
Store отдаёт стабильные detached snapshots через useSyncExternalStore примерно 5 Гц.
Simulation Core, баланс, baseline и исторические fixtures не изменены.

Публичные контракты, lifecycle/StrictMode, UI/Renderer selection, адаптивная камера,
результаты технических и браузерных проверок, FPS/React/GPU measurements, точные
результаты пяти боёв, список файлов и ограничения собраны в
[итоговом отчёте этапа 8](stage8/REPORT.md).

Сохранены [браузерный JSON](stage8/browser-report.json),
[200 бойцов](stage8/200-units.png), [debug](stage8/200-units-debug.png),
[бой](stage8/combat.png), [390 px](stage8/viewport-390.png),
[900 px](stage8/viewport-900.png). Запуск проверок описан в
[scripts/integration/README.md](../../scripts/integration/README.md).

История этапов 1–7 не пересматривается; новые игровые механики не начинались.

Итог: обязательные технические проверки PASS; 23 реальных браузерных сценария PASS;
10 reset и StrictMode/unmount/remount с GPU cleanup PASS; 5325 пошаговых сравнений
пяти боёв совпали с baseline точно. **ЭТАП 8 ЗАВЕРШЁН.**
