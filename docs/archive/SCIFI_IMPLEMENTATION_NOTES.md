# Исторические записи реализации

Архив предыдущих этапов. Описанные здесь ID, совместимость и списки файлов не являются текущими правилами.

## Файлы этой адаптации

Новые:

- `src/data/corporations/corporations.json`
- `src/data/visuals/robotVisualAssets.ts`
- `src/core/types/robotVisualAsset.ts`, `src/core/types/unitSpriteDefinition.ts`
- `src/game/catalog/validateRobotVisualAssets.ts`
- `src/app/CorporationIdentity.tsx`
- `scripts/scifi/checkScifi.mjs`
- `docs/SCIFI_ADAPTATION.md`

Изменены:

- `src/data/factions/factions.ts`, `src/game/catalogTypes.ts`, `src/game/units/unitClasses.ts`, `src/game/catalog/validateGameCatalogs.ts`
- `src/data/campaigns/campaigns.ts`, `src/data/campaigns/tacticalEncounterTemplates.ts`
- `src/game/talents/talentCatalog.ts`, `src/game/talents/talentBranches.ts`
- `src/app/CampaignMenu.tsx`, `CampaignMap.tsx`, `EncounterBriefing.tsx`, `ProgressionApp.tsx`, `ProgressionBattle.tsx`, `TalentTree.tsx`, `BattleReportPanel.tsx`, `style.css`
- `src/ui/components/BattleControls.tsx`, `BattleHud.tsx`, `BattleScreen.tsx`, `GroupInspector.tsx`, `ProgressionBattleHud.tsx`, `UnitInspector.tsx`
- `src/integration/createBattleSession.ts`, `src/integration/resolveFactionVisual.ts`
- `src/rendering/units/createUnitVisual.ts`, `unitVisualDefinition.ts`, `createUnitSprite.ts`, `unitSpriteDefinitions.ts`; `src/rendering/animation/updateUnitSprite.ts`, `animationController.ts`
- `src/rendering/scene/createBattlefield.ts`, `createBattleScene.ts`
- `scripts/army/checkArmy.mjs`, `loadSession.mjs`; `scripts/rendering/loadModule.mjs`; `scripts/regression/createBattleVm.mjs`; `scripts/simulation/checkArchitecture.mjs`
- `package.json`, `README.md`, `docs/UNITS.md`

Тестовые загрузчики дополнены чтением JSON; headless Session использует инертный TextureLoader без загрузки изображений. Проверка баланса теперь обращается к `source.section` и `source.row`, а не к изменяемому отображаемому имени. Архитектурная проверка разрешает существующие JSON-файлы, продолжая проверять границы зависимостей. Тесты не удалялись и не отключались, исходные baseline и допуски не изменены.


## Последующая очистка старых анимаций

По запросу пользователя удалены восемь наборов PNG и манифестов из `public/assets`, соответствующие `diagnostics/*-preview` (GIF, contact sheets и отчёты предпросмотра), а также зависимый от удалённого idle-кадра `sliceSwordsmanWalk.py`. Кадры остаются доступны в коммите `1ad1a85`.

Автоматический выбор средневековых моделей и `src/rendering/units/unitSpriteDefinitions.ts` удалены. `UnitVisualDefinition.sprite` принимает общий контракт кадров; готовый роботизированный манифест использует этот же путь. Числовые последовательности старых кадров перенесены в `scripts/rendering/fixtures/legacySpriteDefinitions.ts` только для существующих headless-тестов — изображений и продуктовых импортов у этой фикстуры нет. Тестовые отчёты теперь пишутся в `diagnostics/sprite-regression`.

`diagnostics/stress-2026-12-09` сохранён: это эталонные данные симуляции для `npm run regression`, а не анимации. Остальные диагностические отчёты, не связанные с предпросмотром анимаций, также сохранены.

Проверки после очистки: сборка с typecheck, архитектурные границы, `test:scifi`, `test:rendering` и `test:swordsman` прошли. В 49 sprite/headless-парах выполнено 821 точное сравнение состояний. Визуальная проверка в браузере не выполнялась.

Полная `npm run regression` после удаления ассетов также прошла: пять последовательных боёв точно совпали с исходным baseline по состояниям, маршрутам, событиям и сохранённому JSON.

