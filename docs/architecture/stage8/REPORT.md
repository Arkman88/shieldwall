# Этап 8 — итоговый отчёт

Дата: 10 декабря 2026 г. **ЭТАП 8 ЗАВЕРШЁН.**

## Архитектура и предварительный аудит

До реализации изучены ARCHITECTURE_PLAN/MIGRATION_PROGRESS, текущий DOM bootstrap,
Runner, Renderer API/SimulationRenderView, SimulationContext/observer contracts,
Game/Data configuration, Diagnostics, существующий HUD/inspector, CSS, entry,
package.json/lockfile и index.html. Существовавшие возможности: армии 20/50/100
на сторону; pause/resume/reset, ×1/×2/×4, debug, JSON export; HUD/counts/health bars,
unit picking/inspector, 16 сообщений журнала, камера drag/zoom. Отдельного group
inspector/selection и постоянного unit highlight без debug не было.

React управляет интерфейсом; Simulation исполняет бой; Three.js отображает live
read-only view; Integration связывает системы. Боевые модули, баланс, Diagnostics
schema 0.6.0, baseline и fixtures не менялись. Не добавлены игровые механики.

```text
src/app/
  main.tsx                      # createRoot + корневой StrictMode + HMR cleanup
  App.tsx                       # effect mount/start/dispose BattleSession
  style.css                     # прежний стиль + адаптивная компоновка
src/integration/
  battleSessionTypes.ts          # UI-only contracts, без импортов Core/React/Three
  createBattleSession.ts         # единственный composition root
  createSimulationRunner.ts      # собственный fixed-step scheduler/lifecycle
  simulationRunner.ts            # неизменённая legacy accumulator arithmetic
  createBattleStore.ts           # publication identity/listeners/disposal
  createBattleSnapshot.ts        # detached UI projection
  createSimulationRenderView.ts  # прежние живые readonly getters
  downloadDiagnostics.ts         # прежняя browser download boundary
src/ui/
  hooks/useBattleSnapshot.ts     # useSyncExternalStore
  components/
    BattleScreen.tsx
    BattleControls.tsx
    BattleHud.tsx
    UnitInspector.tsx
    GroupInspector.tsx
    BattleLog.tsx
```

Старые src/main.ts, app/startApplication.ts и DOM updateUI/updateInspect удалены.
Composition root не дублируется в app. App создаёт только готовую сессию в effect
после появления контейнера, а не создаёт Simulation или WebGL во время render.
Обычные обновления HUD не пересоздают бой, Renderer или Runner.

## Публичные контракты и владение

BattleSession: start(), pause(), resume(), reset({armySize}?), setSpeed(1|2|4),
selectUnit(id|null), selectGroup(id|null), setDebug(boolean), exportDiagnostics(),
subscribe(listener), getSnapshot(), dispose(). Она владеет созданными Context,
Runner, Renderer, Store и collector, маршрутизирует команды и observations.
Боевых правил в Session нет. Config reset меняет только размер армии; остальные
определения сохраняет единственный SimulationContext.

Runner имеет независимый RAF, accumulator, fixed STEP, clamp frameDelta=.1,
pause/resume и скорости через количество шагов. Resume/reset устанавливают last
по текущим monotonic wall-clock часам; reset очищает accumulator. Он вызывает
существующий simulationStep. Завершение не обрывает legacy batch; UI видит итог
после его окончания. Renderer никогда не вызывает simulationStep.

Store хранит последнюю опубликованную UI projection, а не вторую Simulation.
getSnapshot возвращает стабильную ссылку между публикациями. В snapshot входят
elapsed, pause/speed/status/winner/debug, counts/total HP по сторонам, выбранный
unit с координатами/целью/группой/решением/маршрутными и diagnostic показателями,
выбранная группа с anchor/bounds/contact/engagement/составом, список ID групп,
интервальные агрегированные counters и последние 16 сообщений. Вложенные данные
отделены от mutable Core. Полные UnitState/SimulationContext/Three objects в UI
не передаются. Обычные публикации идут ~5 Гц по wall time; pause/resume/reset,
speed/selection/debug/export и окончание боя обновляют UI сразу. Пауза и финальное
состояние не вызывают периодических React updates.

Picking → ID → Session → Store → Unit/Group inspector; Session одновременно вызывает
Renderer.setSelectedUnit. Золотой marker виден без debug, следует за выбранным
бойцом и исчезает после смерти/пустого клика/reset. Renderer владеет его resource
scope (одна geometry и один material). Группа выбирается через select либо бойца;
из состава группы можно выбрать живого участника. Raycast групп не добавлялся:
его не было в существующем Renderer. Debug продолжает показывать все group bounds,
slots, routes, targets и hexes. Переключатель debug не меняет сбор diagnostic JSON.

