# Контракты фракций, классов и характеристик

Статус: предлагаемые TypeScript-контракты, не внесённый код. Все ID ниже — новые предлагаемые стабильные IDs; совместимость с Game Graph Editor не заявляется. После принятия ID не переименовываются без миграции gameDataVersion.

## Единый боевой контракт

Основой остаётся `src/simulation/definitions/unitDefinition.ts`. Не вводить второй боевой интерфейс с теми же числами в других единицах. Сохраняются обязательные hp/dmg/speed/range/rate/radius/vision, heal?/push?. Предлагаемые дополнительные опциональные поля того же UnitDefinition:

```ts
// Добавления к существующему UnitDefinition, не отдельная схема.
magicDmg?: number
armor?: number
magicResistance?: number
critChance?: number
critMultiplier?: number
evasionChance?: number
blockChance?: number
armorPenetration?: number
magicPenetration?: number
healRange?: number
healRate?: number
blessingPower?: number
abilityCooldownSeconds?: number
pushResistance?: number
```

Отсутствующее поле означает «не определено/нет исполнителя», а не утверждённый ноль. Добавление схемы не реализует защиту, магию, крит или способности. Для старого прототипа сохраняется прежний applyDamage(dmg); новые поддерживаемые возможности выбираются явно через runtime ruleset (см. документ 03). Запрещено молча складывать dmg+magicDmg или игнорировать armor, объявляя это полным игровым балансом.

`EffectiveStats` — readonly разрешённый **существующий UnitDefinition**, а не альтернативный набор: `type EffectiveStats = Readonly<UnitDefinition>`. Полноту полей, требуемых конкретным ruleset, проверяет подготовка на границе контента. Каждый runtime-воин получает отдельный разрешённый definition. Кэш можно разделять только для неизменяемых значений; live-обновление заменяет definition конкретного экземпляра.

Для неизвестных параметров исходных данных использовать диагностический список `UnresolvedStat` (ключ UnitDefinition, source, reason); не включать NaN/null/TODO в готовый definition. Неполные draft-записи допустимы в проектном каталоге, но не в принятом входе Simulation.

## Единицы и преобразования

Предлагаемая физическая конвенция первого игрового ruleset: 1 world unit = 1 м, время = секунды. Существующие числа прототипа сохраняются отдельно; их визуальный масштаб сам по себе не доказывает метры.

| Поле | Вход UNITS.md | UnitDefinition / правило | Статус |
|---|---|---|---|
| hp | ОЗ | hp, max при spawn | Данные есть |
| dmg / magicDmg | Физ./маг. урон за удар | Раздельные каналы, не сумма | Для магии нужен исполнитель |
| armor / magicResistance | Числа защиты | Без конвертации; формула снижения отдельно | Формула не утверждена |
| rate | Атак/с A | 1/A секунд; A>0; без округления | Например 1.1 → 0.909090…; 0.73 → 1.369863… |
| speed | м/с | world units/с при масштабе 1:1 | Не брать старый speed как множитель |
| range | м | world units, расстояние центров | Legacy tryAttack добавляет radius цели *0.45; точную семантику края утвердить |
| radius | Нет | Физический радиус в метрах | Не выводится из HP, mounted или range; требует определения |
| vision | Нет | Радиус видимости в world units, затем гексовая дискретизация collectVisible | Нужна политика: обзор не должен скрывать поддержку/атаку на допустимой дальности |
| heal | 20 ОЗ/действие у лекаря | 20 за успешное лечение, cap target.max | У остальных 0 по каталогу |
| healRange / healRate | 8 м; 1 лечение/с | 8; 1/1=1 с | Не копировать attack rate лекаря 1/0.6 в лечение |
| push | Нет чисел | Legacy безразмерная сила, импульс min(2.6,push*1.9) world units/с | Не метры отталкивания; нет подтверждённого переноса |
| pushResistance | Нет чисел | Независимый параметр, формула/шкала не утверждены | Не масса и не radius |
| critChance / critMultiplier | 5%; 1.5 | 0.05; 1.5 | У всех по заголовку каталога; исполнителя нет |
| evasion/block/penetration/blessing/abilityCooldown | Нет | Вероятности 0..1; cooldown в секундах; остальные шкалы требуют определения | Нельзя придумывать значения |

