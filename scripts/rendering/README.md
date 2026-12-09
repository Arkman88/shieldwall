# Renderer: проверки

`npm run test:rendering` — Node.js с реальными Three.js объектами, без WebGL/DOM.
Проверяет deep read-only типы, resource scopes/reference counts, анимации,
300-step renderer-on/off equality, visual replacement, позиции/HP, удаление,
10 reset на 200 units, самостоятельный RAF и lifecycle маркера выбора без debug.
Подменённый scheduler здесь не считается браузерной/GPU-проверкой.

После React-интеграции `npm run test:rendering:browser` запускает общий
[scripts/integration/checkBrowser.mjs](../integration/checkBrowser.mjs).
Запуск, измерения, ограничения и test-only instrumentation описаны
[в README интеграции](../integration/README.md).

Исторические результаты этапа 7 сохранены в docs/architecture/stage7;
новые прогоны сохраняются в stage8. Точная регрессия пяти боёв / 5325 шагов
запускается отдельно: `npm run regression`. Baseline и fixtures не обновляются.
