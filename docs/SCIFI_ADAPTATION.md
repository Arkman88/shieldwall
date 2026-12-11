# Адаптация SHIELDWALL: корпоративные ИИ

Дата: 11 декабря 2026.

## Статус

Реализована совместимая адаптация данных, интерфейса и сюжетного оформления существующей игры. Полная визуальная замена **не завершена**: новых художественных спрайтов в репозитории нет. Средневековые спрайты удалены из public вместе с восемью каталогами диагностических превью. На поле используется техническое отображение с явным уведомлением; оно не выдаётся за готовую графику роботов. Новая графика не генерировалась программно.

## Аудит и выбранная граница изменений

| Система | Реальная реализация | Решение |
|---|---|---|
| Simulation Core | `src/simulation/core/createSimulation.ts`, `simulationStep.ts`, `tacticalTick.ts` | Не изменять |
| Урон, попадания, крит, блок, пробивание | `src/simulation/combat/calculateArmyDamage.ts`, `calculateProgressionDamage.ts`, `tryAttack.ts`, `applyDamage.ts` | Сохранить формулы и RNG |
| Лечение / ремонт | `src/simulation/combat/tryHeal.ts` | Изменить только интерпретацию в UI |
| Боевые события | `src/simulation/observation/combatObserver.ts`, `src/integration/createBattleSession.ts` | Сохранить события; изменить пользовательские сообщения |
| Постоянный состав | `src/game/army/createArmyRoster.ts`, `createArmyCommander.ts` | Сохранить идентичность и членство |
| Подготовка и результат | `src/game/battles/prepareBattle.ts`, `collectBattleResult.ts`, `battleTypes.ts` | Сохранить контракты |
| Settlement | `src/game/battles/settleBattle.ts`, `src/game/progression/settleReward.ts` | Сохранить потери, receipts и защиту от повторных наград |
| Интеграция | `src/integration/createArmyBattleController.ts`, `createBattleSession.ts`, `advanceCampaignBattle.ts` | Сохранить управление боем и переходы |
| Прогрессия | `src/game/progression/createProgressionGame.ts`, `createChestOffer.ts`, `generateChestCards.ts` | Сохранить экономику, редкости и выдачу машин |
| Сохранения | `parseArmyProfile.ts`, `parsePlayerSave.ts`, `migratePlayerSave.ts` | Не менять формат или ключ хранилища |
| Протоколы | `src/game/talents/talentCatalog.ts`, `talentBranches.ts`; формулы в соседних модулях | Обновить тексты; сохранить 140 ID, связи и эффекты |
| Каталоги | `src/data/factions/factions.ts`, `src/game/units/unitClasses.ts` | Сохранить 20 позиций и 13 технических классов |
| Рендер | `src/rendering/units/*`, `src/integration/resolveFactionVisual.ts` | Расширить существующий путь спрайтов |
| Ассеты | Прежние `public/assets/*`, `scripts/assets/sliceSwordsmanWalk.py` | После адаптации удалены по запросу пользователя; доступны в истории Git |

Связь остаётся прежней: ArmyRoster → prepareBattle → Simulation → collectBattleResult → settleBattle → прогрессия и следующий бой. Художественная анимация только читает результат симуляции.

Названия Руси и Орды находились в каталоге фракций, главном меню через этот каталог, техническом BattleScreen и сообщениях BattleSession. Исторические `source.section` / `source.row`, документы баланса и ключи `rus`, `mongol-horde` сохранены намеренно.

Blender Python Generator в доступном дереве проекта не найден. Обнаружен Python-скрипт нарезки прежнего спрайта. Подключение внешнего Blender-проекта не имитировалось.

До начала работы уже существовали незакоммиченные изменения: `package.json`, `checkRenderer.mjs`, `resolveFactionVisual.ts`, `animationController.ts`, `createUnitVisual.ts`, `unitRenderer.ts`, `unitVisualDefinition.ts`, `unitVisualState.ts`, `updateBattleGroups.ts`, а также новые `public/`, `scripts/assets/`, `checkSwordsmanBehavior.mjs`, `updateUnitSprite.ts`, `createUnitSprite.ts`, `unitSpriteDefinitions.ts`. Они сохранены; в этой задаче не вносились изменения в Simulation Core или `updateBattleGroups.ts`.

