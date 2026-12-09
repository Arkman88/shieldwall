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

## Оставшиеся задачи (не выполнялись)

1. Отделить создание UnitState от создания графических объектов.
2. Ввести SimulationContext и перенести владение глобальным состоянием.
3. Извлечь системы из main с сохранением текущего sequential executor.
4. Выделить observer/diagnostics, затем композицию behavior rules.
5. Создать самостоятельные renderer и integration runner.
6. После этих отдельных этапов подключить React UI по плану.

Дальнейшая архитектурная миграция требует следующего задания; автоматически не начата.
