# Shieldwall: карта текущей реализации

Дата аудита: 10 декабря 2026 года. Исследуемый HEAD: `5dcff717c24bd8879cf278919102a648ebcefffa`, пакет `shieldwall-battle-prototype@0.6.0`.

## Вывод о готовности

Готова техническая основа автоматического боя: независимая симуляция, пять классов, конфигурируемые параметры и поведение, навигация, групповые построения, бой, процедурная визуализация и React-интерфейс наблюдения. Игрового цикла «получить воинов → развить постоянную армию → пройти кампанию → сохранить прогресс» пока нет. Миграцию не требуется повторять: следующий слой должен использовать существующие модули и расширять только недостающие контракты.

Исследование основано на текущем `src`, существующих проверках, `package.json`, `docs/GAME_MECHANICS.md` и `docs/UNITS.md`. Последние два файла фиксируют дизайн, а не runtime-реализацию. Наличие чисел, редкостей или фракций в Markdown не означает их загрузку игрой. Статусы систем приведены в [02_GAMEPLAY_GAP_ANALYSIS.md](02_GAMEPLAY_GAP_ANALYSIS.md), способы повторного использования — в [03_REUSE_OPPORTUNITIES.md](03_REUSE_OPPORTUNITIES.md), порядок разработки — в [04_IMPLEMENTATION_ROADMAP.md](04_IMPLEMENTATION_ROADMAP.md).

## 1. Слои и зависимости

| Слой | Фактическая ответственность и основные файлы |
|---|---|
| `src/core` | Чистые `clamp`, `distanceXZ`, `PositionXZ`, глубокий тип `ReadOnly`. Не игровой движок и не хранилище прогресса. |
| `src/data` | `unitDefinitions.ts`, `armySetup.ts`, `battleConfiguration.ts`: текущие параметры пяти классов, повторяемый состав, геометрия мира и частоты. |
| `src/game` | `units/unitKind.ts`: тип ключей игрового каталога; `behaviorDefinitions.ts`: политики классов; `balance/defaultSimulationConfig.ts`: сборка дефолтных настроек. Моделей фракции, героя, талантов, кампании здесь нет. |
| `src/simulation` | Чистое изменяемое состояние боя, создание/сброс, тактические решения, движение, formation, combat, наблюдение. Зависимости только от `simulation` и `core`. |
| `src/diagnostics` | Collector, интервальные счётчики, снимки и сериализация диагностического JSON 0.6.0. |
| `src/rendering` | Three.js scene, unit/group/debug renderers, камера, picking, анимации, resource manager, собственный RAF. Читает наблюдаемое состояние, не управляет боем. |
| `src/integration` | `createBattleSession`: composition root; runner, store, UI snapshot и render adapter; скачивание диагностики. |
| `src/ui` | Компоненты боевого диагностического экрана, работающие через `BattleSession` и `BattleSnapshot`. |
| `src/app` | React entry с `StrictMode`, создание/старт/dispose сессии в эффекте, контейнер сцены и CSS. |

Поток зависимостей: `App → createBattleSession → Simulation + Diagnostics + Renderer + Store`; `UI → session contracts`; `useSyncExternalStore → detached BattleSnapshot`; `Renderer → live read-only view`. `scripts/simulation/checkArchitecture.mjs` проверяет прямые импорты, границы и циклы, включая type-only. В текущем прогоне проверены 103 TS/TSX-модуля, циклов и нарушений проверяемых границ нет.

Зависимости из `package.json`: React/React DOM `^19.2.1`, Three `^0.187.0`; TypeScript `^5.8.3`, Vite `^6.3.5`, пакеты типов. Это диапазоны manifest; фактический Vite в сборке — 6.4.6. React Three Fiber, игровой backend, роутер и отдельная библиотека сохранений не подключены. TypeScript: `strict`, `noUncheckedIndexedAccess`, ES2022, bundler resolution, JSX react-jsx; основной typecheck охватывает `src`, а специальные harness-проверки отдельно компилируют headless/rendering-контракты.

