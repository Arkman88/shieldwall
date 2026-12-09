# Renderer: проверки этапа 7

`npm run test:rendering` — Node.js, реальные Three.js объекты, без WebGL/DOM.
Проверяет deep read-only типы, ресурсные scope/reference counts, семь анимационных
состояний, 300-step renderer-on/off equality, visual replacement, позиции/HP,
удаление и 10 reset на 200 units, независимый RAF lifecycle. Заглушка loop scheduler
применяется только в этом unit-прогоне; он не считается GPU-проверкой.

`npm run test:rendering:browser` — настоящий Chrome/Chromium через Playwright,
запущенный `npm run dev -- --host 127.0.0.1` на соседнем процессе. Playwright должен
быть доступен из проекта либо задан абсолютный путь PLAYWRIGHT_MODULE; при необходимости
CHROME_EXECUTABLE задаёт путь к установленному Chrome. Новые зависимости для игры
не устанавливаются. Например:

```sh
PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs \
CHROME_EXECUTABLE='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
npm run test:rendering:browser
```

RENDERER_BASE_URL по умолчанию http://127.0.0.1:5173. Проверка рассчитана на Vite dev
(перехват transformed module для test-only доступа к App bindings); production build
проверяется отдельно. В продукт не добавлены тестовые globals или альтернативный renderer.

16 сценариев проверяют WebGL на 200 units, pause/speed/reset/picking/camera/debug/resize,
stop/start, замену render view, GPU counters, dispose и RAF/listeners. FPS/calls и
стоимость синхронизации снимаются в окнах ~2 секунды. Unit sync — среднее CPU-время
по последнему секундному интервалу; debugUpdateMs — стоимость последней перестройки
при debug (максимум 5 Гц); hpBarUpdates — количество изменений полосок за окно.

Счётчик listeners охватывает регистрации Rendering, исключает Three.js и инфраструктуру
Playwright; удаление GPU/context проверяется отдельно. После 10 reset сравниваются
GPU geometries/textures, CPU geometries/materials и число listeners/RAF. После dispose
owned scopes/materials/geometries и GPU geometry/textures обнуляются. Эти проверки
подтверждают измеренные сценарии и не заменяют многодневный memory soak.

JSON и screenshots сохраняются в docs/architecture/stage7. Артефакты перезаписываются
на каждом запуске. Новый отчёт обновляйте в документации, если показатели изменились.
Боевой baseline не перезаписывается: `npm run regression` остаётся отдельной точной
проверкой пяти боёв / 5325 шагов, без каких-либо допусков.
