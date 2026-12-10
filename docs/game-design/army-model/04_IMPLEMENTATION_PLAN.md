# План реализации

Этот этап завершён только документами. Ни один описанный ниже модуль пока не добавлен в src. Изменения публичных контрактов здесь предложены для будущей реализации в согласованном объёме. Применять clean-code-performance: предметные каталоги, именованные импорты, отдельный файл на чистый helper, положительные ветви, отсутствие вычисления статических характеристик в кадре.

## 0. Принять необходимые решения

| Решение | Что уже известно | Что блокирует |
|---|---|---|
| IDs | Предлагаются rus/mongol-horde, 13 classId и faction:class из документа 02 | Зафиксировать перед постоянными сохранениями; не заявлять совместимость с Editor |
| Данные первых фракций | 20 строк, редкости, крит и лечение из UNITS.md | Сохранить approved UNIT-001–007 и proposed UNIT-008; уточнить привязку ID к строкам без автоматического одобрения |
| Фракционные особенности | Механики требуют бонусов/недостатков | Конкретных значений и экономики нет; modifierValuesStatus=unconfirmed, нейтральный режим только для технических проверок |
| radius/vision/push | В каталоге не заданы | Полнота технических definitions и игровой spawn |
| Формулы боевой модели | Два канала и защиты есть в каталоге | Полный игровой бой army-v1: armor/magic/crit/penetration и RNG |
| Дальность и лечение | Данные расходятся с legacy | Утвердить edge/center range, независимый cooldown, самолечение и приоритет поддержки |
| Пополнение и новый класс | Требуются пропорции и восстановление схемы | Отдельно согласовать алгоритм пропорций/округления и placement нового класса; алгоритм пока открыт |
| Масштаб армии | Нет лимита/резервов, конечное поле | Отдельно согласовать алгоритм масштабирования; до этого полный диагностический placement-unresolved без изменения состава |
| Live upgrades | Процент HP утверждён | Принять сохранение оставшегося cooldown, обновление маршрутов/радиуса |
| Загрузка/ничья | В дизайне открыто | Политика закрытия приложения, одновременная гибель; legacy red не переносить молча |

Не все открытые вопросы мешают реализации каркаса. До их решения можно делать доменные entities, валидацию, ID mapping, legacy-compatible individual definitions и settlement с fixture-данными. Нельзя объявлять полный каталог исполнимым, заполняя пробелы прототипными значениями. Таланты, эволюции, экономика и полная кампания не требуют реализации на этом этапе.

## 1. Домен и каталоги

Новые предметные файлы:

- `src/game/factions/factionDefinition.ts`, `factionUnitDefinition.ts` — контракты определения/доступности, отдельный каталог каждой фракции.
- `src/game/units/unitClassDefinition.ts`, `unitInstance.ts` — classId/technicalKind и постоянный экземпляр.
- `src/game/stats/statModifier.ts`, `resolveEffectiveStats.ts` — порядок источников и разрешение существующего UnitDefinition. Дополнительные расчётные helpers разнести по файлам с их именами.
- `src/game/army/armyRoster.ts`, `armyGroup.ts`, `recruitUnits.ts`, `retireUnit.ts`, `splitGroup.ts`, `mergeGroups.ts`, `assignRecruits.ts` — доменные инварианты, без React/Three/SimulationContext.
- `src/data/units/unitClassDefinitions.ts`, `src/data/factions/rus.ts`, `mongolHorde.ts` — все 20 строк первых двух таблиц со статусами источника и ссылками; UNIT-008 остаётся proposed, непривязанные строки — unmapped.
- `src/game/factions/validateFactionCatalog.ts` — связность и completeness на границе контента, не проверки по каждому кадру.

UnitClassDefinition содержит общие технические/поведенческие определения без боевых чисел. Полная база принадлежит FactionUnitDefinition.baseStats: UnitDefinition; FactionDefinition содержит особенности и отдельные модификаторы. Нет общей числовой базы из Руси, statOverrides или дублирующего боевого интерфейса. Валидация отдельно проверяет техническую полноту, утверждение контента и готовность боевых capabilities.

Существующие `src/data/unitDefinitions.ts` и `src/data/armySetup.ts` остаются legacy fixture-каталогами с прежними числами; они не становятся вторым источником параметров игровых фракций. `src/game/units/unitKind.ts` сохраняет смысл ключей legacy-каталога; новый ClassId определён в owning module игровых классов и не заменяет движковый Kind=string.

Выход шага: создать roster обеих фракций, выразить разные параметры двух экземпляров одного класса, получить все 20 точных строк без выдуманных статов. Сценарии 1–4 документа 05.

## 2. Индивидуальные параметры в существующем runtime