## 2. Сущности и модели

### Каталог и характеристики

`src/simulation/definitions/unitDefinition.ts` определяет общий контракт: `hp`, `dmg`, `speed`, `range`, `rate`, `radius`, `vision`, опциональные `heal`, `push`. `rate` — секунды между действиями, а не действий в секунду. Данные из `docs/UNITS.md` используют действий/с: прямое копирование чисел неверно.

Текущий каталог `src/data/unitDefinitions.ts`:

| kind | HP | Урон | Скорость | Дальность | Интервал, с | Радиус | Обзор | Дополнительно |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| infantry | 150 | 15 | 2.25 | 1.35 | 0.9 | 0.43 | 10 | — |
| spearman | 112 | 13 | 2.35 | 1.95 | 1 | 0.42 | 11 | push 1.15 |
| cavalry | 180 | 22 | 3.45 | 1.65 | 1.15 | 0.58 | 14 | push 1.45 |
| archer | 88 | 11 | 1.95 | 8.2 | 1.35 | 0.38 | 15 | Поведение standoff |
| healer | 78 | 2 | 2.2 | 1.25 | 1.45 | 0.38 | 10 | heal 18, support |

Это записи данных, а не пять подклассов Unit. `src/game/units/unitKind.ts` выводит закрытое множество ключей каталога, а движковый `src/simulation/entities/units/unitTypes.ts` задаёт `Kind = string`: ядро не привязано к названиям этих пяти классов. `Side = 'blue' | 'red'` — две противоборствующие команды, не две игровые фракции.

Защита, физический/магический урон, пробитие, крит, уклонение, блок, сопротивление отталкиванию и способность с собственным cooldown не представлены. `applyDamage` вычитает `dmg`, без защитной формулы. Единой системы базовых/производных/эффективных характеристик и модификаторов нет. Разные экземпляры одного `kind` получают параметры из одной записи `context.config.unitDefinitions[kind]`.

### Runtime

- `UnitState` (`simulation/entities/units/unitState.ts`): локальный числовой ID, команда, kind, координаты/скорости, импульс отталкивания, группа/offset, `hp/max`, cooldown, цель, маршрут и ключи планирования, момент следующего решения, видимые гексы, память цели, `knocked`, alive, attackFlash и diagnostic. Не содержит постоянный ID воина, factionId, редкость, уровень, таланты, эволюции или список эффектов.
- `GroupState` (`simulation/entities/groups/groupState.ts`): ID, сторона, anchor, AABB, memberIds, engagement/contactRatio/combatUntil. Техническая боевая группа, не постоянный отряд армии игрока.
- `SimulationContext` (`simulation/core/simulationContext.ts`): конфиг, units, unitById, battleGroups, последовательности ID, elapsed/finished/winner, tacticalSpatialIndex и occupancyCosts.
- `SimulationConfig`: словари unit/behavior definitions, ArmySetup, единый armySize, hexSize, fixedStep, arena, размеры spatial/separation cells.
- `ArmySetup` (`simulation/setup/armySetup.ts`): общий список kinds и геометрия размещения обеих сторон. Не хранит индивидуальные составы двух армий.
- `SimulationView` и `SimulationRenderView`: представления существующего runtime; `BattleSnapshot` — отделённая UI-проекция. Это разные границы чтения, а не дублирующие независимые игровые модели.

### Разделение данных

Определения, runtime и визуальные состояния разделены. `resetSimulation` копирует записи unit definitions, behavior/rules и массив kinds в контекст: два боя не делят эти изменяемые объекты. При сбросе создаются обе армии, заново строятся unitById/spatial index. `occupancyCosts` намеренно сохраняется до первого tacticalTick — legacy-семантика, покрытая тестами.