В `tryHeal` сейчас дальность <2 и единый cooldown; в `updateUnitStep`/`decide` поддержка также должна учитывать healRange, а не только заменить одну константу. Предложение: отдельный `healCooldown` в UnitState для нового ruleset; attack cooldown сохраняется. Политика одновременной готовности — приоритет support-wounded, одно действие за шаг. Запрет самолечения, уже существующий в коде, остаётся legacy-ограничением; его утверждение для игрового ruleset открыто.

## Общий класс и каталог фракции

```ts
type FactionId = 'rus' | 'mongol-horde'
type ClassId =
  | 'swordsman' | 'spearman' | 'pikeman' | 'axeman' | 'maceman'
  | 'archer' | 'thrower' | 'light-cavalry' | 'heavy-cavalry'
  | 'horse-archer' | 'mage' | 'priest' | 'healer'
type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'
type FactionUnitId = string // канонически `${factionId}:${classId}`
type VisualId = string
type BehaviorId = string // ключ существующего каталога BehaviorDefinition

type UnitClassDefinition = {
  id: ClassId
  name: string
  role: 'melee' | 'ranged' | 'mounted-melee' | 'mounted-ranged' | 'support'
  technicalKind: string
  behaviorId: BehaviorId
  visualId: VisualId
  requiredCapabilities: readonly string[]
}

type FactionUnitDefinition = {
  id: FactionUnitId
  factionId: FactionId
  classId: ClassId
  name: string
  rarity: Rarity
  baseStats: UnitDefinition
  visualId: VisualId
  source: {
    document: 'docs/UNITS.md'
    section: string
    row: string
    ruleIds: readonly string[] // UNIT-001–008, только при подтверждённой привязке
    approval: 'approved' | 'proposed' | 'unmapped'
  }
}

type FactionDefinition = {
  id: FactionId
  name: string
  description: string
  units: Readonly<Partial<Record<ClassId, FactionUnitDefinition>>>
  features: readonly { id: string; description: string; modifierIds: readonly string[] }[]
  combatModifiers: readonly StatModifier[]
  economyModifierIds: readonly string[]
  modifierValuesStatus: 'unconfirmed' | 'approved'
  visualId: VisualId
  contentStatus: 'draft' | 'approved'
}
```

`units` одновременно определяет доступность и базовые параметры воинов фракции. Нет второго рассинхронизируемого availableClasses. `behaviorId` разрешается в уже существующий BehaviorDefinition, который сохраняет rules/support/formationLeash/targeting; классы с новой механикой требуют capability, а не новой TS-иерархии.

UnitClassDefinition определяет только общую техническую основу, роль, поведение, визуальные ссылки и требуемые capabilities. Он не содержит базовых боевых чисел и не зависит от Руси либо другой фракции. FactionUnitDefinition.baseStats содержит полный базовый набор конкретного класса конкретной фракции, выраженный существующим UnitDefinition. FactionDefinition задаёт особенности и дополнительные модификаторы. Resolver: factionUnit.baseStats → faction.combatModifiers → individual → talents → evolutions. Боевой интерфейс остаётся один — UnitDefinition; EffectiveStats только его readonly-представление.

Строки UNITS.md заданы как базовые **без бонусов фракций**. Неизвестные технические параметры не восполняются из другой фракции или legacy kind. Все 20 строк могут присутствовать в техническом каталоге как draft-входные данные; до заполнения обязательных полей UnitDefinition и проверки capabilities такая строка не является готовым к runtime FactionUnitDefinition. Draft-ввод использует Partial<UnitDefinition> и список unresolved полей на границе подготовки, без второго боевого интерфейса.

Нельзя повторно накладывать «примерные 5% Орды» на числа таблицы. Отдельные боевые/экономические бонусы не заданы: списки остаются draft/неопределёнными до согласования. Поддержка StatModifier не означает утверждения его игровых значений. `modifierValuesStatus=unconfirmed` сохраняется для Руси и Орды до отдельного согласования. Пустые списки допускаются только в явно обозначенном нейтральном режиме технических проверок; игровой запуск не трактует их как утверждённое отсутствие бонусов и не повышает contentStatus автоматически. Особенности, преимущества и недостатки не выдумываются; описания фракций должны явно сообщать о неготовности этих данных.

## Полнота первых двух каталогов