Live RenderView отражает изменения после каждого step без копий Context; отдельный
RAF Renderer читает текущие позиции/HP. Reset сначала заменяет Simulation units,
очищает selection и синхронизирует visuals, затем публикует snapshot. Камера при
reset не пересоздаётся. На узком canvas resize расширяет вертикальный frustum,
сохраняя горизонтальную видимость армий. Прежний визуальный стиль сохранён.

Журнал: прежний лимит 16, смерти без throttle, heal throttle .3 simulation seconds.
Требуемые attack сообщения подключены к существующему observer с отдельным .3
throttle: heal semantics и diagnostic counters не меняются. Победа публикуется
один раз даже при повторном finish callback в legacy batch. Diagnostics callback
для каждого события вызывается один раз, JSON schema не изменена.

## Lifecycle и StrictMode

Root StrictMode включён постоянно. setup создаёт отдельную сессию, cleanup
идемпотентно уничтожает её; повторный setup создаёт новый независимый lifecycle.
Первый StrictMode Renderer действительно disposed, остаётся один canvas, один
Runner RAF и один Renderer RAF. Cleanup останавливает Runner, прекращает Store
publication и очищает подписки, освобождает Renderer/ResizeObserver/DOM camera
listeners/ресурсные scopes/GPU context/canvas. Pagehide вызывает dispose;
Vite HMR вызывает root.unmount. Dispose внутри Runner callback не создаёт новый RAF.
Команды Session после dispose не меняют snapshot и не возобновляют работу.
В import-time globals нет Simulation, Renderer или армий.

## Реальный браузерный прогон

**PASS: 23 сгруппированных сценария**, ошибок страницы/console.error нет.
Chrome 158.0.8127.109, WebGL2, ANGLE Metal Apple M4; viewport 1440×1000, DPR 1.
Дополнительно 1200×800, 900×800 и 390×844. Последний прогон выполнялся без
параллельного regression. Источник: [browser-report.json](browser-report.json).

Покрыта вся запрошенная матрица: запуск/первая армия/200 visuals/бой; pause/resume;
все скорости и их смена; настоящий canvas picking и marker без debug; unit и group
inspectors, выбор участника; HUD/HP/time/status; журнал/лимит; debug; фактическое
скачивание и разбор JSON 0.6.0 с 200 finalState units, samples и speed=4;
reset во время боя и десять повторов; победитель и финальный журнал; resize;
StrictMode setup-cleanup-setup; unmount/remount; stop/start Renderer; отсутствие
дублирования RAF/listeners и освобождение GPU ресурсов. Проекция центров всех
200 юнитов остаётся внутри поля при 390 и 900 px; горизонтального DOM overflow нет.

Снимки визуально просмотрены: [200 units](200-units.png),
[debug](200-units-debug.png), [бой](combat.png),
[390 px](viewport-390.png), [900 px](viewport-900.png).
На desktop боковая колонка прокручивается; на узких экранах панели идут под полем.

Браузерный стенд открывает lexical bindings только через перехват модулей своей
страницы, добавляет Profiler внутрь корневого StrictMode и счётчики Store/React.
Тестовых globals/backdoors в product source нет. Обнаруженные при подготовке
стенда проблемы: Profiler над StrictMode менял replay effects; параллельная правка
исходника вызывала штатный Vite HMR и сбрасывала бой. Оба условия устранены в
финальном прогоне. Визуальный просмотр также выявил portrait clipping; resize
projection исправлена и проверена. Неуспешные подготовительные прогоны не считаются PASS.

## FPS, React renders и draw calls

Окна около 2 wall seconds. Колонки publications/renders/commits/React ms — сумма
за окно, не за секунду. StrictMode даёт два вызова BattleScreen на один commit.
Toolbar во всех активных окнах: **0 renders**; на паузе React: **0 publications,
0 renders, 0 commits**. actualDuration Profiler — время React render work,
а не полное CPU/GPU timing.

| Сценарий | FPS | Calls | Publications | Screen renders | Commits | React ms/окно | Unit sync ms/кадр |
|---|---:|---:|---:|---:|---:|---:|---:|
| React while paused | 60.000 | 1026 | 0 | 0 | 0 | 0.00 | 0.217 |
| 200 units paused, debug off | 59.998 | 1026 | 0 | 0 | 0 | 0.00 | 0.192 |
| 200 units paused, selected unit, debug on | 60.000 | 1258 | 0 | 0 | 0 | 0.00 | 0.113 |
| 200 units running ×1, debug off | 60.004 | 1027 | 10 | 20 | 10 | 33.70 | 0.092 |
| 200 units running ×2, debug off | 60.000 | 1027 | 10 | 20 | 10 | 26.00 | 0.088 |
| 200 units running ×4, debug off | 60.000 | 1072 | 9 | 18 | 9 | 19.90 | 0.078 |
| 200 units running ×4, debug on | 59.998 | 765 | 10 | 20 | 10 | 25.80 | 0.090 |