`defaultSimulationConfig` импортирует TypeScript-данные; загрузчика JSON/сети, проверки внешней схемы, content versioning и импорта Game Graph Editor нет. Внешний конфиг поддержан на уровне аргумента `createSimulation(config)`, что подтверждено тестом переименованного каталога. Это не готовая пользовательская загрузка файлов.

Дублирование: радиусы пяти классов повторяются в физическом и визуальном каталогах; нужна согласованность при добавлении контента. В документации отдельные проектные параметры расходятся с прототипом. Модели `Kind` с разной шириной намеренные; DTO/snapshot/visual history имеют собственные обязанности. Создавать иерархию классов для каждой фракции оснований нет.

## 3. Возможности симуляции

| Система | Фактическое поведение и источник |
|---|---|
| Создание боя | `createSimulation → resetSimulation → createArmyState` для blue/red. `data/armySetup.ts`: цикл из 20 kinds, 5 колонок, origins −23/+23, spacing 0.82/1.28. Обе стороны получают один состав и количество. |
| Создание воина | `createUnitState` задаёт HP/max, cooldown и stagger тактических решений по ID. `createArmyState` формирует группы и membership; индексы собираются после создания. Полноценной команды spawn/recruit/restore нет. |
| Время | `simulationStep(context, dt, observer?)`; runner использует fixedStep 1/20 с accumulator, wall delta до 0.1 с. Tactical решения примерно раз в секунду с распределённым временем; пространственные данные обновляются на шагах. |
| Цели | `collectVisible`, `targetSelection`, `decide`, `resolveMovementTarget`: гексовая видимость без LOS, ближайший подходящий враг, удержание живой назначенной цели даже вне видимости, немедленная переоценка невалидной цели. Есть память last-known. |
| Поведение | `BehaviorDefinition`: упорядоченные support-wounded/engage-enemy/investigate-last-known/search, standard/standoff, support и formationLeash. Конечный набор правил, не произвольная система способностей. |
| Движение | `findPath`: A* по гексам с occupancy penalty, stable ties, лимит 900 итераций; `followRoute` и direct fallback, ускорение/торможение; `separate`: четыре прохода мягкого раздвигания живых радиусов и clamp к арене. Нет доказанной гарантии отсутствия застреваний/пересечений при любом размере армии. |
| Построения | `createFormationOffset`, `formationSlot`, `groupSlot`, leash, AABB, `updateBattleGroups`: автоматическое наступление anchor и память контакта. Скорость anchor 1.75 задана в коде; ручных построений/сохранения схемы нет. |
| Атака | `tryAttack`: alive, opposing side, дальность с долей радиуса цели, cooldown; мгновенный урон и attackFlash, затем push/death. Снаряд не участвует в расчёте урона. |
| Лечение | `tryHeal`: союзник, не сам, wounded, нет enemy target, расстояние строго <2.0, cooldown; ограничение max HP. Сила из heal, частота из rate. Радиус лечения отдельно не конфигурируется. |
| Отталкивание | `applyKnockback`: один раз по каждой цели для атакующего через Set knocked, импульс с cap, route цели очищается. Не сбрасываются targetId/cooldown; сопротивления нет. |
| Гибель | `markDead`: hp=0, alive=false, targetId=null. Объект остаётся в units/unitById, не участвует в живом движении/поиске; renderer завершает анимацию смерти. Воскрешения нет. |
| Завершение | `simulationStep`: отсутствие живых на стороне завершает бой; при отсутствии обеих winner='red'. Runner не останавливает уже начатый accumulator batch. Поэтому callback finish может вызываться повторно. Session сглаживает публикацию UI через finishPending, но это не защита будущего начисления наград. |
| События | Синхронный необязательный `SimulationObserver`: решения/маршруты, attack/push/kill/heal, death/healed, finish/step. Нет durable event log, eventId, replay или гарантий exactly-once. `onKill` вызывается до `markDead`; `onHealed` содержит фактическое количество. |
| Эффекты | Уже есть лечение/импульс/краткое attackFlash. Нет реестра эффектов, длительностей, периодических тиков, stacking/refresh, зон и аур. |