В scope 20 строк, 13 общих classId, 20 уникальных factionUnitId. Таблица — точная сверка UNITS.md, не новый баланс. HP/P/M/A/MR = здоровье/физический урон/магический урон/физическая защита/магическая защита. Числа атак здесь ещё действий/с.

| Фракция:classId | Редкость | HP/P/M/A/MR | Атак/с | Дальность, м | Скорость, м/с | Техническая основа |
|---|---|---|---:|---:|---:|---|
| rus:swordsman | uncommon | 150/15/0/35/10 | 1.1 | 1.2 | 2.2 | infantry |
| rus:spearman | common | 100/12/0/15/5 | 1 | 1.8 | 2.5 | spearman |
| rus:pikeman | rare | 120/20/0/20/5 | 0.7 | 3 | 1.9 | spearman |
| rus:axeman | uncommon | 110/28/0/10/5 | 0.8 | 1.4 | 2.4 | infantry |
| rus:archer | common | 60/10/0/5/5 | 0.8 | 12 | 2.3 | archer |
| rus:light-cavalry | rare | 140/18/0/15/5 | 1.2 | 1.8 | 4.5 | cavalry |
| rus:heavy-cavalry | epic | 220/35/0/45/10 | 0.7 | 2 | 3.5 | cavalry |
| rus:mage | legendary | 65/0/45/5/30 | 0.5 | 10 | 2 | archer, magic capability |
| rus:priest | epic | 90/0/8/10/35 | 0.7 | 6 | 2 | archer, magic capability |
| rus:healer | rare | 70/4/0/5/20 | 0.6 | 1.2 | 2.3 | healer |
| mongol-horde:spearman | common | 90/12/0/13/5 | 1 | 1.8 | 2.62 | spearman |
| mongol-horde:axeman | uncommon | 99/28/0/8/5 | 0.8 | 1.4 | 2.52 | infantry |
| mongol-horde:maceman | uncommon | 117/24/0/21/5 | 0.8 | 1.3 | 2.21 | infantry |
| mongol-horde:archer | uncommon | 57/10/0/5/5 | 0.84 | 12 | 2.42 | archer |
| mongol-horde:thrower | common | 76/18/0/10/5 | 0.84 | 7 | 2.94 | archer |
| mongol-horde:light-cavalry | common | 133/19/0/14/5 | 1.26 | 1.8 | 4.86 | cavalry |
| mongol-horde:heavy-cavalry | epic | 209/37/0/40/10 | 0.73 | 2 | 3.78 | cavalry |
| mongol-horde:horse-archer | uncommon | 104/15/0/9/5 | 0.95 | 10 | 4.54 | archer, mounted visual |
| mongol-horde:mage | legendary | 65/0/45/5/30 | 0.5 | 10 | 2.06 | archer, magic capability |
| mongol-horde:healer | rare | 70/4/0/5/20 | 0.6 | 1.2 | 2.37 | healer |

Все классы имеют процедурную основу, но не все имеют готовую боевую семантику. Священнику каталог не задаёт лечение: heal=0, не превращать его в лекаря по названию. Конному лучнику нужен mounted visual с поведением ranged, а не melee cavalry. Назначения behavior/visual для новых классов — проектные ссылки; соответствующие записи предстоит добавить данными. Утверждённое отталкивание конницы и пикинёров при первом контакте (KB-001–008) — обязательная игровая capability, явно указанная для соответствующих классов в requiredCapabilities (например, `contact-knockback`). Spearman-прототип имеет push, но технический kind не выдаёт capability автоматически: копейщик не получает её только из-за kind=spearman, а пикинёр и конница не теряют её из-за отсутствия чисел push в каталоге. Числовые параметры и точные условия требуют уточнения; отсутствующий исполнитель даёт unsupported-capability. Для radius/vision и правил standoff нужны отдельные подтверждённые технические definitions. В текущем targetApproachPoint порог 4.8 и множитель .72 не являются каталожной дальностью.

Статусы исходного каталога сохраняются без переоценки:

| Исходные ID | Статус | Перенос в технический каталог |
|---|---|---|
| UNIT-001–007 (каждый из семи ID) | Утверждены | Сохранить approved для подтверждённо связанных данных |
| UNIT-008 | Предложение к согласованию | Сохранить proposed; присутствие в каталоге не повышает статус |

