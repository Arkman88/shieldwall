# Регрессия Shieldwall

Запуск из проекта: `npm run regression` (Node.js 24, зависимости из package-lock).
WebGL, браузер и дополнительные библиотеки не нужны. Git должен содержать
baseline-коммит, указанный в `baseline.json`; при клонировании не терять его историю.

Стенд не копирует боевую реализацию: читает исходные main.ts и
createClassDiagnostics.ts из зафиксированного Git-коммита, проверяет их общий
SHA-256 и исполняет через установленный TypeScript в Node VM. Второй VM исполняет
текущие исходники с разрешением относительных TS-импортов. Каждый VM живёт все
пять боёв; каждый бой запускается оригинальным reset(100), speed=4. Frame получает
монотонные метки с интервалом 1000/60 мс; STEP и аккумулятор исполняет сам исходник.
Вместо переписывания frame/боевых функций подменены только браузерные ресурсы,
WebGLRenderer.render и requestAnimationFrame. Three.js-объекты и MathUtils реальные.

Порядок проверок:

1. InitialState обоих VM точно сравнивается с соответствующим сохранённым JSON.
   Как в старом экспорте, initial lastKnownAt=-Infinity сериализуется в null.
2. После каждого simulationStep сравниваются все поля units без mesh/bar,
   включая полные маршруты, Set видимых гексов/knocked в порядке вставки,
   target/lastKnown, HP/cooldown, позиции/скорости и diagnostic tracking.
   Сравниваются группы, occupancy/buckets, lookup-id-инвариант при reset,
   счётчики и последовательность вызовов decide/findPath с их результатами.
   В пошаговом снимке -Infinity и -0 кодируются отдельно, округления нет.
3. После каждого frame сравниваются точные часы и accumulator. Сохраняется исходное
   правило выполнения оставшихся шагов batch после последнего убийства.
4. Оригинальный downloadDiagnostics исполняется с перехватом Blob: configuration,
   simulation, все samples и finalState обоих VM сравниваются с JSON каждого боя.
   generatedAt/startedAt не сравниваются, поскольку это wall-clock metadata.
5. Tail events, total events, точные elapsed, steps и frames сверяются с audit.
   Сумма samples и tail проверяется отдельно: samples не содержат последний
   неполный интервал. Ожидается 1065 шагов, 799 frames, 53.24999999999911 с,
   blue:red=15:0, attacks=2025, kills=185, heals=119, pushes=327.

Допусков нет. Первое расхождение вызывает ненулевой exit code с номером боя,
шага/кадра/среза и путём поля. Исходники для instrumentation изменяются только
в памяти. Никаких update-baseline флагов и перезаписи эталонных JSON нет.

В исторических JSON отсутствует полный пошаговый trace. Поэтому прямое сравнение
с ними ограничено реально сохранёнными полями; точное сравнение маршрутов и
внутренних состояний на каждом шаге выполняется против исходника из Git baseline,
который обязан сначала совпасть с историческими JSON. Это дополнительная проверка,
а не восстановление отсутствующих исторических данных по догадке.

Стенд подтверждает сохранение сценария 100×100/4×, а не все возможные армии,
FPS, WebGL, внешний вид или отсутствие утечек GPU. Старые известные особенности
(финальные ссылки на погибшую цель, отложенная очистка occupancy, краткая блокировка
Unit 109) не исправляются и не фильтруются. См. сохранённый report.txt.

## SimulationContext (этап 4)

`npm run test:simulation` компилирует контекст с lib ES2022/types=[] без DOM/Three,
создаёт два боя 20×20 и проверяет отсутствие общих изменяемых объектов, включая
вложенные массивы/Map/Set и конфигурации/definitions. Первый бой выполняет 300 шагов,
затем reset и ещё пять reset; второй бой остаётся точно неизменным.
Проверяется воспроизводимость состояния и сохранение occupancy до tactical tick.

Алгоритмы для этой проверки извлекаются AST из текущего main.ts и исполняются без
правки их тел; тест не содержит второй боевой реализации. Пока алгоритмы остаются
в main, стенд предоставляет только порты приложения: бездействующие log/status,
объекты visible для обработки смерти и точное выражение MathUtils.clamp. Загрузка
любых внешних пакетов проверяемыми TS-модулями запрещена. Это проверка изоляции
владения состоянием; самостоятельный production stepSimulation появится позже.

Основной harness читает поля текущего context через адаптацию instrumentation,
а baseline-исходник остаётся неизменным. Пошаговый снимок дополнен порядком unitById;
сразу после reset сравниваются полные runtime-состояния и кэши, до первого tick.

## World / Spatial (этап 5.1)