Активный HUD: 9–10 publications/2 s, 18–20 StrictMode function calls,
9–10 commits/2 s; React не обновляется на каждом из ~120 кадров Renderer.
Debug rebuild в финальном окне ×4: ~.4 ms, максимум 5 Гц. HP bars не обновляются
на паузе. Измерения показывают около 60 FPS, а не максимальную пропускную способность.

Сравнение с сохранённым этапом 7: тот же M4, тот же Chrome 158, WebGL/Metal,
1440×1000/DPR1, 200 units, окна ~2 s. Тогда ~60 FPS, 1018 calls без debug,
1247 с debug/selection, 22 owned geometries/219 materials. Сейчас ~60 FPS,
1026/1258 calls, 23/220. Изменение projection/видимости и постоянный selection marker
меняют число видимых объектов/проходов. Время unit sync на паузе сейчас ~.192 ms
против ~.102 ms исторически, в активных окнах ~.078–.092 ms против ~.070–.090 ms;
это короткие шумные CPU measurements, не доказательство улучшения или точного
коэффициента замедления. Ускорение не заявляется; controlled одновременный A/B
с идентичной камерой не выполнялся. Исторические артефакты stage7 сохранены.

## GPU lifecycle

После создания 200 units без debug: 23 owned geometries, 220 materials, 205 scopes;
GPU geometry=18 до первого показа marker, GPU textures=3. Показ marker лениво
увеличивает GPU geometry до 19; debug добавляет свои динамические geometry.
Дополнительная CPU geometry/material — постоянный selection marker, не утечка.
Десять reset сохраняют соответствующие исходные GPU/CPU counts, число Rendering
listeners и два RAF; selection и inspectors очищены. Камера не сбрасывается.

После окончательного React unmount: running=false, pending RAF=0, Rendering
listeners=0, units=0, owned geometries/materials/textures/targets/scopes=0,
GPU geometries/textures=0; canvas удалён. Повторный mount создаёт новую независимую
армию, StrictMode снова освобождает пробную сессию. Проверено счётчиками настоящего
WebGLRenderer и ResourceManager, без fake GPU. Это lifecycle проверенных сценариев,
а не обещание отсутствия утечек во всех будущих расширениях.

## Технические проверки и регрессия

- npm run typecheck — PASS.
- npm run build — PASS; прежнее предупреждение bundle >500 kB сохранено.
- npm run test:simulation — PASS (Core без DOM/Three; независимые Context,
  navigation/spatial/perception, collector on/off, injected class policies).
- npm run test:rendering — PASS (read-only contract, scopes/animations,
  200 visuals, 300-step renderer-on/off, 10 reset, marker, RAF/dispose).
- npm run test:integration — PASS (Store identity/detached data/subscriptions,
  runner clocks/speeds/clamp/reset/dispose и точный direct-Core twin).
- 30/60/144 Hz × 1/2/4 — не менее 300 точных step-state сравнений в каждом
  из девяти production scheduler сценариев.
- npm run test:architecture — PASS: 103 .ts/.tsx модуля, все прямые импорты
  разрешены, нет циклов, в том числе type-only; UI/Renderer/Core boundaries.
- checkCombat/checkBehavior/checkFormation/checkCoreSequence — PASS.
- npm run test:integration:browser (он же test:rendering:browser) — PASS, 23 сценария.
- npm run regression — PASS: 5 боёв / 5325 точных step-state совпадений;
  [вывод финального replay](regression-report.txt).
- [Вывод integration suite](integration-report.txt) — все сценарии PASS.
- git diff HEAD --check — PASS. В Simulation/Game/Data/Diagnostics, baseline
  и historical fixtures нет diff.

Regression harness исполняет текущую production BattleSession и настоящий callback
Runner в VM; baseline source/SHA-256 не меняется. Подменены только browser resources
и scheduler. Сохранены assertions всех шагов, clocks/uiClock, маршрутов, целей,
HP, unit/group states, caches/buckets, perceptions, ordered events/counters,
JSON sections и финалов. Reset читает последнюю поданную wall timestamp через
performance.now; нет искусственного frameDelta после сброса VM часов к нулю.

Baseline: 18e6252fce01cd1f286606a1f1eaa2e49de9342d. Все значения без допусков.

