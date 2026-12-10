# Преобразование армии в бой и обратно

## Расширение существующего входа

В `simulation/setup/armySetup.ts` предлагается превратить ArmySetup в discriminated union: старую форму без mode сохранить как LegacyArmySetup (`mode?: 'legacy'`), новую обозначить `mode: 'prepared'`. Поля старого шаблона и armySize действуют только для legacy. Это совместимое расширение входа для существующих вызовов, а не параллельная система симуляции.

```ts
// Все типы этого блока принадлежат simulation/setup: без game IDs.
type PreparedUnitSetup = {
  spawnKey: string
  kind: string
  definition: UnitDefinition
  hp: number
  formationOffset: { x: number; z: number }
}
type PreparedGroupSetup = {
  spawnKey: string
  anchor: { x: number; z: number }
  units: readonly PreparedUnitSetup[]
}
type PreparedArmySetup = {
  mode: 'prepared'
  ruleset: 'legacy-prototype' | 'army-v1'
  sides: Record<Side, { groups: readonly PreparedGroupSetup[] }>
}
```

`spawnKey` — непрозрачный ключ входа, не новый игровой класс; runtime не интерпретирует его. `armySize` пока остаётся обязательным в SimulationConfig для совместимости, но prepared-путь берёт численность исключительно из sides и никогда не ограничивает ею состав. Unit/behavior dictionaries остаются: для каждого technical kind есть BehaviorDefinition, а старый каталог UnitDefinition нужен legacy-пути.

Новый путь использует тот же `resetSimulation` и расширенный `createArmyState`. Перед мутацией context проверяется весь input. Обход: blue затем red; внутри — порядок групп и воинов из подготовленного снимка. `nextId`/`nextGroupId` назначают локальные числовые IDs, существующий createUnitState создаёт каждый объект; после этого prepared-путь устанавливает definition и checkpoint hp/max. Группы получают прежние поля bounds/engaged/contactRatio/combatUntil с начальными значениями, membership содержит runtime IDs. Строятся `unitById`, spatial index, bounds; occupancy готовится существующим tacticalTick. Legacy reset, в том числе сохранение occupancy до первого tick, не меняется. Prepared reset не наследует occupancy чужого боя.

Фактический `createSimulation(config)` уже создаёт один SimulationContext и ровно один раз вызывает resetSimulation(context, config). Для prepared следует расширить этот же путь: сразу передать подготовленный config, без предварительного legacy-боя, второго контекста и повторного начального reset. Источник IDs — возвращаемый reset mapping: расширить возврат resetSimulation с void до `SimulationSetupResult` (вызовы, игнорирующие возврат, остаются допустимы). Для legacy возвращаются пустые bindings; для prepared — пары spawnKey/runtimeId и groupSpawnKey/runtimeGroupId. Integration не предсказывает IDs отдельной нумерацией.

Чтобы получить mapping первого запуска, предлагается необязательный второй аргумент createSimulation — options с `onSetup?: (result: SimulationSetupResult) => void`. createSimulation передаёт туда результат своего единственного reset после полной инициализации и по-прежнему возвращает SimulationContext; существующий вызов с одним аргументом сохраняется. Callback только передаёт результат setup, не запускает шаги/reset. При следующих боях в существующем контексте Session непосредственно использует результат resetSimulation. Дополнительная runtime-система или composition root не нужны.

## Индивидуальный UnitDefinition

Предлагаемое расширение `UnitState`: `definition?: UnitDefinition`, присутствует у prepared-воинов. Legacy createUnitState и путь назначения старых полей сохраняются. Новый чистый helper `simulation/definitions/resolveUnitDefinition.ts` выбирает `unit.definition` при наличии, иначе `context.config.unitDefinitions[unit.kind]`. Это один resolver чтения существующего контракта, не новый stats pipeline. Game resolver рассчитывает числа; runtime resolver только выбирает готовый definition.

