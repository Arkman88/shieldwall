# SHIELDWALL — корпоративные машинные цивилизации

Существующий PvE Autobattler адаптирован к Земле после исчезновения человечества. В каталоге девять корпоративных ИИ. Доступны две стартовые фракции: ИНДЕКС / КУЗЬМА и NVIDRA / NEXUS, по десять машин у каждой. Утверждённый состав ИНДЕКС занимает прежние позиции второй игровой фракции с сохранением баланса. AMAZEON остаётся в справочнике мира. Бой, баланс и прогрессия используют существующую механику; каталог и новый прогресс используют корпоративные ID. Меню, миссии, карточки машин, отчёты и 140 технологических протоколов получили новую терминологию.

**Визуальная адаптация не завершена:** у всех 20 машин ИНДЕКС и NVIDRA подключены движение, атака и попадание из пользовательских листов, масштаб ×2. Ремонтные машины имеют анимацию восстановления союзников. Непрозрачные подложки обработаны, кадры используют альфа-канал. Отдельные кадры блока и отключения ещё не предоставлены. Средневековые спрайты удалены. [Проверки и недостающие материалы](docs/SCIFI_ADAPTATION.md).

[Художественная библия девяти корпораций](docs/SCIFI_ADAPTATION.md#художественная-библия-девяти-корпораций) — обязательный источник силуэтов, инженерных принципов и правил утверждения концептов. ИНДЕКС / КУЗЬМА подключён как стартовая фракция с утверждёнными машинами «Пробой», «Резак», «Молот», «Прицел», «Кассета», «Рывок», «Таран», «Кочевник», «Горн» и «Латка». [Стартовый состав и текущая реализация](docs/SCIFI_ADAPTATION.md#стартовый-состав).

```sh
npm install
npm run dev
npm run test:scifi
npm run test:progression
npm run build
```

Основной адрес `/` открывает выбор корпорации и кампании. Три стартовых контейнера дают первые машины; новые кампании содержат две главы по три миссии, в каждой 20 волн. Поставки, потери, ремонт, ресурсы, опыт и переходы между боями используют существующие механизмы. Числовые параметры остаются в статусе playtest.

Прогресс разработки хранится в localStorage под новым ключом `shieldwall:player:corporations-v1`. Старые сохранения не читаются и не мигрируются. Рабочие ID фракций — `nvidra` и `indeks`; машины имеют собственные ID, например `indeks:proboy`. Закрытая активная попытка считается поражением по текущим правилам.

Технологические протоколы используют существующее дерево из 140 эффектов; идентификаторы и формулы не изменены. Каталог эволюций остаётся пустым, как до адаптации.

Сохранённые сценарии: `/?scenario=army-v1`, `/?scenario=army-technical`, `/?scenario=legacy`. Старый baseline не изменяется. [Реализация, параметры и результаты проверок](docs/PROGRESSION_IMPLEMENTATION.md).

Браузерная проверка production:

```sh
npm run build
npx vite preview --host 127.0.0.1 --port 4173
# В другом терминале; Playwright устанавливается отдельно от зависимостей игры:
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs \
CHROME_EXECUTABLE='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
npm run test:progression:browser
```

Ниже сохранена историческая документация прототипа и предыдущих архитектурных этапов. Её утверждения о главном сценарии относятся к соответствующим старым версиям.

---

# Shieldwall Battle Prototype 0.5.5 — Movement Recovery

Three.js + TypeScript. Based on the previous 0.3 prototype.

## Run
```bash
npm install
npm run dev
```
Checks:
```bash
npm run typecheck
npm run build
```

## New in 0.4
- Per-unit tactical awareness decisions on a one-second cadence, staggered across entities.
- Immediate state invalidation when a target dies; contact/combat continues on the fixed simulation tick.
- Internal pointy-top hex grid used for navigation only. Units still move freely in world space.
- Per-unit visible-hex set based on a class-specific vision radius.
- Local enemy and ally discovery through visible cells.
- A* path planning over hex cells with a soft cost for occupied cells.
- Route following separated from tactical decisions and fixed-step physical movement.
- Select a unit and enable Diagnostics to inspect its current route and visible hex boundaries.
- Configurable 20v20, 50v50 and 100v100 battles.

## Deliberate prototype limits
- Visibility currently uses radius only; no line-of-sight occlusion by terrain or units.
- Hex occupancy is a soft navigation cost, not a hard reservation system.
- Pathfinding is a bounded A* over the arena and can fail to find a route in crowded conditions.
- The tactical cadence is staggered per unit over a one-second window. Critical target death is handled immediately; more event-driven reactions can be refined.
- The prototype's unit stats are placeholders, not approved Shieldwall balance data.
- Healer target selection and combat are basic and need dedicated validation.
- This version is an architectural experiment; do not treat it as production-ready or as proof of guaranteed reachability.

## Debugging
Enable **Диагностика**, then click a living unit:
- cyan line: its planned route;
- green hex outlines: its current visible hex set;
- inspector: target, route length, visible hex count and time to next tactical decision.


## 0.4.1 pursuit adjustment
- Units no longer lose a living assigned target merely because it momentarily leaves their visible-hex set.
- When no target has been detected yet, units use the nearest opposing unit as a march objective rather than marching toward a fixed X coordinate.
- Route following uses a short look-ahead along the hex path to reduce cell-to-cell zig-zagging.
- This is a pursuit/approach tuning pass; visibility still gates initial target acquisition, while combat and target retention remain simple prototype logic.


## 0.5 — Battle-group movement
- Each army is divided into small technical battle groups (a file across the army frontage per group); this is not a new gameplay commander or command hierarchy.
- Groups advance toward the opposing army's live center and preserve their local formation offsets while marching.
- Units acquire nearby enemies only when they reach a closer engagement threshold; archers use their weapon range.
- On contact, individuals select and fight nearby opponents, but have a leash around their group to avoid chasing targets across the whole battlefield.
- Units without an active target return to their group's moving formation slot.
- Group anchors stop advancing when their members reach the contact line.
- The existing hex route and visibility systems remain available for individual engagement movement.

- Group anchors preserve their lateral lane and advance along the front axis; they do not converge toward the battlefield center.
- Group movement halts at the contact threshold while individual members engage; healers can still follow ally-support routes.

## 0.5.1 — Spatial broad phase and group bounds
- Battle groups now expose a world-space AABB-style descriptor: `pos: { x, y, z }` and `size: { x, y, z }`, recalculated from living members.
- Group contact checks first compare expanded group bounds; individual proximity checks run only for potentially interacting groups.
- A spatial hash narrows per-unit visibility candidate queries while preserving the hex visibility test as the final filter.
- Unit separation uses a spatial broad phase instead of comparing every living unit with every other living unit on every fixed step.
- Unit ID lookups use a map instead of repeated full-array searches for active targets and group members.
- A group no longer stops because of a single nearby member: contact requires at least two members (or 20% for larger groups) to be inside the local contact distance.
- The tactical decision cadence, hex navigation, individual target selection, combat rules and rendering loop are unchanged.


## 0.5.2 — Simulation speed control
- Added selectable 1×, 2× and 4× simulation speed.
- Acceleration is implemented by advancing more fixed 20 Hz simulation steps per rendered frame.
- Rendering remains on its independent requestAnimationFrame loop; visual frame rate is not multiplied.
- Tactical decisions, movement, attacks, healing, cooldowns and battle time all advance consistently with simulation time.
- Pause and reset behavior remain unchanged; selected speed is preserved when starting a new battle.


## 0.5.3 — Contact persistence and reacquisition

- Battle groups retain a short combat-memory window after real unit contact.
- Group broad-phase candidate range is wider than the exact unit-contact distance.
- Individual fighters can reacquire enemies across a wider vision-based range while their group is in recent combat.
- Units briefly investigate their last observed enemy position after knockback or a temporary visibility gap.
- A single contact still does not freeze the whole group; the existing multi-member engagement threshold remains in place.
- Existing fixed-step simulation and 1×/2×/4× speed controls are unchanged.


## 0.5.4 — Engagement completion and soft leash

- Group movement no longer stops when only a small front portion has made direct contact.
- Group readiness is based on how many living members are within a practical enemy-acquisition distance; the group anchor stops only when every living member is ready.
- Recent group combat memory is refreshed while members are approaching the enemy, not only after direct melee contact.
- Fighters have a wider soft leash (9.5 world units; archers 13) so a valid target route is not immediately cancelled by formation-slot correction.
- The fixed 20 Hz simulation, one-second staggered tactical decisions, spatial broad phase, A* navigation, and 1×/2×/4× controls are preserved.


## 0.5.5 — Movement recovery
- Battle groups now stop only when every living member reaches close-contact range (4.6 world units), not merely the wider approach-detection radius.
- The wider approach radius still refreshes group combat memory but no longer freezes the group.
- If A* returns an empty or exhausted route while a fighter has a living target, the fighter uses direct steering toward its calculated approach point instead of remaining stationary.
- Last-known-contact movement also has a direct-steering fallback when its route is unavailable.
- Existing fixed-step simulation, tactical cadence, spatial index and 1x/2x/4x speed controls are retained.


## Диагностический лог (0.6.0)

Во время боя автоматически записывается телеметрия раз в игровую секунду. Кнопка «Скачать лог» сохраняет JSON с настройками боя, скоростью симуляции, состоянием каждого живого бойца (цель, маршрут, дистанции, перемещение, неподвижность), состоянием групп и счётчиками атак, убийств, отталкиваний, лечения, решений и ошибок поиска пути. Хранится до 1200 последних игровых секунд. Для анализа достаточно отправить JSON-файл.

В срезах 0.6.0 сохранены прежние поля и добавлены причины поведения и остановки,
дальность и готовность атаки, последнее тактическое решение с игровым временем.
`attackRange` — дальность класса; `inAttackRange` использует фактическую проверку боя
с прибавкой 0.45 радиуса цели. `attacking` соответствует удару или существующему
`attackFlash`, `holding_attack_range` — ожиданию следующей атаки в пределах дальности.
`lastDecisionTime` равен `null` до первого решения.

`movementBlockedDuration` измеряется после движения и разделения бойцов: перемещение
меньше 0.12 единицы в секунду при наличии задачи движения. `blocked` становится
истинным после 0.5 игровой секунды такого состояния; остановки для атаки исключены.
`stuck` сохранён в формате и теперь равнозначен `blocked`: намеренная остановка для атаки не считается зависанием.
`path_unavailable` фиксируется только при фактической остановке следования по
отсутствующему/исчерпанному маршруту; отказ A* с прямым движением не считается блокировкой.
Если причину остановки нельзя установить достоверно, используется `unknown`;
наличие контакта само по себе не приписывает причину `collision` или `separation`.

`classes` содержит для каждого из пяти классов события `attacks`, `kills`,
`attackStops` за интервал с прошлого среза и текущее количество `blocked`.
`attackStops` считает входы в ветку удержания дальности, включая первый вход;
повторные кадры ожидания не увеличивают счётчик. Группы дополнены `attacking`,
`holdingAttackRange`, `blocked`, `withoutTargets`; прежний `moving` сохранён.
Игровые правила и частоты обновления не изменены.

Исправление диагностики зависаний:
- В старых логах `route_endpoint_reached` отмечает остановку у последнего узла.
  Теперь при достижении последнего узла в пределах прежнего порога 0.18 маршрут
  очищается, а активная задача в том же шаге передаётся существующему прямому движению.
  Завершённый участок запоминается по идентификатору цели и конечному гексу: пока
  они прежние, повторный A* не запускается. При смене цели или конечного гекса
  построение маршрута снова разрешено. A*, пороги, скорости и движение групп сохранены.
- Позиция `lastKnownTarget` помнит сторону источника. Позиция раненого союзника
  больше не включает преследование последнего известного противника раньше лечения.
- Отталкивание сохраняет назначенную живую цель. Сброс маршрута и физика отталкивания
  сохранены; погибшие, отсутствующие и союзные цели по-прежнему инвалидируются.
- `engaged` и `contactRatio` описывают ближний контакт в пределах 4.6, а не наличие
  любой атаки. `engaged` требует контакта всех живых участников и управляет остановкой
  якоря группы. Для дальнего боя используются отдельные `attacking` и
  `holdingAttackRange`; семантика и перемещение групп сохранены.

## Постоянные армии Руси и Орды

`npm run dev`, затем `/?scenario=army-technical` запускает две независимые постоянные
армии через существующие BattleSession, Simulation Core, store и Renderer.
Обычный URL сохраняет legacy-прототип. Это технический encounter, а не состав кампании:
нейтральные бонусы, технические radius/vision из прототипа, существующий физический
урон без расчёта защиты и критов. Лечение prepared-воинов использует отдельные 8 м / 1 с.

`createArmyProfile` / `createArmyRoster` создают профиль и составы;
`createArmyCommander` владеет наймом, группами, улучшениями и восстановлением.
При найме вызывающая сторона передаёт генератор постоянных уникальных IDs.
Новые группы и пополнения получают явное размещение: автоматическое распределение
не вводится без согласованной формулы. Не назначенные в группы приобретения сохраняются
в явной очереди размещения; подготовка требует разместить каждого из них. Неудачная подготовка возвращает все диагностики,
не обрезает состав и не меняет roster.

`createArmyBattleController` подготавливает обе стороны, связывает постоянные IDs с
назначенными ядром runtime IDs, собирает результат после batch и применяет settlement
с receipts обеих армий. `BattleSession.nextArmyBattle(battleId)` запускает следующий бой;
`abandonArmyBattle()` применяет поражение. В техническом режиме существующий `reset()`
делает discard. Результат доступен через `getBattleResult()` и snapshot/store;
`getArmyProfile()` возвращает отдельную копию. Победа сохраняет погибших и восстанавливает
выживших, поражение восстанавливает всех не retired. Повтор settlement не меняет армию.

`serializeArmyProfile` и `parseArmyProfile` обеспечивают проверенный JSON round-trip
вместе с receipts. Сохранение во время боя — межбоевой checkpoint с приобретениями,
без потерь текущего runtime; точное продолжение незавершённого боя не поддерживается.
Storage и localStorage не подключены.

Каталог содержит все 20 строк Руси/Орды и 13 classId. Строки остаются `unmapped`,
UNIT-001–007 — `approved`, UNIT-008 — `proposed`; бонусы фракций — `unconfirmed`.
Без явного playtest-режима неутверждённый контент по-прежнему отклоняется.
`/?scenario=army-v1` разрешает внутренний плейтест всех 20 записей без изменения
их статусов: по 100 воинов Руси и Орды, нейтральные стартовые фракционные бонусы,
технические radius/vision из существующего каталога движка.
`/?scenario=army-technical` сохраняет прежний ограниченный технический encounter.
Live-изменение radius/vision пока возвращает отдельную ошибку.

`npm run test:army` проверяет доменную модель, обе стороны, полный headless-бой,
settlement, восстановление, следующие бои, DTO, отказы и существующую production-сессию
с заглушённым GPU. Браузер, WebGL и FPS эта проверка не подтверждает.

### Внутренний плейтест army-v1

Бой запускается кнопкой «Начать бой». Доступны пауза, продолжение, завершение попытки
как поражение и следующий бой после settlement. Ручного ускорения в этом режиме нет.
Выбор бойца показывает фракцию, класс, постоянный ID и индивидуальные характеристики.
Процедурные модели различаются оружием, головными уборами и конницей. Круги под бойцами:
красный — урон, зелёный — лечение, золотой — крит, синий — отталкивание.

`simulation/rules/armyV1Rules.ts` хранит общий стартовый ruleset. Физический и магический
каналы независимы; каждый рассчитывается как `raw * 100 / (100 + max(0, defense - penetration))`.
Один seeded RNG-бросок на атаку; крит применяется до защиты. Первый физический контакт
пикинёра/конницы — отдельное событие до атак, с прерыванием атаки и сбросом цели жертвы,
без повторного импульса той же пары. Ordinary spearman не наследует его от technical kind.
Legacy-прототип сохраняет прежние правила и baseline. Army-v1 останавливается
на точном терминальном шаге; BattleResult и RNG-state совпадают при 30/60/144 Гц.

`npm run test:army-v1` проверяет формулы, RNG, первый контакт, сопротивление,
наблюдателей фактического урона, визуальные сигналы, смешанные/магические/лечащие/стрелковые
составы и полный бой 200 воинов. `npm run test:army-v1:browser` проверяет именно production
на `http://127.0.0.1:4173/?scenario=army-v1`; перед ним нужны `npm run build` и
`npx vite preview --host 127.0.0.1 --port 4173`. Как и штатный browser runner, он поддерживает
`PLAYWRIGHT_MODULE` и `CHROME_EXECUTABLE`. Отчёт и изображения записываются в
`diagnostics/army-v1/` (локальные артефакты, исключены из Git).

Утверждённый баланс лекарей Руси и Орды: 10 ОЗ за действие, дальность 8 м,
интервал 1 с; остальные характеристики сохранены. Для состава «2 копейщика + 2 лекаря»
с каждой стороны зафиксирован baseline: seed 1 — 26,65 с / победа Орды,
seed 77 — 26,75 с / победа Орды, seed 20261210 — 39,6 с / победа Руси.
Изменение не доказывает завершение при любом количестве лекарей; остальные составы
требуют собственных проверок баланса. Таймер и дополнительные механики не добавлены.
Live-изменение radius/vision и постоянное хранилище остаются вне текущей реализации.

Приложение загружается лениво; React и Three.js выделены в отдельные кешируемые chunks.
Суммарная загрузка игровой сцены всё равно включает Three.js; его chunk превышает
500 КБ без сжатия, поэтому предупреждение Vite сохраняется. Ускорение полной загрузки
от одного только разделения bundle не заявляется.

<details>
<summary>Файлы завершения army-v1</summary>

Изменены:

- `README.md`
- `docs/UNITS.md`
- `package.json`
- `scripts/army/checkArmy.mjs`
- `src/app/App.tsx`
- `src/app/main.tsx`
- `src/app/style.css`
- `src/data/factions/factions.ts`
- `src/game/battles/battleTypes.ts`
- `src/game/battles/prepareBattle.ts`
- `src/integration/battleSessionTypes.ts`
- `src/integration/createArmyBattleController.ts`
- `src/integration/createBattleSession.ts`
- `src/integration/resolveFactionVisual.ts`
- `src/integration/simulationRunner.ts`
- `src/rendering/animation/animationController.ts`
- `src/rendering/units/createUnitVisual.ts`
- `src/rendering/units/unitVisualDefinition.ts`
- `src/rendering/units/unitVisualState.ts`
- `src/simulation/behavior/targetApproachPoint.ts`
- `src/simulation/behavior/targetSelection.ts`
- `src/simulation/combat/applyDamage.ts`
- `src/simulation/combat/tryAttack.ts`
- `src/simulation/combat/tryHeal.ts`
- `src/simulation/core/resetSimulation.ts`
- `src/simulation/core/simulationContext.ts`
- `src/simulation/core/simulationStep.ts`
- `src/simulation/core/updateUnitStep.ts`
- `src/simulation/entities/units/unitState.ts`
- `src/simulation/movement/navigation/approachPoint.ts`
- `src/simulation/observation/combatObserver.ts`
- `src/simulation/perception/collectVisible.ts`
- `src/simulation/setup/armySetup.ts`
- `src/simulation/setup/cloneArmySetup.ts`
- `src/simulation/setup/createPreparedArmyState.ts`
- `src/simulation/setup/validatePreparedSetup.ts`
- `src/ui/components/BattleControls.tsx`
- `src/ui/components/BattleScreen.tsx`
- `src/ui/components/UnitInspector.tsx`

Добавлены:

- `scripts/army/checkArmyBrowser.mjs`
- `scripts/army/checkArmyV1.mjs`
- `src/integration/createArmyV1Scenario.ts`
- `src/simulation/combat/calculateArmyDamage.ts`
- `src/simulation/combat/updateContactKnockback.ts`
- `src/simulation/rules/armyV1Rules.ts`
- `src/simulation/rules/nextBattleRandom.ts`
- `vite.config.ts`

</details>


Расширение классов, фракций, кампаний, способностей и сохранение текущего прогресса: [руководство по каталогам](docs/game-design/EXTENSIBILITY.md). Проверка: `npm run test:extensibility`.

Первый тактический поход: [маршруты, разведка и результаты боёв](docs/game-design/TACTICAL_CAMPAIGN.md). Проверки: `npm run test:tactical`, `npm run playtest:tactical`.

Актуальная структура: [главы и миссии по 20 волн, боссы и конечная победа](docs/game-design/CAMPAIGN_MISSIONS.md). Проверка: `npm run test:missions`.