Уже можно варьировать численность, параметры существующей схемы, каталог keys и набор существующих behavior rules. Потребуют расширений: индивидуальные effective stats, защита/типы урона, дополнительные способности и эффекты, roster-driven setup, разные противники, ландшафт, долговременный результат и связь с прогрессом. Это расширения существующих систем, не повод заменять их.

## 4. Rendering

`createBattleRenderer` собирает scene, units, selection, groups, debug, picking, camera и renderLoop. Получает live `SimulationRenderView`; writable API симуляции не передаётся. Глубокий read-only обеспечивается TypeScript-контрактом, не runtime-freeze. Renderer имеет start/stop/reset/setSimulationView/dispose и метрики.

Связь визуала с классом: `UnitState.kind → unitVisualDefinitions[kind] → createUnitVisual`. `UnitDefinition` не содержит модель. `getVisualDefinition(unit)` позволяет интеграции выбрать другое визуальное определение без изменения алгоритмов боя, однако текущая `createBattleSession` callback не передаёт.

`UnitVisualDefinition`: color, radius, mounted, scale, heightOffset, необязательный `model: 'procedural'`. Это не рабочий реестр нескольких типов моделей: `createUnitVisual` строит цилиндр, голову, badge, HP bars и опциональную лошадь из box; поле model не выбирает другой builder. GLTF, скелетных клипов, оружейных attachments и загрузчика ассетов нет.

`unitRenderer` хранит visuals по ID, создаёт новые, удаляет исчезнувшие из unitById, обновляет положение и HP bar только при изменении отношения HP/max. При изменении **идентичности объекта** visual definition пересоздаёт visual. Для callback нужны стабильные объекты, иначе rebuild будет каждый кадр. Умерший visual скрывается, но остаётся до reset/removal — это не постоянная утечка, однако длительный бесконечный мир потребует иной политики жизненного цикла.

`animationController` хранит только визуальную историю: idle/movement/attack/hit/knockback/death/healing. Это повороты, покачивание, реакция на HP/скорости/attackFlash, а не авторские анимации. Рендер идёт собственным RAF; при паузе визуальная история может продолжать завершать реакцию. Эффектов способностей, projectile renderer и очереди визуальных событий пока нет; observer и сцена — доступные точки подключения.

Выбор: raycast/picking по живым mesh → callback session → unit/group selection и UI snapshot; отдельное кольцо следует за воином независимо от debug. Group bounds/formation slots/routes/vision/target lines — отладочная графика. Камера поддерживает drag, zoom, режимы free/overview; не все возможности renderer выведены в Session/UI.

`resourceManager` владеет scopes и reference counts общих геометрий/материалов/текстур; scene owner освобождает shadow и WebGL context. Общие ресурсы уже есть, instancing нет. Поле визуально фиксировано 62×38 со стенами; параметры арены движка отдельно. Произвольный battlefield config сейчас не приводит автоматически к соответствующему окружению.

Renderer можно развивать для игры. Готовность к авторским моделям, большим армиям и FPS на целевых устройствах текущий аудит не подтверждает.

## 5. UI и интеграция

Есть один `BattleScreen`, постоянно открытый из `App`; сессия запускается автоматически. Есть пауза, скорости ×1/×2/×4, reset и выбор размера 20/50/100 на сторону, debug, экспорт JSON. Нет выбора фракции, стартовых сундуков, армии, развития, кампаний, сохранений и навигации между игровыми состояниями.

`BattleHud` полезен как основа здоровья/численности/времени/результата. `UnitInspector`, `GroupInspector`, интервальные counters, тактическая справка, debug, export и параметры stress-боя диагностические. `BattleLog` — короткий журнал, максимум 16 сообщений, атаки и лечение throttled; непригоден как источник наград или полная история. Отдельного экрана результатов нет, winner отображается в status.