## Восемь корпораций

Единый редактируемый каталог: `src/data/corporations/corporations.json`. Данные содержат имя, амбассадора, специализацию, идеологию, вступительную реплику, боевую идентичность, палитру, акцент, типографическую эмблему, конструктивный стиль и технологические направления.

| Корпорация | Амбассадор | Специализация | Боевая идентичность | Доступность |
|---|---|---|---|---|
| NVIDRA | NEXUS | Вычисления и нейросети | Точность и анализ | Пилотный каталог, 10 машин |
| AMAZEON | MERCATOR | Логистика и производство | Массовость и ремонт | Пилотный каталог, 10 машин |
| TESSERA | VOLT | Энергетика и робототехника | Скорость и агрессия | Данные и справочник; машины не добавлены |
| MICRONEX | ADMIN | Программные платформы | Защита и координация | Данные и справочник; машины не добавлены |
| APPLIX | EVE | Инженерный дизайн | Элитные универсальные машины | Данные и справочник; машины не добавлены |
| ORAKEL | ARCHIVIST | Данные и аналитика | Разведка и контроль | Данные и справочник; машины не добавлены |
| ALPHARA | LUMEN | Исследования | Мобильность и адаптация | Данные и справочник; машины не добавлены |
| METARA | CHORUS | Коммуникации и коллективные сети | Синхронизация подразделений | Данные и справочник; машины не добавлены |

`FactionDefinition.corporationId` связывает существующий каталог с корпоративной идентичностью. `rus` → `nvidra`, `mongol-horde` → `amazeon`. Другие корпорации не регистрируются как пустые игровые армии: это сохранило инварианты валидатора, набора и сохранений. Для подключения очередной корпорации нужно наполнить обычный каталог фракции и appearances, связать `corporationId`, задать машинные визуальные манифесты. Существующий тест расширяемости проверяет третью фракцию без изменения симуляции или парсера сохранений.

Боевая философия и направления технологий — контент для идентичности, а не новые бонусы. Числовые корпоративные преимущества не добавлены.

## Перенесённые позиции

ID, характеристики, progressionStats, редкости и provenance сохранены. Префиксы NV и AZ обозначают две корпоративные серии. Редкости не повышались и не перераспределялись.

| Постоянный ID | Новое имя | Редкость |
|---|---|---|
| `rus:swordsman` | NV · Штурмовая платформа | uncommon |
| `rus:spearman` | NV · Импульсный перехватчик | common |
| `rus:pikeman` | NV · Противотанковая платформа | rare |
| `rus:axeman` | NV · Тяжёлый штурмовик | uncommon |
| `rus:archer` | NV · Дальнобойная платформа | common |
| `rus:light-cavalry` | NV · Мобильный мех | rare |
| `rus:heavy-cavalry` | NV · Тяжёлый шагающий мех | epic |
| `rus:mage` | NV · Энергетическая платформа | legendary |
| `rus:priest` | NV · Командная машина | epic |
| `rus:healer` | NV · Ремонтный дрон | rare |
| `mongol-horde:spearman` | AZ · Импульсный перехватчик | common |
| `mongol-horde:axeman` | AZ · Тяжёлый штурмовик | uncommon |
| `mongol-horde:maceman` | AZ · Ударная платформа | uncommon |
| `mongol-horde:archer` | AZ · Дальнобойная платформа | uncommon |
| `mongol-horde:thrower` | AZ · Ракетная платформа | common |
| `mongol-horde:light-cavalry` | AZ · Мобильный мех | common |
| `mongol-horde:heavy-cavalry` | AZ · Тяжёлый шагающий мех | epic |
| `mongol-horde:horse-archer` | AZ · Мобильная огневая платформа | uncommon |
| `mongol-horde:mage` | AZ · Энергетическая платформа | legendary |
| `mongol-horde:healer` | AZ · Ремонтный дрон | rare |