Пошаговый снимок дополнен последовательностью результатов **каждого** вызова
`querySpatial`: сравниваются упорядоченные ID без сортировки и допусков, в том числе
для временных separation buckets. Вызовы оборачиваются только в памяти обоих VM;
вынесенный production-модуль и baseline на диске не изменяются.

`test:simulation` также компилирует hex/querySpatial без DOM/Three и проверяет
порядок buckets и результатов, дедупликацию ID, идентичность исходных UnitState,
живых при построении, прежнее поведение устаревших buckets, отрицательные координаты,
отсутствие кругового отсечения, явный размер separation cell и пустой индекс.

## Perception (этап 5.2)

`collectVisible(context, unit)` загружается настоящим TS-модулем в headless VM;
он включён в компиляцию с ES2022/types=[] без DOM/Three. В `test:simulation`
отдельный фиксированный сценарий проверяет порядок allies, enemies и visibleHexes,
исходные ссылки на бойцов и Set, фильтрацию самого бойца/погибших/невидимых гексов,
видимость по гексам при vision=0 и отсутствие мутаций вне visibleHexes.

Регрессия дополнительно записывает каждый результат collectVisible сразу при
возврате, до сортировок в decide: ID наблюдателя, упорядоченные allies/enemies и
visibleHexes. Эти записи точно сравниваются с исходным baseline на каждом шаге.
Spatial instrumentation теперь охватывает вызовы и в main, и в вынесенных модулях;
данные наблюдения принадлежат отдельной тестовой VM, production-код не меняется.

## Navigation (этап 5.3)

`test:simulation` загружает настоящие модули Navigation без Three.js/DOM и запускает
`scripts/simulation/checkNavigation.mjs`. Из baseline-коммита через AST извлекается
исходный A* вместе с его hex/occupancy-зависимостями: второй реализации алгоритма
в тесте нет. Сравниваются точные маршруты при равных стоимостях и штрафах,
одинаковый start/goal, недоступная цель и поиск до лимита. Запись порядка чтения
occupancyCosts дополнительно сравнивает работу поиска, включая ограничение 900.

Отдельно проверяются веса/порядок/идентичность occupancy Map, routeTaskKey,
directApproachKey, routeIndex, недоступный маршрут и last_known. Для завершённой
задачи чтение occupancy намеренно запрещается: повторный A* немедленно провалит тест.

В полной регрессии наблюдение findPath охватывает вызов внутри нового планировщика.
Сохраняются прежние события path в их порядке относительно decide; полные маршруты,
routeIndex, routeTaskKey и directApproachKey входят в каждый пошаговый снимок.

## Formation (этап 5.4)

Локальный запуск: `node scripts/simulation/checkFormation.mjs`.
Проверяет AABB, padding, offsets, anchor slots/fallback, leash, контакт всех/части
участников, anchor advance, combat memory, пустые группы и отсутствие живых врагов.
На небольших фиксированных сценариях сравнивает только групповые функции с
исходными функциями baseline, включая последовательные stale bounds и spatial
references. Полные бои и simulationStep не запускаются. Отдельная компиляция
Formation выполняется без DOM/Three; внешние runtime imports запрещены загрузчиком.

Harness test:simulation адаптирован к новым импортам Formation для будущих запусков;
на этапе 5.4 он и полная регрессия пяти боёв не запускались.

## Combat (этап 5.5)

Локальный запуск: `node scripts/simulation/checkCombat.mjs`.
Тест загружает реальные Combat-модули без DOM/Three и извлекает через AST исходные
ветви атаки/лечения из baseline. На небольших сценариях точно сравнивает изменения
состояния и порядок диагностических событий/записей: cooldown, damage, push, death,
лечение и ограничение max HP. Дополнительно проверяет отказы по cooldown/дальности/
живой цели, повторный и совпадающий по координатам толчок, сохранение назначенной
живой цели и route metadata. applyDamage отдельно не вызывает смерть автоматически.

Полные бои и simulationStep в этом тесте не запускаются. test:simulation адаптирован
к импортам Combat и callback-портам диагностики для будущих запусков; на этапе 5.5
полная регрессия пяти боёв и test:simulation не запускались.

## Behavior (этап 5.6)

Локальный запуск: `node scripts/simulation/checkBehavior.mjs`.
На 19 фиксированных сценариях исполняет извлечённые через AST исходные decide и
инвалидацию цели вместе с их реальными baseline-зависимостями; полных боёв нет.
Точно сравниваются состояния/маршруты/ключи/counters, stable ties, удержание цели
вне видимости, смерть/отсутствие/неверная сторона цели, границы last-known,
archer acquisition/destination, приоритет и fallback healer, завершённый grid task.
Проверяется отсутствие пересчёта nextThinkAt и независимость планирования от observer.
Behavior компилируется без DOM/Three, загрузчик запрещает внешние runtime imports.