| Точный существующий файл | Изменение | Обоснование/совместимость |
|---|---|---|
| `src/simulation/definitions/unitDefinition.ts` | Добавить опциональные поля из документа 02 | Общая схема расширяется, старые записи валидны; наличие поля не считается исполнением механики |
| `src/simulation/entities/units/unitState.ts` | `definition?: UnitDefinition`; позже `healCooldown?: number` для новых правил | Разные stats при одном kind; старый путь без новых свойств сохраняет форму legacy состояния |
| `src/simulation/entities/units/createUnitState.ts` | Сохранить старый вызов; prepared setup назначает индивидуальный definition после создания | Сохранить прежние stagger timers и порядок ID |
| Новый `src/simulation/definitions/resolveUnitDefinition.ts` | Выбор instance definition либо config[kind] | Единственная точка выбора характеристик |
| `combat/tryAttack.ts`, `core/updateUnitStep.ts` | Заменить чтения attacker/target definition | Урон/дальность и радиус цели индивидуальны |
| `behavior/decide.ts`, `targetSelection.ts`, `targetApproachPoint.ts` | Читать range/vision экземпляра | Поиск/подход согласованы с его stats |
| `formation/updateBattleGroups.ts` | Читать vision конкретного member | Групповые реакции не используют чужую фракционную запись |
| `movement/navigation/approachPoint.ts`, `movement/separate.ts` | Индивидуальные радиусы обоих участников | Коллизии и доступ к цели соответствуют размеру |
| `perception/collectVisible.ts` | Индивидуальный vision | Дальность восприятия не class-wide |
| Новый `src/simulation/entities/units/updateUnitDefinition.ts` | Атомарная смена definition/max/hp на границе шага | Сохраняет процент, dead не оживает; без мутации общего каталога |

Все относительные пути без префикса в таблице относятся к `src/simulation/`. После реализации поиск всех `config.unitDefinitions`/деструктурированных `unitDefinitions` должен оставлять только сознательные legacy/setup/fallback чтения. Особенно проверить destructuring kind в targetSelection/collectVisible: замена только буквального `config.unitDefinitions` пропустит эти места.

Выход: no-modifier legacy бой даёт точное прежнее состояние; individual modifier не затрагивает другого воина, сторону и context. Нельзя делать per-unit псевдо-kind или дублировать BehaviorDefinition для каждого значения stats.

## 3. Подготовленные независимые стороны

| Файл | Изменение |
|---|---|
| `src/simulation/setup/armySetup.ts` | Union legacy/prepared и PreparedGroup/Unit DTO, непрозрачные spawnKey |
| `src/simulation/core/simulationContext.ts` | SimulationConfig продолжает ссылаться на ArmySetup; armySize остаётся legacy-параметром; ruleset берётся из prepared input |
| `src/simulation/setup/createArmyState.ts` | Ветка prepared создаёт реальные группы/воинов стороны, возвращает bindings setup; legacy цикл колонок не менять |
| `src/simulation/core/resetSimulation.ts` | Narrow mode до destructuring полей шаблона; deep copy индивидуальных definitions/массивов; вернуть SimulationSetupResult; собрать все индексы |
| `src/simulation/core/createSimulation.ts` | Сразу инициализировать prepared config одним существующим вызовом resetSimulation; необязательный options.onSetup передаёт его mapping, возвращаемый context и старые вызовы сохранены |
| Новый `src/game/battles/prepareBattle.ts` | Владеет инвариантом полного снимка двух армий и проверкой capabilities; не исполняет simulation |
| Новый `src/game/army/resolveArmyPlacement.ts` | Граница постоянной схемы и runtime anchors/offsets; алгоритм масштабирования отдельно согласовать, при невозможности вернуть полный состав и диагностику без мутации roster |
| Новый `src/integration/createBattleBinding.ts` | Сопоставить возвращённые spawn bindings с persistent IDs; проверяемая биекция |

`formation/formationSlot.ts`, `groupSlot.ts`, `createFormationOffset.ts`, обновление bounds и алгоритм наступления сохраняются. Новый layout может готовить offsets вне legacy createFormationOffset; это другой входной layout, не второй runtime formation engine. Нет переноса постоянных army IDs внутрь Simulation. Первая инициализация создаёт один context и один раз вызывает reset с prepared input; последующие бои используют reset того же контекста. Предварительный legacy spawn и повторный начальный reset не нужны.

Enemy roster строится из независимых данных encounter (будущий `src/data/encounters/` после согласования состава), а не из зеркала игрока. До утверждения encounter используются явно тестовые составы, не выдаваемые за баланс кампании.

## 4. Результат и безопасный lifecycle

Новые файлы: `src/game/battles/battleResult.ts`, `battleBinding.ts`, `settlementReceipt.ts`, `collectBattleResult.ts`, `settleBattleResult.ts`, `restoreArmy.ts`. collect работает с переданной финальной read-only проекцией и binding, не с diagnostics. Settlement владеет полнотой patch+receipt и повторяемостью, а не просто оборачивает чужой вызов. Кампания позже задаёт recovery policy. BattleBinding и BattleResult содержат armyRevisions: отдельные armyId/rosterRevision/formationRevision обеих армий (контракт документа 03). Результат сверяется со снимком каждой армии; несовпадение любой записи отклоняет весь settlement. Разрешённый прирост текущего roster.revision от приобретений не затирает актуальный roster и проверяется отдельно от снимка формации.