`App.useEffect` владеет session и cleanup, `createBattleSession` владеет runner/renderer/collector/store. UI не меняет context напрямую: вызывает команды `BattleSession`. Store сохраняет identity snapshot до публикации; `createBattleSnapshot` отделяет вложенные данные; `useBattleSnapshot` использует `useSyncExternalStore`. Во время боя публикации примерно каждые 0.2 с wall time, а также на команды и завершение. Это готовый мост для игрового HUD, но контракт пока разрешает только armySize/reset/speed/pause/selection/debug/export, а не игровые покупки/прокачку.

## 6. Проверки качества

Среда: Node `v24.4.1`, npm `11.17.0`; установленные зависимости, без обновления lockfile. Все команды выполнялись из корня, без изменения исходников и baseline. Отдельного npm script `test`/`test:unit` и стандартного unit runner нет; небольшие доменные сценарии представлены существующими Node assert/VM harness.

| Проверка | Результат текущего запуска |
|---|---|
| `npm run typecheck` | PASS, exit 0. |
| `npm run test:simulation` | PASS, exit 0: spatial/perception/navigation, два независимых context, 300 шагов production core, повторные reset, collector on/off, внешний переименованный каталог. |
| `node scripts/simulation/checkFormation.mjs` | PASS, exit 0: AABB/offset/slot/leash, contact/anchor/memory, локальные сравнения с baseline. |
| `node scripts/simulation/checkCombat.mjs` | PASS, exit 0: damage/heal/push/death, cooldown/range/HP cap и порядок событий. |
| `node scripts/simulation/checkBehavior.mjs` | PASS, exit 0: 19 сценариев целей/памяти/archer/healer/observer. |
| `node scripts/simulation/checkCoreSequence.mjs` | PASS, exit 0: порядок production core, независимость от DOM/Three/wall time, dt и legacy finished batch. |
| `npm run test:integration` | PASS, exit 0: runner/store/snapshots/dispose, 30/60/144 Hz × скорости 1/2/4, ≥300 точных сравнений в каждом из 9 сценариев. |
| `npm run test:architecture` | PASS, exit 0: 103 модуля, границы, разрешение импортов, нет циклов. |
| `npm run test:rendering` | PASS, exit 0: read-only contracts, reference counting, 200 visuals, 300-step renderer on/off equality, замена visual, удаление/picking, 10 reset, анимации, RAF и selection. Без WebGL. |
| `npm run regression` | PASS, exit 0: 5 последовательных боёв по 1065 шагов = 5325 шагов; по 799 кадров, итог blue:red 15:0. Точные состояния/routes/events/JSON и clocks совпали с baseline `18e6252fce01cd1f286606a1f1eaa2e49de9342d`, SHA-256 проверен; baseline и fixtures не обновлялись. |
| `npm run build` | PASS, exit 0: TypeScript + Vite 6.4.6, 108 модулей. JS 780.81 kB / gzip 211.00 kB, CSS 5.28 kB / gzip 1.78 kB. Предупреждение о chunk >500 kB. |

Логи текущих команд сохранены во временных `/tmp/shieldwall-audit-*.log`; результаты сведены здесь, временные файлы не являются частью поставки. Standalone `checkNavigation.mjs` экспортирует проверку, которая уже вызывается `test:simulation`; отдельный запуск не добавляет проверки.

Браузерные `test:integration:browser` и `test:rendering:browser` не запускались: отдельного запроса UI/Playwright нет. Сборка и Node-проверки не подтверждают WebGL shaders, визуальную корректность, FPS или текущую адаптивность. Исторические stage7/stage8-артефакты не считаются текущими результатами; во время аудита обнаружены их внешние удаления из рабочего дерева, которые аудит не изменяет и не восстанавливает.

Зелёная регрессия означает сохранение поведения прототипа, включая известные ограничения, а не соответствие всем правилам дизайн-документа. Найденные расхождения не исправлялись.