Регрессионное наблюдение decide адаптировано к импортированному модулю и вложенному
вызову из resolveMovementTarget, с сохранением прежних decision events. test:simulation
также адаптирован к новым модулям/observer. На этапе 5.6 эти полные прогоны не запускались.

## Simulation Core (этап 5.7)

Публичная точка входа: `simulationStep(context, dt, observer?)` из
`src/simulation/core/simulationStep.ts`. Контекст остаётся в прежнем
`src/simulation/simulationContext.ts`; barrel/re-export и второй context не создавались.

`npm run test:simulation` теперь загружает настоящий production Core и выполняет
300 шагов напрямую. Извлечение алгоритмов из main через AST, DOM/visible-заглушки,
порты clamp и динамический stepSource удалены. Контексты, reset, Spatial/Perception/
Navigation проверяются как раньше; lib ES2022/types=[] и запрет внешних imports
охватывают Core со всеми транзитивными системами. main.ts не читается и не исполняется.

Дополнительно: `node scripts/simulation/checkCoreSequence.mjs` наблюдает вызовы
реальных функций без замены алгоритмов. Проверяет время перед tactical, порядок
spatial/occupancy/groups/unit turns, damage/push/death до следующего unit, пропуск
погибшего, немедленную инвалидацию, Separation/bounds/winner/observer, periodic cadence,
необязательность observer, переданный dt и прежнее поведение finished batch.
В VM запрещены внешние imports и чтение Date; DOM/Three/WebGL не предоставляются.

Основной регрессионный стенд наблюдает импортированный simulationStep на границе
шага и сравнивает те же полные runtime snapshots с baseline. Этот стенд по-прежнему
использует Three.js для проверки прежней графической интеграции без WebGL;
независимость Core подтверждают отдельные production-headless проверки выше.


## Архитектура после этапа 6

Текущий entry src/main.ts подключает src/app/startApplication.ts. Harness присоединяет
наблюдения к фактическому composition root; baseline main.ts из Git остаётся прежним.
Внешний runner находится в integration/simulationRunner, collector/JSON — в diagnostics.
AST instrumentation читает context/diagnostics/runner по прежним snapshot keys.
Обёртка настоящего simulationStep сообщает снимок через VM callback: Core не
импортирует тестовые observers или приложение. Поля tracker/attackFlash продолжают
сравниваться полностью; baseline fixtures и точность сравнения не менялись.

Актуальный test:simulation исполняет production Core, а не AST-копии main (описание
этапа 4 выше историческое). Дополнительно он проверяет настоящие collector on/off,
неизменность боя при сериализации, независимые collectors/reset, JSON 0.6.0 и
внешний переименованный каталог классов. Отдельная команда
`node scripts/simulation/checkArchitecture.mjs` проверяет прямые импорты, доменные
границы и отсутствие runtime/type-only циклов всех src-модулей.

## Renderer после этапа 7

App больше не хранит scene/unitVisuals: графические reset/dispose assertions прежней
карты перенесены в `npm run test:rendering` и настоящий WebGL-прогон
`npm run test:rendering:browser` ([описание](../rendering/README.md)). Regression
по-прежнему исполняет production App reset и runner frame; источники baseline,
SHA-256, fixtures, порядок и все battle snapshots/clocks/JSON assertions сохранены.
Тестовый загрузчик адаптирует import.meta.hot для VM и читает перенесённый visual
catalogue отдельно, не добавляя graphical imports обратно в App. Инертные браузерные
ресурсы расширены ResizeObserver/AbortController/dispose API; боевые функции не заменяются.

## React / BattleSession (этап 8)

Текущий VM теперь загружает единственный production composition root
integration/createBattleSession, а не удалённый DOM entry main.ts. В памяти открывает
его lexical reset/context/diagnostics и callback настоящего createSimulationRunner;
заменён только scheduler. Вызов кадра исполняет production accumulator, observer,
snapshot publication и renderer composition. performance.now в VM возвращает последнюю
поданную wall timestamp, поэтому reset обновляет last без искусственного скачка к нулю.

Ни один шаг/маршрут/цель/counter/event assertion не удалён. Сравнение clock включает
прежний uiClock; завершение публикуется после legacy batch. Исходник baseline,
source SHA-256 и пять сохранённых fixtures остаются неизменными. UI attack messages
имеют отдельный throttle и не меняют прежний heal logThrottle или diagnostics.