Изменения Integration:

- `createBattleSession.ts`: хранить generation/battleId/binding и игровой controller; onBattleFinished только ставит запрос. Финализация после advanceSimulationRunner в onFrame; следующий reset только после commit. Старые start/pause/dispose/renderer/store остаются.
- `battleSessionTypes.ts`: добавить опциональный игровой input/команды начала, abandon и технического discard, сохранив режим прототипа. Отдельный `BattleScenarioInput` для roster pair; `BattleConfig {armySize}` остаётся для legacy. Не перегружать armySize смыслом состава армии.
- `createBattleSnapshot.ts`: для игрового режима добавить faction/class/persistent IDs и реальные totals обеих сторон; legacy armySize сохранить в диагностическом режиме. Snapshot — UI-проекция, не save DTO.
- `simulationRunner.ts`/`createSimulationRunner.ts`: семантику batch не менять; существующий onFrame уже является нужной границей. Сброс accumulator перед следующим боем. Если появится очередь live-команд, исполнять между шагами, не в середине combat callback.

Предусмотреть fixture: улучшение и recruit во время боя, затем settlement старого input. Приобретения должны сохраниться. Точный результат до восстановления и финальный roster после восстановления — разные артефакты, оба доступны для проверки.

## 5. Визуальная связь и save DTO

Новые `src/game/units/resolvedVisualRef.ts`, `src/integration/resolveBattleVisual.ts` задают ID-ориентированный контракт и адаптер к существующему UnitVisualDefinition. `createBattleSession.ts` передаёт уже поддержанный `getVisualDefinition` в createBattleRenderer. Процедурные определения для новых class/faction combinations добавить в `src/rendering/units/unitVisualDefinitions.ts` либо отдельный предметный каталог рядом. Идентичные неизменяемые определения переиспользуются; live revision меняет ссылку только при реальном изменении.

`unitRenderer.ts`, `rendererTypes.ts`, `simulationRenderView.ts` уже дают нужную границу: не добавлять туда зависимости на profile/faction. Сверить радиус с effective stats. Resource scopes/animation/picking/reset сохраняются. GLTF и модели не входят в шаг.

`src/game/army/armyProfileSave.ts` в будущей реализации содержит только DTO из документа 01. Пока определить сериализуемость и версию; storage/localStorage/импорт и миграции — отдельный этап. Отдельный future validation helper принимает unknown; никаких JSON-wrapper factories для статических TS-конфигов.

## 6. Доведение правил до полного игрового каталога

Это зависимая следующая задача, а не молчаливый объём текущего проектирования. После согласования формул расширить `combat/applyDamage.ts`/`tryAttack.ts` для двух каналов, защит и crit, передать управляемый RNG; `tryHeal.ts`/`updateUnitStep.ts`/`decide.ts` — для healRange/healRate и самостоятельного cooldown; `applyKnockback.ts` — для утверждённых правил первого контакта конницы/пикинёров, сброса цели и прерывания; числовые параметры силы/сопротивления уточнить отдельно. Игровая requiredCapability запрашивает механизм явно и разрешается в его параметры независимо от technical kind. Неподдержанный механизм возвращает unsupported-capability; legacy push не считается его готовым исполнением. Новые поведенческие параметры добавлять к существующему BehaviorDefinition только при конкретной необходимости. Каждое правило имеет новые адресные tests, legacy ruleset сохраняет исходные ветви/результаты.

Таланты позже подключают source=talents к resolveEffectiveStats; эволюции — source=evolutions и visual/ability references. Core не читает дерево или карточки. Дополнительные способности требуют исполнения внутри существующих систем, их нельзя получить одним modifier. Поддержка эффектов, воскрешения и повторных наград не заявляется заранее.

## Проверки и завершение будущей реализации

Добавить новые Node assert/harness по предметным областям рядом с существующими scripts: `scripts/game/checkArmyModel.mjs`, `checkFactionCatalog.mjs`, `checkBattleMapping.mjs`. Названия предлагаемые; использовать имеющийся способ компиляции harness, не устанавливать runner ради этого шага. Старые scripts, fixtures и baseline не переписывать ради новых правил.

Обязательные команды: `npm run typecheck`, `npm run test:simulation`, `node scripts/simulation/checkFormation.mjs`, `checkCombat.mjs`, `checkBehavior.mjs`, `checkCoreSequence.mjs` (последние три также с префиксом `node scripts/simulation/`), `npm run test:integration`, `npm run test:architecture`, `npm run test:rendering`, `npm run regression`, `npm run build`. Новые game-checks запускаются дополнительно. Браузерные scripts только по отдельному запросу пользователя; Node rendering-check не проверяет WebGL/FPS.

Порядок поставок: домен/каталоги → индивидуальные определения с неизменной регрессией → независимый setup/binding → settlement/reset → visual adapter и DTO → согласованные механизмы army-v1. Нельзя объявить полный игровой цикл готовым до последнего пункта и принятия открытых решений. Каждый промежуточный шаг остаётся тестируемым без ECS, новой Simulation или переписывания Integration.
