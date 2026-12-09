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