Все чтения параметров конкретного бойца переводятся на этот helper, включая **цель** атаки и separation, а не только атакующего:

- `combat/tryAttack.ts`, `core/updateUnitStep.ts`;
- `behavior/decide.ts`, `behavior/targetSelection.ts`, `behavior/targetApproachPoint.ts`;
- `formation/updateBattleGroups.ts`;
- `movement/navigation/approachPoint.ts`, `movement/separate.ts`;
- `perception/collectVisible.ts`.

BehaviorDefinition продолжает разрешаться по technical kind. Два swordsman с разными характеристиками могут иметь kind=infantry и разные definition; два кавалериста разных классов — kind=cavalry. Не генерировать kind для каждого экземпляра/эволюции. `classId`/factionId остаются в binding/UI, диагностика по kind по-прежнему описывает технические основы и не считается игровой аналитикой классов.

## Подготовка сторон и bindings

```ts
// Эти DTO принадлежат game/battles и integration, не Simulation Core.
type BattleParticipant = {
  armyId: string
  unitInstanceId: string
  factionId: FactionId
  classId: ClassId
  side: Side
  runtimeId: number
}
type BattleArmyRevision = {
  armyId: string
  rosterRevision: number
  formationRevision: number
}
type BattleBinding = {
  battleId: string
  gameDataVersion: string
  armyRevisions: readonly BattleArmyRevision[]
  participants: readonly BattleParticipant[]
  groups: readonly {
    armyId: string
    groupId: string
    side: Side
    runtimeGroupId: number
  }[]
}
```

В `armyRevisions` находятся ровно две записи с уникальными armyId — по одной на каждую участвующую постоянную армию. `rosterRevision` снимается с ArmyRoster.revision, `formationRevision` — с ArmyRoster.formationRevision. Каждая сторона через participants/groups однозначно связана со своей записью. BattleResult переносит обе записи из binding без пересчёта по текущему roster. Равенства ревизий разных армий не требуется.

1. Контроллер получает игрока Руси и отдельный enemy roster Орды, созданный из данных encounter. Никакого чтения состава игрока для генерации противника. Encounter не зависит от силы игрока; будущий множитель поражения меняет только явно выбранный источник урона врага.
2. На безопасной границе применяются готовые приобретения и pending следующего боя, разрешаются effective stats/behavior/visual и все capability requirements. Снимок входа не хранит ссылки на изменяемые массивы roster.
3. Для каждой стороны выбираются **все** alive+eligible не retired, один раз. Dead текущей попытки не участвуют. Пустой roster допустим до найма, но игровой старт пустой стороны блокируется явно, а не использует legacy winner=red. Одновременная гибель обеих сторон остаётся вопросом ruleset.
4. По постоянным группам готовятся локальные anchors/offsets. `formationSlot` уже складывает anchor+offset, `groupSlot` находит группу. В runtime позиция = anchor+offset, начальные vx/vz=0. Преобразование координат red применяется к её собственному layout. Группы dead-only остаются в roster, но не создают пустые runtime groups.
5. Проверяются placement и completeness. Каждому экземпляру выдаётся уникальный spawnKey; reset возвращает runtime IDs, по ним строится binding. Инварианты: bijection по участникам, уникальность runtime IDs в контексте, принадлежность runtime стороны, ровно одна runtime группа на участвующую постоянную группу. Ключ lookup постоянного бойца включает armyId; runtime ID сам по себе между боями ничего не означает.
6. Integration хранит lookup runtimeId→participant и обратный lookup (armyId,unitInstanceId)→runtimeId; они производные от binding. Runtime IDs допустимо повторять в следующем бое только с новым battleId. Renderer, observer и UI используют binding этой генерации.

Deep copy входных definition/arrays принадлежит reset: два contexts и две стороны не разделяют изменяемые параметры. Все игровые модификаторы вычисляются до шага; runtime не импортирует faction/army/progression.

## Поддержка полных игровых параметров