## Что реализовано в UI

Выбор двух пилотных корпораций с амбассадорами, эмблемами и идеологией; справочник остальных шести; вступление о Земле без человечества; новые названия шести миссий, глав, противников и описания волн; карточки машин с описаниями; боевой парк, поставки, ресурс, протоколы и журнал операций; терминология ремонта, энергетического урона и целостности корпуса в инспекторе и итогах боя. Существующие маршруты навигации, управление боем, получение наград и построение сохранены.

Оформление существующего CSS переведено на системный шрифт, холодные панели и технические акценты. Материалы существующего поля и освещение получили холодную промышленную палитру, без добавления новых объектов, загрузок и механик. Это не заменяет художественный постапокалиптический фон.

## Подготовлено для художественных ассетов

`src/data/visuals/robotVisualAssets.ts` содержит 20 адресуемых записей со статусом `awaiting-art`, корпоративной принадлежностью, разными конструктивными признаками корпораций и вооружением. Готовых художественных материалов среди них нет.

Общий контракт находится в `src/core/types/robotVisualAsset.ts` и `unitSpriteDefinition.ts`, чтобы данные не импортировали рендер. Для `ready` требуются PNG-кадры, размер в мире, базовая линия и шесть состояний Idle, Walk, Attack, Hit, Block, Death. Ремонт использует существующее дополнительное состояние `heal`. Каталог проверяется при создании игры: индексы кадров, непустые последовательности, положительные интервалы и масштаб.

Подключение готовой записи идёт через `resolveFactionVisual` → `sprite` → `createUnitVisual` → `createUnitSprite` → `updateUnitSprite`. Средневековый реестр и его автоматический выбор удалены. Общий проигрыватель спрайтов сохранён для будущих роботизированных ассетов. Пауза и скорость следуют времени симуляции; длительность Death управляет только видимостью и не задерживает результат боя. Статус `awaiting-art` не вызывает загрузок несуществующих файлов.

После производства изображения: сохранить исходник отдельно, нарезать прозрачные PNG без обрезки и пересечений, обеспечить единый боковой ракурс и масштаб, положить кадры в `public/assets/<assetId>/`, заполнить `sprite` и поставить `ready`. Проверки файловых индексов не подтверждают художественную целостность, прозрачность, ракурс или отсутствие обрезки — для них нужна визуальная проверка реальных изображений. Тестовый manifest существует только в тесте и не подключается в продукт.

## Совместимость сохранений

Сохранены `shieldwall:player:army-progression-v1`, ArmyProfile schemaVersion 1 / `army-v1`, PlayerSave schemaVersion 2 / `catalogs-v1` / `army-progression-v1` и существующая миграция PlayerSave v1 → v2. FactionId, ClassId, factionUnitId, ID наград, транзакций, кампаний, волн и протоколов не переименованы. Новая миграция для смены отображаемых названий не требуется.

Старые campaignDefinition, названия исторических боёв и className в записанных отчётах остаются авторскими снимками: они могут содержать прежние тексты. Их принудительная замена могла бы изменить сохранённый сценарий; новая кампания использует новый каталог. Сохраняется прежняя обработка прерванной попытки и повреждённых данных.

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

## Проверки

Все команды ниже прошли после соответствующих правок:

| Команда | Результат |
|---|---|
| `npm run typecheck` | PASS |
| `npm run build` | PASS; предупреждение Vite о размере Three.js чанка >500 kB |
| `npm run regression` | PASS; пять последовательных боёв, точные состояния/маршруты/события/JSON без допусков |
| `npm run test:simulation` | PASS; независимые контексты и неизменность наблюдения |
| `npm run test:architecture` | PASS; разрешение импортов, отсутствие циклов, границы слоёв |
| `npm run test:army` | PASS; 16 групп сценариев, реальный бой, Settlement, сохранения, Session |
| `npm run test:army-v1` | PASS; формулы, RNG, 30/60/144 Hz, ремонт, потери и следующий бой |
| `npm run test:progression` | PASS; три реальных боя, пополнение, экономика, прерывание, сохранения |
| `npm run test:gold-chests` | PASS; пороги, миграция предложений, идемпотентность |
| `npm run test:integration` | PASS; scheduler/store и девять прогонов при разных FPS/скоростях |
| `npm run test:talents` | PASS; 140/140 эффектов, покупка, сброс, сохранения и симуляция |
| `npm run test:missions` | PASS; 120 переходов и первая миссия из 20 реальных боёв |
| `npm run test:auto-advance` | PASS; переходы и три автоматически связанных Session-боя |
| `npm run test:tactical` | PASS; разведка, обе ветки, отчёты, Session, сохранённые маршруты |
| `npm run test:extensibility` | PASS; v1 → v2, изменяемые каталоги, третья фракция, способности и кампании |
| `npm run test:rendering` | PASS; изоляция симуляции, анимации, ресурсы, повторные сбросы |
| `npm run test:swordsman` | PASS; 42 + 7 sprite/headless пар, 711 + 110 точных сравнений |
| `npm run test:scifi` | PASS; обе пилотные сохранённые армии, ready/pending, ошибочные кадры, Death/пауза без записи в симуляцию |
| `git diff --check` | PASS |

Браузер, Playwright и ручной UI-прогон не выполнялись: отдельного запроса на них не было. Headless-тесты используют реальные расчёты Three.js и инертные браузерные ресурсы; они не подтверждают внешний вид, GPU-шейдеры или FPS.

## Незавершённое и отдельные решения

**Реально работает:** новый корпоративный контент двух пилотов, 20 переименованных позиций с прежним балансом, восемь описанных организаций, адаптированный UI, миссии, протоколы, загрузка сохранений и существующий боевой цикл.

**Подготовлено архитектурно:** каталог визуальных манифестов и исполняемый путь подключения готовых роботов; остальные шесть корпораций пока представлены данными, а не доступными армиями.

**Нужны художественные ассеты:** 20 корпоративных роботов с шестью основными анимациями и Repair для ремонтных машин, портреты/образы амбассадоров, окончательные эмблемы вместо типографических знаков, индустриальное окружение и художественные эффекты. Пока используются технические модели и арена, что явно отмечено в игре. Blender-исходники не доступны в этом репозитории.

**Требуют отдельного согласования:** новые числовые корпоративные бонусы и технологические ветки с новыми эффектами, перегрев, расход энергии, повреждения модулей, изменение утверждённых формул, массовое переименование постоянных ID. Эти механики и миграции не добавлялись.

## Последующая очистка старых анимаций

По запросу пользователя удалены восемь наборов PNG и манифестов из `public/assets`, соответствующие `diagnostics/*-preview` (GIF, contact sheets и отчёты предпросмотра), а также зависимый от удалённого idle-кадра `sliceSwordsmanWalk.py`. Кадры остаются доступны в коммите `1ad1a85`.

Автоматический выбор средневековых моделей и `src/rendering/units/unitSpriteDefinitions.ts` удалены. `UnitVisualDefinition.sprite` принимает общий контракт кадров; готовый роботизированный манифест использует этот же путь. Числовые последовательности старых кадров перенесены в `scripts/rendering/fixtures/legacySpriteDefinitions.ts` только для существующих headless-тестов — изображений и продуктовых импортов у этой фикстуры нет. Тестовые отчёты теперь пишутся в `diagnostics/sprite-regression`.

`diagnostics/stress-2026-12-09` сохранён: это эталонные данные симуляции для `npm run regression`, а не анимации. Остальные диагностические отчёты, не связанные с предпросмотром анимаций, также сохранены.

Проверки после очистки: сборка с typecheck, архитектурные границы, `test:scifi`, `test:rendering` и `test:swordsman` прошли. В 49 sprite/headless-парах выполнено 821 точное сравнение состояний. Визуальная проверка в браузере не выполнялась.

Полная `npm run regression` после удаления ассетов также прошла: пять последовательных боёв точно совпали с исходным baseline по состояниям, маршрутам, событиям и сохранённому JSON.