| Бой | Steps | Frames | Точный elapsed, s | Blue:red | Атак | Убийств | Лечений | Толчков |
|---|---:|---:|---:|---|---:|---:|---:|---:|
| 1 | 1065 | 799 | 53.24999999999911 | 15:0 | 2025 | 185 | 119 | 327 |
| 2 | 1065 | 799 | 53.24999999999911 | 15:0 | 2025 | 185 | 119 | 327 |
| 3 | 1065 | 799 | 53.24999999999911 | 15:0 | 2025 | 185 | 119 | 327 |
| 4 | 1065 | 799 | 53.24999999999911 | 15:0 | 2025 | 185 | 119 | 327 |
| 5 | 1065 | 799 | 53.24999999999911 | 15:0 | 2025 | 185 | 119 | 327 |

Исторические JSON не содержат полных пошаговых traces: полная step-state equality
проверяется против исполняемого исходника baseline, который отдельно точно
сверяется с сохранёнными JSON. Это прежний протокол проверки, без ослабления.

## Файлы

Изменённые/созданные исходники и конфигурация (включая удалённые старые entry/UI):

- `index.html`
- `package-lock.json`
- `package.json`
- `src/app/App.tsx`
- `src/app/main.tsx`
- `src/app/startApplication.ts`
- `src/app/style.css`
- `src/integration/battleSessionTypes.ts`
- `src/integration/createBattleSession.ts`
- `src/integration/createBattleSnapshot.ts`
- `src/integration/createBattleStore.ts`
- `src/integration/createSimulationRunner.ts`
- `src/main.ts`
- `src/rendering/core/createBattleRenderer.ts`
- `src/rendering/units/createSelectionRenderer.ts`
- `src/ui/components/BattleControls.tsx`
- `src/ui/components/BattleHud.tsx`
- `src/ui/components/BattleLog.tsx`
- `src/ui/components/BattleScreen.tsx`
- `src/ui/components/GroupInspector.tsx`
- `src/ui/components/UnitInspector.tsx`
- `src/ui/hooks/useBattleSnapshot.ts`
- `src/ui/updateInspect.ts`
- `src/ui/updateUI.ts`
- `tsconfig.json`

Проверки и их документация (старый stage7 browser runner заменён общим):

- `scripts/integration/README.md`
- `scripts/integration/checkBrowser.mjs`
- `scripts/integration/checkIntegration.mjs`
- `scripts/regression/README.md`
- `scripts/regression/contextObservation.mjs`
- `scripts/regression/createBattleVm.mjs`
- `scripts/regression/runRegression.mjs`
- `scripts/rendering/README.md`
- `scripts/rendering/checkBrowser.mjs`
- `scripts/rendering/checkRenderer.mjs`
- `scripts/simulation/checkArchitecture.mjs`

Архитектурная документация и отчёты:

- `docs/architecture/ARCHITECTURE_PLAN.md`
- `docs/architecture/MIGRATION_PROGRESS.md`
- `docs/architecture/stage8/REPORT.md`
- `docs/architecture/stage8/regression-report.txt`
- `docs/architecture/stage8/integration-report.txt`
- `docs/architecture/stage8/browser-report.json`

Пять PNG артефактов указаны выше. Сборка dist генерируется штатным Vite и не
редактировалась вручную; node_modules/dist не входят в исходники.

## Ограничения

- Замеры на одном M4/Chrome в коротких окнах; другие GPU/браузеры, долгий soak,
  React production profiling и предельный FPS сверх частоты RAF не измерялись.
- Встроенный Browser tool не предоставлял Node REPL; использован установленный
  штатный Playwright runner и настоящий Chrome, без подмены браузерной проверки.
- Group selection есть в React; raycast/отдельный highlight группы Renderer не
  поддерживал и здесь не получил. Debug показывает существующие bounds всех групп.
- Прежние процедурные модели, отсутствие instancing и asset pipeline сохранены;
  transient hit/heal могут объединяться между кадрами при ×4.
- Сохраняется предупреждение большого JS bundle (~781 kB minified, ~211 kB gzip).
  Дробление bundle и новые runtime/state-management библиотеки не добавлялись.
- Vite обрабатывает react-jsx без дополнительного React plugin; Fast Refresh не
  подключён, изменения React source приводят к обычной перезагрузке.
- Полная частота HUD не привязана к simulation speed; интервал diagnostic counters
  по-прежнему игровая секунда. Смена interval counters сама по себе не означает
  потерю суммарных событий: полный экспорт сохраняет прежний schema/protocol.

Новые игровые механики, баланс, ECS, workers, сеть, сохранения и кампании не входят
в выполненную интеграцию. Дальнейшие этапы автоматически не запускались.

Все критерии приёмки этапа 8 выполнены в проверенной среде. **ЭТАП 8 ЗАВЕРШЁН.**