`legacy-prototype` сохраняет текущий урон без защиты, cooldown лечения, standoff и knockback. Технические fixtures могут проверять mapping на этих механизмах с явно названным ограничением. Это не исполнение полного UNITS.md.

`army-v1` — предлагаемый идентификатор правил, требуемый для честного игрового запуска каталога. Подготовка проверяет таблицу поддерживаемых capabilities. Пока формулы armor/magic/crit не утверждены и не исполнены, такой вход возвращает `unsupported-capability`, а не запускает мага с нулевым физическим уроном. Все 20 записей могут существовать в техническом каталоге с исходными статусами из документа 02; это не одобряет proposed/unmapped-контент и не разрешает его игровой запуск. Помимо утверждения контента, игровой запуск требует подтверждённых фракционных значений; нейтральный режим допускается только в технических проверках. Создание обоих roster и headless mapping можно реализовать до полного боя.

Отталкивание конницы и пикинёров при первом контакте уже утверждено KB-001–008 и обязательно запрашивается через игровые requiredCapabilities. `kind=cavalry`/`kind=spearman` сам по себе не включает его; присутствие legacy push также не доказывает поддержку утверждённых сброса цели и прерывания атаки. Подготовка разрешает capabilities в параметры существующих боевых механизмов и передаёт их вместе с индивидуальным definition; конкретный DTO этих параметров уточняется перед реализацией исполнителя. Отсутствие исполнителя даёт `unsupported-capability`, без отключения обязательного правила.

Обязательные следующие согласования для army-v1: расчёт двух каналов урона и защиты/пробития, crit и RNG, дальность атаки относительно радиуса, heal cooldown и самолечение, радиус/vision всех основ, условия и сила push. Новые механизмы добавляются внутри существующих combat/behavior/movement, с тем же SimulationContext и шагом. Ruleset — временная явная граница совместимости baseline и новых правил, не отдельный движок и не ветка на каждую фракцию.

## Завершение после simulation batch

В `simulationStep` callback `onBattleFinished` вызывается после определения winner, но до onStepCompleted. В `advanceSimulationRunner` начатый accumulator batch продолжается даже после finished. Поэтому callback только устанавливает запрос завершения для текущих battleId/generation; не читает «окончательный» snapshot, не меняет roster, не вызывает reset/следующий бой.

Состояния controller: `prepared → running → finish-requested → settled`; отдельно `discarded`. Флаг finishPending текущей Session обслуживает публикацию UI и не является durable-защитой settlement. На `onFrame` после возврата advanceSimulationRunner:

1. Проверить активную generation и finished/finish-requested.
2. Снять точный финальный BattleResult из context.units и binding после всего batch.
3. Провалидировать полное соответствие input/result, вычислить patch roster без побочных эффектов.
4. Атомарно применить patch и receipt `(armyId,battleId)`; только затем статус settled, публикация UI и планирование следующего боя.
5. Если нужна автоматическая победная смена, после commit подготовить следующий input, сбросить runner accumulator, selection, diagnostics и renderer. Dispose и stale callbacks старой generation не меняют новый бой.

Core не требует изменения legacy семантики finished batch. Headless caller вызывает finalize только после собственного batch, следуя тому же контракту.

```ts
type BattleResult = {
  battleId: string
  gameDataVersion: string
  armyRevisions: readonly BattleArmyRevision[]
  winner: Side | null
  reason: 'elimination' | 'abandoned'
  participants: readonly {
    armyId: string
    unitInstanceId: string
    side: Side
    runtimeId: number
    alive: boolean
    hp: number
    maxHp: number
  }[]
}
type SettlementReceipt = {
  battleId: string
  armyId: string
  resultFingerprint: string
  rosterRevisionAfter: number
}
```