## Отчёт об обновлении художественной библии

Исторический отчёт этапа до утверждения стартовой армии ИНДЕКС; актуальная реализация описана в разделе «Стартовый состав».

В существующий документ встроен нормативный раздел «Художественная библия девяти корпораций»; отдельная дублирующая библия не создавалась. Сохранены восемь корпоративных идентичностей; изменено только поле `visualStyle` по новым художественным направлениям. Добавлена справочная запись `indeks` — ИНДЕКС / КУЗЬМА. Визуальные заявки 20 существующих машин уточнены без изменения игровых классов, имён, вооружения, характеристик, редкостей и количества подразделений.

| Изменённый файл | Назначение изменения |
|---|---|
| `docs/SCIFI_ADAPTATION.md` | Единая библия, девять направлений, ИНДЕКС, правила концептов/анимаций, проверка уникальности, противоречия и вопросы |
| `src/data/corporations/corporations.json` | Девятая справочная организация; уточнение художественных направлений восьми существующих |
| `src/data/visuals/robotVisualAssets.ts` | Текстовые силуэты NVIDRA и AMAZEON приведены к антропоморфной и колёсной/гусеничной инженерии |
| `src/app/CampaignMenu.tsx` | Количество ИИ во вступлении берётся из каталога; ИНДЕКС автоматически виден в справочнике |
| `scripts/scifi/checkScifi.mjs` | Ожидаемое число корпораций обновлено с восьми до девяти; сохранена проверка 20 машин |
| `README.md` | Актуальное количество организаций и ссылка на обязательную библию |
| `docs/GAME_MECHANICS.md` | Старая редакция сеттинга помечена исторической, добавлена ссылка на актуальные художественные правила |
| `docs/game-design/EXTENSIBILITY.md` | Разграничены корпоративная идентичность и игровая армия, добавлена ссылка на библию |

При первоначальном обновлении проверено сравнением с Git: все прежние поля восьми корпораций, кроме явно уточнённого `visualStyle`, равны исходным; записи не переименованы и не объединены. На том этапе ИНДЕКС имел `pilotFactionId: null`; после утверждения стартового состава он подключён к `mongol-horde`. Файлы Simulation Core, Army Roster, каталог классов и боевые характеристики не изменялись. Изображения и анимации не генерировались, существующие материалы не удалялись.

Проверки этого обновления: `npm run build` (включает typecheck), `npm run test:scifi`, `npm run test:architecture`, `npm run test:extensibility`, `git diff --check` — PASS. Сборка выдаёт прежнее предупреждение о размере Three.js-чанка. Браузерная проверка не выполнялась.

Актуальные открытые решения: способ сохранения и поддержания человеческих тел в дронах MICRONEX и степень их видимости; окончательные эмблемы и утверждение эталонных концептов; отдельная будущая игровая армия AMAZEON. Состав ИНДЕКС утверждён и подключён с существующими балансом, набором и кампаниями.

Последующее уточнение пользователя закрепило использование человеческих тел ИИ ADMIN для боевых дронов MICRONEX. Обновлены художественная библия, `visualStyle` и справочное `description` MICRONEX; вопрос происхождения биоматериала снят. Техническое сохранение тел и степень их видимости остаются открытыми художественными решениями. Механики и подразделения не изменены.

## Подключение утверждённой стартовой армии ИНДЕКС

Согласованный список из десяти машин подключён к существующему игровому каталогу, карточкам поставок, разведке, инспектору и будущим визуальным заявкам. `pilotFactionId` ИНДЕКС равен `mongol-horde`; у AMAZEON — `null`. Поддерживаются два игровых слота и девять корпоративных идентичностей. Все 20 исходных числовых профилей и редкостей сохранены. Новые художественные ассеты не создавались.

Проверки подключения: `npm run build` (включая typecheck), `test:army`, `test:scifi`, `test:progression`, `test:extensibility`, `test:architecture`, `test:tactical`, `git diff --check` — PASS. Отдельно сравнивались сохранённые до переключения данные обеих заполненных армий и результат боя с фиксированным seed: все 20 числовых профилей, редкости, ID, BattleResult без изменяемых подписей отчёта и JSON прогресса совпали точно. Старые сохранения читаются без новой миграции. Браузерная проверка не выполнялась; художественных изображений машин пока нет.