В UNITS.md нет привязки этих ID к каждой из 20 строк. `source.ruleIds` фиксирует только подтверждённую привязку; пока она неизвестна, `source.approval=unmapped`, а не approved. Данные с неподтверждённым UNIT-008 остаются proposed и не допускаются как утверждённый игровой контент. Нельзя произвольно назначить UNIT-008 конкретной фракции или строке. Статусы исходных UNIT-001–007 при этом не понижаются: неизвестна именно трассировка строки. Технический каталог может содержать все 20 записей независимо от их утверждения и runtime-готовности; это три разные проверки. Другие шесть фракций в код первого среза не переносятся.

## Индивидуальные изменения и порядок разрешения

```ts
type NumericStat = keyof UnitDefinition
type StatModifier = {
  id: string
  stat: NumericStat
  operation: 'add' | 'multiply'
  value: number
}

type UnitInstance = {
  id: string
  factionId: FactionId
  classId: ClassId
  factionUnitId: FactionUnitId
  acquisitionId: string
  individualModifiers: readonly StatModifier[]
  life: 'alive' | 'dead' | 'retired'
  admission: 'eligible' | 'pending-next-battle'
  healthCheckpoint: { hp: number; maxHp: number }
  improvementIds: readonly string[]
  evolutionIds: readonly string[]
  progressionRef: string | null
}
```

Редкость не дублируется в экземпляре: разрешается по factionUnitId + gameDataVersion, остаётся неизменной при развитии. improvementIds — ledger приобретений, individualModifiers — их разрешённые числовые записи с уникальными source IDs; не применять оба списка повторно. progressionRef связывает будущий прогресс воина, а не вводит неутверждённый уровень каждого бойца. Таланты принадлежат прогрессу фракции, evolutionIds экземпляра — назначения приобретённых эволюций; приобретение и назначение различаются.

Предлагаемый детерминированный порядок: factionUnit.baseStats → faction → individual → talents → evolutions. В каждом слое по характеристике `(вход + сумма add) * произведение multiply`; ID модификатора уникален внутри владельца, порядок обхода стабилен по ID. Это проект формулы композиции, который нужно принять перед импортом бонусов; фактических величин талантов/эволюций сейчас нет. Множители rate уменьшают секунды, а не повышают атак/с: конвертер бонуса к атак/с должен преобразовать его в обратный коэффициент. Нельзя применять процент скорости атаки к rate с тем же знаком.

Разрешение происходит при подготовке и изменении источников, не каждый кадр. Неопределённая характеристика не участвует в add/multiply, пока не задана её база и единицы. Будущие способности/поведенческие изменения разрешаются рядом с stats как ссылки на исполнителей; числовой resolver не содержит combat loop.

При live-замене max: для alive `hpNew = hpOld / maxOld * maxNew`, с clamp 0..maxNew и без округления; maxOld/maxNew строго положительны. Для dead/retired hpNew=0, alive остаётся false. Пример 40/100 → 60/150. Команда не сбрасывает cooldown/target/knocked. Предложение для rate: уже начавшийся cooldown сохраняет оставшиеся секунды, следующий интервал берётся из нового definition; отдельно принять до талантов. При смене radius/speed пересчитать route/occupancy/spatial на границе шага, обновить визуал и separation; не телепортировать и не лечить. Это точечная runtime-команда, а не мутация общих config[kind].

## Постоянные группы

```ts
type ArmyGroup = {
  id: string
  classId: ClassId
  memberIds: readonly string[]
  recruitmentWeight: number // намерение пропорций; алгоритм распределения не согласован
  placement: {
    anchor: { x: number; z: number }
    columns: number
    gapMeters: number
  }
}

type ArmyRoster = {
  id: string
  factionId: FactionId
  revision: number
  units: Readonly<Record<string, UnitInstance>>
  groups: readonly ArmyGroup[]
  formationRevision: number
  appliedBattleIds: readonly string[]
}
```

Контракт команд принадлежит game/army: recruitUnits, retireUnit, splitGroup, mergeGroups, assignRecruits, prepareRoster. Каждая команда проверяет доменные предусловия, а загрузчик — структуру unknown. Нет проверок «на всякий случай» внутри каждого боевого шага. Для неподдержанной возможности возвращать явный результат ошибки подготовки с конкретным ID и причиной; не запускать частичную армию.