Источник результата — только финальный живой SimulationContext с неизменяемым binding; не округлённый diagnostics JSON, не BattleLog, не ограниченный UI snapshot. В результате должен быть каждый стартовавший участник, включая погибших. Неизвестный/повторный/пропущенный ID, неверная сторона, hp/max вне диапазона, несовместимая версия или несовпадение ревизий любой армии со снимком binding — ошибка всего settlement; не частичная запись. dead согласуется с alive=false и hp=0. Финальный результат фиксирует фактические потери до восстановления, поэтому поражение не стирает сведения о них.

Повтор с тем же battleId и тем же fingerprint возвращает receipt без мутаций. С тем же battleId и другим результатом — конфликт. Fingerprint рассчитывается по каноническому полному результату, с упорядоченными участниками и armyRevisions по armyId, включая обе ревизии каждой армии, и без округления чисел; криптографическая защита от клиента в scope не входит. Одного in-memory `Set` недостаточно для будущего save/load: roster patch и receipts должны сохраняться одним profile commit. При ошибке до commit разрешён повтор, после commit — повтор только читает receipt. Storage сейчас не реализуется.

## Потери и следующий бой

Settlement применяет только life/checkpoint участников. Он сохраняет текущие individualModifiers/improvementIds/evolutionIds и новых воинов, нанятых во время боя. Для каждой армии отдельно проверять точное совпадение armyId/rosterRevision/formationRevision результата с неизменяемым binding; пропущенная, повторная, чужая запись или подмена одной из ревизий отклоняет весь результат до записи любой армии. Увеличение текущего ArmyRoster.revision из-за разрешённых приобретений не требует равенства снимку и не является конфликтом само по себе. Текущая formationRevision должна сохранять снимок, поскольку перестройка в бою запрещена; допустимые изменения roster учитываются его владельцем отдельно для каждой армии, без общего номера версии. Команды удаления/перегруппировки участников заблокированы до завершения; изменения улучшений допустимы. При несовместимой структурной мутации транзакция отклоняется целиком.

После победы: dead остаются в roster и назначенных группах; alive получают полные effective max HP по базовому campaign recovery policy. Будущий талант заменяет policy восстановления, а не формулу смены max HP. Pending становятся eligible, распределяются по группам и включаются в следующий бой; без ручной перестройки схемы между победами. Следующий battleId всегда новый.

После поражения/abandon: результат потерь и receipt фиксируются, затем policy восстанавливает всех приобретённых не retired (включая погибших в предыдущих боях этой попытки) до полного HP; IDs, приобретения, формация сохраняются. Новая попытка стартует вручную с первого encounter. Политики золота/XP и роста урона врага принадлежат будущей кампании; settlement армии не начисляет повторно награды за убийства.

Discard технического боя инвалидирует generation и binding, очищает runtime/renderer, но не применяет потери. Следующий запуск заново разрешает актуальные модификаторы; не заменяет roster старым input и не теряет приобретения. Точный restart текущего боя после закрытия приложения — отдельное несогласованное требование, не следствие reset.

## Визуальное разрешение

`BattleRendererInput.getVisualDefinition` уже принимает ObservedUnit. Integration передаёт callback:

`runtimeId → BattleBinding participant → UnitInstance → factionUnit.visualId + class.visualId + evolution visual overlays → UnitVisualDefinition`.

Контракт game-части: `ResolvedVisualRef { baseVisualId, overlayIds, revision }`, без Three.js. Rendering-адаптер разрешает ссылки в существующий UnitVisualDefinition; faction definition также может задавать palette visualId. Эволюция меняет overlays/revision, не unitInstanceId/classId. Результат кэшируется по visual key/revision и effective radius; callback возвращает стабильный объект между изменениями. unitRenderer уже заменяет visual по изменению ссылки и освобождает scope. На reset при повторении runtime IDs обязательно сбрасываются визуальная история и binding generation.

Физический radius берётся из effective definition и согласуется с отображаемым размером, а не независимо дублируется в каталоге. Прототипный procedural вид допустим как явная временная ссылка. Никакого GLTF loader или импортов game-домена в Rendering не требуется; Integration соединяет каталоги и существующий callback.
