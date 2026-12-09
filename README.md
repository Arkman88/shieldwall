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
