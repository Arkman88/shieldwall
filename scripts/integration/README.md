# React / BattleSession: проверки этапа 8

`npm run test:integration` выполняет Node-проверки production Runner, Store и
snapshot adapter: fixed dt, accumulator, один RAF, pause/resume с разрывом wall time,
×1/×2/×4, clamp .1, reset, dispose (включая dispose внутри callback), точный Core twin,
стабильность getSnapshot, изоляция вложенных данных и прекращение подписок/публикаций.
Дополнительно 30/60/144 Hz × 1/2/4: не менее 300 точных пошаговых сравнений
с прямым simulationStep в каждом из девяти production scheduler сценариев.

`npm run test:integration:browser` (также `test:rendering:browser`) запускает настоящий
Chrome/WebGL через Playwright против работающего Vite dev server. Playwright не является
зависимостью игры. Задайте PLAYWRIGHT_MODULE, если он установлен вне проекта:

```sh
npm run dev -- --host 127.0.0.1
# В другом терминале:
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs \
CHROME_EXECUTABLE='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
npm run test:integration:browser
```

RENDERER_BASE_URL по умолчанию http://127.0.0.1:5173. Окно 1440×1000, DPR 1;
адаптивность дополнительно проверяется при 1200×800, 900×800 и 390×844.
Во время замеров не редактируйте исходники: Vite перезагрузит страницу и сменит бой.
Не запускайте тяжёлую regression параллельно замерам производительности.

Тест перехватывает transformed-модули только в своей странице: открывает lexical
session/renderer/camera и root для проверок, считает публикации Store, вызовы React
компонентов и Profiler commits/actualDuration. Profiler расположен внутри корневого
StrictMode: помещение его над StrictMode изменяет initial effect replay React 19.
Производственный код не содержит тестовых globals и API обхода Simulation.

23 сценария охватывают StrictMode setup-cleanup-setup, 200 units, HUD, controls,
реальный picking и маркер выбора без debug, unit/group inspectors и выбор участника,
камеру, responsive projection всех 200 unit centers, debug, 10 reset, ×1/×2/×4,
реальный экспорт JSON 0.6.0, завершение/победителя, лимит журнала, замену read-only
view, независимые render/runner RAF, dispose, root unmount/remount и GPU cleanup.

FPS — измерение Renderer за последний секундный интервал; окна ~2 секунды.
React renders — вызовы функций компонентов: StrictMode вызывает их дважды.
Commits — реальные Profiler commits; actualDuration — время React render work,
не общий CPU/GPU бюджет. Счётчик listeners учитывает Rendering, а не React DOM
систему делегированных событий или служебные подписки браузерного теста.

JSON и screenshots сохраняются в docs/architecture/stage8 и перезаписываются при
повторе. Сохранённые артефакты stage7 не затрагиваются. Проверки ограничены этими
сценариями/одним устройством; долгий memory soak не проводится.
