// Canonical game graph; original proposal retained in talentDraft.json.
export const talentCatalog = [
  {
    "id": "hero",
    "name": "Корневой ИИ",
    "description": "Начало дерева",
    "nodeType": "hero",
    "connectedNodeIds": [
      "BASE-1",
      "BASE-2",
      "BASE-3",
      "BASE-4"
    ]
  },
  {
    "id": "BASE-1",
    "name": "Силовые приводы",
    "connectedNodeIds": [
      "hero",
      "DIRECTION-1",
      "DIRECTION-2"
    ],
    "description": "+5 Strength всего боевого парка.",
    "nodeType": "base"
  },
  {
    "id": "DIRECTION-1",
    "name": "Ближний бой",
    "connectedNodeIds": [
      "BASE-1",
      "SWORD-001",
      "AXE-001"
    ],
    "description": "+10% кинетического урона штурмовых платформ и тяжёлых штурмовиков.",
    "nodeType": "direction"
  },
  {
    "id": "SWORD-001",
    "name": "Штурмовые модули",
    "description": "+10% кинетического урона штурмовых платформ.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "DIRECTION-1",
      "SWORD-002",
      "SWORD-003"
    ]
  },
  {
    "id": "SWORD-002",
    "name": "Быстрый привод",
    "description": "+8% скорости атаки штурмовых платформ.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SWORD-001",
      "SWORD-004"
    ]
  },
  {
    "id": "SWORD-003",
    "name": "Точное сближение",
    "description": "+8% Accuracy штурмовых платформ.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SWORD-001",
      "SWORD-005"
    ]
  },
  {
    "id": "SWORD-004",
    "name": "Свободная кинематика",
    "description": "+8% Evasion штурмовых платформ.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SWORD-002",
      "SWORD-006"
    ]
  },
  {
    "id": "SWORD-005",
    "name": "Ответный импульс",
    "description": "После успешного блока следующая атака наносит +15% урона; внутренний интервал 3 с.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SWORD-003",
      "SWORD-006"
    ]
  },
  {
    "id": "SWORD-006",
    "name": "Штурмовой оптимизатор",
    "description": "Ключевой протокол: +15% кинетического урона и +10% скорости атаки штурмовых платформ.",
    "nodeType": "keystone",
    "connectedNodeIds": [
      "SWORD-004",
      "SWORD-005",
      "SWORD-007",
      "SWORD-008"
    ]
  },
  {
    "id": "SWORD-007",
    "name": "Контрудар привода",
    "description": "+10% урона контратаки штурмовых платформ.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "SWORD-006"
    ]
  },
  {
    "id": "SWORD-008",
    "name": "Добивающий импульс",
    "description": "Если цель ниже 25% целостности корпуса, атаки штурмовых платформ наносят ей +15% урона.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "SWORD-006"
    ]
  },
  {
    "id": "AXE-001",
    "name": "Тяжёлые резаки",
    "description": "+10% кинетического урона тяжёлых штурмовиков.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "DIRECTION-1",
      "AXE-002",
      "AXE-003"
    ]
  },
  {
    "id": "AXE-002",
    "name": "Усиленный резак",
    "description": "+10% урона обычной атаки тяжёлых штурмовиков.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "AXE-001",
      "AXE-004"
    ]
  },
  {
    "id": "AXE-003",
    "name": "Крушитель брони",
    "description": "+8% Armor Penetration тяжёлых штурмовиков.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "AXE-001",
      "AXE-005"
    ]
  },
  {
    "id": "AXE-004",
    "name": "Разгон манипулятора",
    "description": "+10% Crit Multiplier тяжёлых штурмовиков.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "AXE-002",
      "AXE-006"
    ]
  },
  {
    "id": "AXE-005",
    "name": "Ослабленный корпус",
    "description": "Попадание имеет 15% шанс снизить броню цели на 10% на 4 с.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "AXE-003",
      "AXE-006"
    ]
  },
  {
    "id": "AXE-006",
    "name": "Гроза брони",
    "description": "Ключевой протокол: +18% Armor Penetration тяжёлых штурмовиков.",
    "nodeType": "keystone",
    "connectedNodeIds": [
      "AXE-004",
      "AXE-005",
      "AXE-007",
      "AXE-008"
    ]
  },
  {
    "id": "AXE-007",
    "name": "Эксплуатация пробоины",
    "description": "+12% урона целям с ослабленной бронёй.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "AXE-006"
    ]
  },
  {
    "id": "AXE-008",
    "name": "Пробитый барьер",
    "description": "После срабатывания Ослабленного корпуса следующая атака наносит +20% урона.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "AXE-006"
    ]
  },
  {
    "id": "DIRECTION-2",
    "name": "Натиск",
    "connectedNodeIds": [
      "BASE-1",
      "LCAV-001",
      "HCAV-001"
    ],
    "description": "+8% скорости мобильных и тяжёлых мехов.",
    "nodeType": "direction"
  },
  {
    "id": "LCAV-001",
    "name": "Мобильные мехи",
    "description": "+10% целостности корпуса и +8% скорости мобильных мехов.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "DIRECTION-2",
      "LCAV-002",
      "LCAV-003"
    ]
  },
  {
    "id": "LCAV-002",
    "name": "Скоростное шасси",
    "description": "+10% скорости перемещения.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "LCAV-001",
      "LCAV-004"
    ]
  },
  {
    "id": "LCAV-003",
    "name": "Удар с ходу",
    "description": "+12% урона первой атакой после сближения.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "LCAV-001",
      "LCAV-005"
    ]
  },
  {
    "id": "LCAV-004",
    "name": "Калибровка приводов",
    "description": "+8% скорости атаки.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "LCAV-002",
      "LCAV-006"
    ]
  },
  {
    "id": "LCAV-005",
    "name": "Стремительный наскок",
    "description": "+15% эффективности первого отталкивания.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "LCAV-003",
      "LCAV-006"
    ]
  },
  {
    "id": "LCAV-006",
    "name": "Разгон шасси",
    "description": "Ключевой протокол: +12% скорости перемещения и +12% скорости атаки.",
    "nodeType": "keystone",
    "connectedNodeIds": [
      "LCAV-004",
      "LCAV-005",
      "LCAV-007",
      "LCAV-008"
    ]
  },
  {
    "id": "LCAV-007",
    "name": "Налётный бой",
    "description": "После перемещения не менее 3 секунд первая атака наносит +15% урона.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "LCAV-006"
    ]
  },
  {
    "id": "LCAV-008",
    "name": "Неудержимый разгон",
    "description": "Успешное первое отталкивание даёт +10% скорости атаки на 3 с.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "LCAV-006"
    ]
  },
  {
    "id": "HCAV-001",
    "name": "Тяжёлые мехи",
    "description": "+10% целостности корпуса тяжёлых мехов.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "DIRECTION-2",
      "HCAV-002",
      "HCAV-003"
    ]
  },
  {
    "id": "HCAV-002",
    "name": "Железная броня",
    "description": "+10% брони.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "HCAV-001",
      "HCAV-004"
    ]
  },
  {
    "id": "HCAV-003",
    "name": "Мощный натиск",
    "description": "+15% урона первой атакой при контакте.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "HCAV-001",
      "HCAV-005"
    ]
  },
  {
    "id": "HCAV-004",
    "name": "Стабилизатор шасси",
    "description": "+15% сопротивления отталкиванию.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "HCAV-002",
      "HCAV-006"
    ]
  },
  {
    "id": "HCAV-005",
    "name": "Сокрушительный разгон",
    "description": "+15% эффективности первого отталкивания.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "HCAV-003",
      "HCAV-006"
    ]
  },
  {
    "id": "HCAV-006",
    "name": "Железная лавина",
    "description": "Ключевой протокол: +20% урона первого контакта и +15% Block Effectiveness.",
    "nodeType": "keystone",
    "connectedNodeIds": [
      "HCAV-004",
      "HCAV-005",
      "HCAV-007",
      "HCAV-008"
    ]
  },
  {
    "id": "HCAV-007",
    "name": "Стальная поступь",
    "description": "+10% брони и сопротивления отталкиванию.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "HCAV-006"
    ]
  },
  {
    "id": "HCAV-008",
    "name": "Таранный удар",
    "description": "Успешное отталкивание наносит цели дополнительный урон, равный 8% Strength атакующего.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "HCAV-006"
    ]
  },
  {
    "id": "BASE-2",
    "name": "Боевые алгоритмы",
    "connectedNodeIds": [
      "hero",
      "DIRECTION-3",
      "DIRECTION-4"
    ],
    "description": "+5 Agility всего боевого парка.",
    "nodeType": "base"
  },
  {
    "id": "DIRECTION-3",
    "name": "Огневые системы",
    "connectedNodeIds": [
      "BASE-2",
      "BOW-001",
      "THROW-001"
    ],
    "description": "+5 процентных пунктов Accuracy дальнобойных платформ и ракетных платформ.",
    "nodeType": "direction"
  },
  {
    "id": "BOW-001",
    "name": "Кинетические модули",
    "description": "+10% кинетического урона дальнобойных платформ.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "DIRECTION-3",
      "BOW-002",
      "BOW-003"
    ]
  },
  {
    "id": "BOW-002",
    "name": "Точный сенсор",
    "description": "+10% Accuracy дальнобойных платформ.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "BOW-001",
      "BOW-004"
    ]
  },
  {
    "id": "BOW-003",
    "name": "Цикл затвора",
    "description": "+8% скорости атаки.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "BOW-001",
      "BOW-005"
    ]
  },
  {
    "id": "BOW-004",
    "name": "Пристрелка",
    "description": "+8% Crit Chance дальнобойных платформ.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "BOW-002",
      "BOW-006"
    ]
  },
  {
    "id": "BOW-005",
    "name": "Меткий залп",
    "description": "После двух попаданий подряд третья атака получает +15% Accuracy.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "BOW-003",
      "BOW-006"
    ]
  },
  {
    "id": "BOW-006",
    "name": "Огневой координатор",
    "description": "Ключевой протокол: +15% Accuracy и +10% скорости атаки.",
    "nodeType": "keystone",
    "connectedNodeIds": [
      "BOW-004",
      "BOW-005",
      "BOW-007",
      "BOW-008"
    ]
  },
  {
    "id": "BOW-007",
    "name": "Метка отключения",
    "description": "+12% Crit Multiplier по цели, которую лучник атаковал ранее.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "BOW-006"
    ]
  },
  {
    "id": "BOW-008",
    "name": "Сквозной снаряд",
    "description": "Критическое попадание дополнительно игнорирует 10% физической брони.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "BOW-006"
    ]
  },
  {
    "id": "THROW-001",
    "name": "Ракетные модули",
    "description": "+10% урона ракетных платформ.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "DIRECTION-3",
      "THROW-002",
      "THROW-003"
    ]
  },
  {
    "id": "THROW-002",
    "name": "Силовой манипулятор",
    "description": "+10% Strength ракетных платформ.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "THROW-001",
      "THROW-004"
    ]
  },
  {
    "id": "THROW-003",
    "name": "Пробойный запуск",
    "description": "+8% Armor Penetration.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "THROW-001",
      "THROW-005"
    ]
  },
  {
    "id": "THROW-004",
    "name": "Запас снарядов",
    "description": "+8% скорости атаки ракетных платформ.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "THROW-002",
      "THROW-006"
    ]
  },
  {
    "id": "THROW-005",
    "name": "Сбитый строй",
    "description": "Попадание имеет 12% шанс снизить скорость цели на 15% на 2 с.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "THROW-003",
      "THROW-006"
    ]
  },
  {
    "id": "THROW-006",
    "name": "Ракетный оптимизатор",
    "description": "Ключевой протокол: +15% урона и +12% Armor Penetration.",
    "nodeType": "keystone",
    "connectedNodeIds": [
      "THROW-004",
      "THROW-005",
      "THROW-007",
      "THROW-008"
    ]
  },
  {
    "id": "THROW-007",
    "name": "Тяжёлая ракета",
    "description": "+15% урона по целям с активной физической защитой.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "THROW-006"
    ]
  },
  {
    "id": "THROW-008",
    "name": "Последний снаряд",
    "description": "Каждая пятая атака наносит +25% урона; счётчик индивидуален для бойца.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "THROW-006"
    ]
  },
  {
    "id": "DIRECTION-4",
    "name": "Защитные системы",
    "connectedNodeIds": [
      "BASE-2",
      "SHIELD-001",
      "SPEAR-001"
    ],
    "description": "+10% целостности корпуса штурмовых платформ, импульсных перехватчиков и противотанковых платформ.",
    "nodeType": "direction"
  },
  {
    "id": "SHIELD-001",
    "name": "Барьерный контур",
    "description": "+8% Block Chance машин с барьерными модулями.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "DIRECTION-4",
      "SHIELD-002",
      "SHIELD-003"
    ]
  },
  {
    "id": "SHIELD-002",
    "name": "Силовой манипулятор",
    "description": "+10% Block Effectiveness.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SHIELD-001",
      "SHIELD-004"
    ]
  },
  {
    "id": "SHIELD-003",
    "name": "Плотный барьер",
    "description": "+10% брони.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SHIELD-001",
      "SHIELD-005"
    ]
  },
  {
    "id": "SHIELD-004",
    "name": "Стой на месте",
    "description": "+12% сопротивления отталкиванию.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SHIELD-002",
      "SHIELD-006"
    ]
  },
  {
    "id": "SHIELD-005",
    "name": "Ответный удар",
    "description": "После успешного блока следующая атака наносит +15% урона.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SHIELD-003",
      "SHIELD-006"
    ]
  },
  {
    "id": "SHIELD-006",
    "name": "Фронтальный барьер",
    "description": "Ключевой протокол: +12% Block Chance и +15% Block Effectiveness.",
    "nodeType": "keystone",
    "connectedNodeIds": [
      "SHIELD-004",
      "SHIELD-005",
      "SHIELD-007",
      "SHIELD-008"
    ]
  },
  {
    "id": "SHIELD-007",
    "name": "Несокрушимая стойка",
    "description": "После блока получает на 10% меньше урона в течение 2 с.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "SHIELD-006"
    ]
  },
  {
    "id": "SHIELD-008",
    "name": "Барьерный импульс",
    "description": "Успешный блок имеет 15% шанс оттолкнуть атакующего на малую дистанцию.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "SHIELD-006"
    ]
  },
  {
    "id": "SPEAR-001",
    "name": "Перехватывающий фронт",
    "description": "+10% целостности корпуса импульсных перехватчиков и противотанковых платформ.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "DIRECTION-4",
      "SPEAR-002",
      "SPEAR-003"
    ]
  },
  {
    "id": "SPEAR-002",
    "name": "Удлинённый пробойник",
    "description": "+12% урона первой атакой при контакте.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SPEAR-001",
      "SPEAR-004"
    ]
  },
  {
    "id": "SPEAR-003",
    "name": "Опорная решётка",
    "description": "+15% эффективности отталкивания.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SPEAR-001",
      "SPEAR-005"
    ]
  },
  {
    "id": "SPEAR-004",
    "name": "Крепкий строй",
    "description": "+12% сопротивления отталкиванию.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SPEAR-002",
      "SPEAR-006"
    ]
  },
  {
    "id": "SPEAR-005",
    "name": "Остановить мех",
    "description": "+20% урона первого контакта против кавалерии.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SPEAR-003",
      "SPEAR-006"
    ]
  },
  {
    "id": "SPEAR-006",
    "name": "Фронт пробойников",
    "description": "Ключевой протокол: +20% эффективности первого отталкивания.",
    "nodeType": "keystone",
    "connectedNodeIds": [
      "SPEAR-004",
      "SPEAR-005",
      "SPEAR-007",
      "SPEAR-008"
    ]
  },
  {
    "id": "SPEAR-007",
    "name": "Острие строя",
    "description": "+12% Accuracy при атаке движущейся цели.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "SPEAR-006"
    ]
  },
  {
    "id": "SPEAR-008",
    "name": "Усиленная решётка",
    "description": "После успешного отталкивания получает +10% брони на 3 с.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "SPEAR-006"
    ]
  },
  {
    "id": "BASE-3",
    "name": "Вероятностные алгоритмы",
    "connectedNodeIds": [
      "hero",
      "DIRECTION-5",
      "DIRECTION-6"
    ],
    "description": "+5 Luck всего боевого парка.",
    "nodeType": "base"
  },
  {
    "id": "DIRECTION-5",
    "name": "Роковой удар",
    "connectedNodeIds": [
      "BASE-3",
      "FATAL-001",
      "BREACH-001"
    ],
    "description": "+3 процентных пункта Crit Chance всего боевого парка.",
    "nodeType": "direction"
  },
  {
    "id": "FATAL-001",
    "name": "Критический импульс",
    "description": "+5% Crit Chance всего боевого парка.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "DIRECTION-5",
      "FATAL-002",
      "FATAL-003"
    ]
  },
  {
    "id": "FATAL-002",
    "name": "Точный манипулятор",
    "description": "+8% Accuracy.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "FATAL-001",
      "FATAL-004"
    ]
  },
  {
    "id": "FATAL-003",
    "name": "Роковой миг",
    "description": "+10% Crit Multiplier.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "FATAL-001",
      "FATAL-005"
    ]
  },
  {
    "id": "FATAL-004",
    "name": "Открытая брешь",
    "description": "+8% Armor Penetration.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "FATAL-002",
      "FATAL-006"
    ]
  },
  {
    "id": "FATAL-005",
    "name": "Удар в слабину",
    "description": "Критические попадания наносят ещё +10% урона целям с низкой целостностью корпуса.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "FATAL-003",
      "FATAL-006"
    ]
  },
  {
    "id": "FATAL-006",
    "name": "Роковой час",
    "description": "Ключевой протокол: +8% Crit Chance и +15% Crit Multiplier.",
    "nodeType": "keystone",
    "connectedNodeIds": [
      "FATAL-004",
      "FATAL-005",
      "FATAL-007",
      "FATAL-008"
    ]
  },
  {
    "id": "FATAL-007",
    "name": "Без промаха",
    "description": "+8% Accuracy и +5% Crit Chance.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "FATAL-006"
    ]
  },
  {
    "id": "FATAL-008",
    "name": "Отключение цели",
    "description": "Критическое попадание по цели ниже 20% целостности корпуса наносит +20% дополнительного урона.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "FATAL-006"
    ]
  },
  {
    "id": "BREACH-001",
    "name": "Пролом брони",
    "description": "+8% Armor Penetration физической атаки.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "DIRECTION-5",
      "BREACH-002",
      "BREACH-003"
    ]
  },
  {
    "id": "BREACH-002",
    "name": "Уязвимое место",
    "description": "+8% Crit Chance против целей с бронёй.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "BREACH-001",
      "BREACH-004"
    ]
  },
  {
    "id": "BREACH-003",
    "name": "Сильный замах",
    "description": "+10% Strength.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "BREACH-001",
      "BREACH-005"
    ]
  },
  {
    "id": "BREACH-004",
    "name": "Точный расчёт",
    "description": "+8% Accuracy.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "BREACH-002",
      "BREACH-006"
    ]
  },
  {
    "id": "BREACH-005",
    "name": "Сквозной удар",
    "description": "Атака имеет 10% шанс игнорировать ещё 20% брони.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "BREACH-003",
      "BREACH-006"
    ]
  },
  {
    "id": "BREACH-006",
    "name": "Разрушитель корпусов",
    "description": "Ключевой протокол: +15% Armor Penetration.",
    "nodeType": "keystone",
    "connectedNodeIds": [
      "BREACH-004",
      "BREACH-005",
      "BREACH-007",
      "BREACH-008"
    ]
  },
  {
    "id": "BREACH-007",
    "name": "Не пощадить",
    "description": "+12% урона по целям с бронёй выше среднего значения.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "BREACH-006"
    ]
  },
  {
    "id": "BREACH-008",
    "name": "Пробоина",
    "description": "Срабатывание Сквозного удара снижает физическую защиту цели на 8% на 3 с.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "BREACH-006"
    ]
  },
  {
    "id": "DIRECTION-6",
    "name": "Вероятностный анализ",
    "connectedNodeIds": [
      "BASE-3",
      "FORTUNE-001",
      "TROPHY-001"
    ],
    "description": "+8% Luck всего боевого парка.",
    "nodeType": "direction"
  },
  {
    "id": "FORTUNE-001",
    "name": "Удачный расчёт",
    "description": "+8% Luck.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "DIRECTION-6",
      "FORTUNE-002",
      "FORTUNE-003"
    ]
  },
  {
    "id": "FORTUNE-002",
    "name": "Лёгкая доля",
    "description": "+5% шанс дополнительного боевого эффекта.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "FORTUNE-001",
      "FORTUNE-004"
    ]
  },
  {
    "id": "FORTUNE-003",
    "name": "Увернуться от беды",
    "description": "+3% Evasion.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "FORTUNE-001",
      "FORTUNE-005"
    ]
  },
  {
    "id": "FORTUNE-004",
    "name": "Счастливый случай",
    "description": "+5% шанс избежать критического удара.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "FORTUNE-002",
      "FORTUNE-006"
    ]
  },
  {
    "id": "FORTUNE-005",
    "name": "На волосок",
    "description": "Получение удара имеет 8% шанс снизить его урон на 25%.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "FORTUNE-003",
      "FORTUNE-006"
    ]
  },
  {
    "id": "FORTUNE-006",
    "name": "Под счастливой звездой",
    "description": "Ключевой протокол: +12% Luck.",
    "nodeType": "keystone",
    "connectedNodeIds": [
      "FORTUNE-004",
      "FORTUNE-005",
      "FORTUNE-007",
      "FORTUNE-008"
    ]
  },
  {
    "id": "FORTUNE-007",
    "name": "Адаптивная машина",
    "description": "После срабатывания случайного защитного эффекта +8% скорости атаки на 2 с.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "FORTUNE-006"
    ]
  },
  {
    "id": "FORTUNE-008",
    "name": "Живучий случай",
    "description": "Первое получение смертельного урона за бой оставляет бойца с 1 HP; шанс 5%, один раз за бой.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "FORTUNE-006"
    ]
  },
  {
    "id": "TROPHY-001",
    "name": "Трофейная доля",
    "description": "+5% ресурса за победу.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "DIRECTION-6",
      "TROPHY-002",
      "TROPHY-003"
    ]
  },
  {
    "id": "TROPHY-002",
    "name": "Утилизация обломков",
    "description": "+8% ресурса за убийства элитных противников.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "TROPHY-001",
      "TROPHY-004"
    ]
  },
  {
    "id": "TROPHY-003",
    "name": "Сканер ресурсов",
    "description": "+5% шанс получить дополнительную малую награду.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "TROPHY-001",
      "TROPHY-005"
    ]
  },
  {
    "id": "TROPHY-004",
    "name": "Ценный трофей",
    "description": "+10% ценности дополнительных наград.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "TROPHY-002",
      "TROPHY-006"
    ]
  },
  {
    "id": "TROPHY-005",
    "name": "Удачная находка",
    "description": "Небольшой шанс получить дополнительный вариант награды после боя.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "TROPHY-003",
      "TROPHY-006"
    ]
  },
  {
    "id": "TROPHY-006",
    "name": "Богатая добыча",
    "description": "Ключевой протокол: +10% ресурса за победу.",
    "nodeType": "keystone",
    "connectedNodeIds": [
      "TROPHY-004",
      "TROPHY-005",
      "TROPHY-007",
      "TROPHY-008"
    ]
  },
  {
    "id": "TROPHY-007",
    "name": "Эффективная операция",
    "description": "После победы над боссом дополнительная фиксированная награда.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "TROPHY-006"
    ]
  },
  {
    "id": "TROPHY-008",
    "name": "Полный конвейер",
    "description": "Один раз за кампанию получить дополнительный выбор награды.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "TROPHY-006"
    ]
  },
  {
    "id": "BASE-4",
    "name": "Устойчивость ядра",
    "connectedNodeIds": [
      "hero",
      "DIRECTION-7",
      "DIRECTION-8"
    ],
    "description": "+5 энергетической защиты всего боевого парка.",
    "nodeType": "base"
  },
  {
    "id": "DIRECTION-7",
    "name": "Энергетические системы",
    "connectedNodeIds": [
      "BASE-4",
      "VOLKH-001",
      "LORE-001"
    ],
    "description": "+10% энергетического урона энергетических платформ.",
    "nodeType": "direction"
  },
  {
    "id": "VOLKH-001",
    "name": "Энергетические контуры",
    "description": "+10% энергетического урона энергетических платформ.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "DIRECTION-7",
      "VOLKH-002",
      "VOLKH-003"
    ]
  },
  {
    "id": "VOLKH-002",
    "name": "Мощность излучателя",
    "description": "+10% Magic Penetration.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "VOLKH-001",
      "VOLKH-004"
    ]
  },
  {
    "id": "VOLKH-003",
    "name": "Точная частота",
    "description": "+8% Accuracy энергетических атак.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "VOLKH-001",
      "VOLKH-005"
    ]
  },
  {
    "id": "VOLKH-004",
    "name": "Глубокое знание",
    "description": "+10% эффективности энергетических эффектов.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "VOLKH-002",
      "VOLKH-006"
    ]
  },
  {
    "id": "VOLKH-005",
    "name": "Усиление мощности",
    "description": "Энергетическая атака имеет 10% шанс нанести +25% урона.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "VOLKH-003",
      "VOLKH-006"
    ]
  },
  {
    "id": "VOLKH-006",
    "name": "Энергетический оптимизатор",
    "description": "Ключевой протокол: +15% энергетического урона и +10% Magic Penetration.",
    "nodeType": "keystone",
    "connectedNodeIds": [
      "VOLKH-004",
      "VOLKH-005",
      "VOLKH-007",
      "VOLKH-008"
    ]
  },
  {
    "id": "VOLKH-007",
    "name": "Тонкая грань",
    "description": "+12% урона по целям с энергетической защитой.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "VOLKH-006"
    ]
  },
  {
    "id": "VOLKH-008",
    "name": "Финальный импульс",
    "description": "Каждая пятая энергетическая атака наносит +25% урона.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "VOLKH-006"
    ]
  },
  {
    "id": "LORE-001",
    "name": "Системная аналитика",
    "description": "+10% длительности положительных и отрицательных энергетических эффектов.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "DIRECTION-7",
      "LORE-002",
      "LORE-003"
    ]
  },
  {
    "id": "LORE-002",
    "name": "Длинный импульс",
    "description": "+15% длительности эффектов энергетической платформы.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "LORE-001",
      "LORE-004"
    ]
  },
  {
    "id": "LORE-003",
    "name": "Устойчивый экран",
    "description": "+10% энергетической защиты.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "LORE-001",
      "LORE-005"
    ]
  },
  {
    "id": "LORE-004",
    "name": "Сосредоточение",
    "description": "+8% Accuracy энергетических атак.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "LORE-002",
      "LORE-006"
    ]
  },
  {
    "id": "LORE-005",
    "name": "Модуляция поля",
    "description": "Наложение отрицательного эффекта имеет +10% шанс сработать.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "LORE-003",
      "LORE-006"
    ]
  },
  {
    "id": "LORE-006",
    "name": "Архивный процессор",
    "description": "Ключевой протокол: +15% длительности эффектов и +10% энергетической защиты.",
    "nodeType": "keystone",
    "connectedNodeIds": [
      "LORE-004",
      "LORE-005",
      "LORE-007",
      "LORE-008"
    ]
  },
  {
    "id": "LORE-007",
    "name": "Усиленный экран",
    "description": "+15% сопротивления отрицательным энергетическим эффектам.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "LORE-006"
    ]
  },
  {
    "id": "LORE-008",
    "name": "Сигнатура излучателя",
    "description": "Первый отрицательный эффект энергетической платформы на цели длится на 20% дольше.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "LORE-006"
    ]
  },
  {
    "id": "DIRECTION-8",
    "name": "Служба и снабжение",
    "connectedNodeIds": [
      "BASE-4",
      "SACRED-001",
      "SUPPLY-001"
    ],
    "description": "+10% ремонта командных машин и ремонтных дронов.",
    "nodeType": "direction"
  },
  {
    "id": "SACRED-001",
    "name": "Командные протоколы",
    "description": "+10% эффективности командных машин.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "DIRECTION-8",
      "SACRED-002",
      "SACRED-003"
    ]
  },
  {
    "id": "SACRED-002",
    "name": "Синхронизация парка",
    "description": "+10% длительности положительных эффектов.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SACRED-001",
      "SACRED-004"
    ]
  },
  {
    "id": "SACRED-003",
    "name": "Защитный экран",
    "description": "+10% энергетической защиты союзников под эффектом командной машины.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SACRED-001",
      "SACRED-005"
    ]
  },
  {
    "id": "SACRED-004",
    "name": "Защитный сигнал",
    "description": "+8% эффективности защитных эффектов.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SACRED-002",
      "SACRED-006"
    ]
  },
  {
    "id": "SACRED-005",
    "name": "Синхронный строй",
    "description": "Союзник под положительным эффектом получает на 8% меньше урона.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SACRED-003",
      "SACRED-006"
    ]
  },
  {
    "id": "SACRED-006",
    "name": "Защитный координатор",
    "description": "Ключевой протокол: +15% длительности и эффективности положительных эффектов.",
    "nodeType": "keystone",
    "connectedNodeIds": [
      "SACRED-004",
      "SACRED-005",
      "SACRED-007",
      "SACRED-008"
    ]
  },
  {
    "id": "SACRED-007",
    "name": "Ретранслятор",
    "description": "+10% эффективности командной машины при поддержке союзника с низкой целостностью корпуса.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "SACRED-006"
    ]
  },
  {
    "id": "SACRED-008",
    "name": "Резервная синхронизация",
    "description": "Первое падение союзника ниже 20% целостности корпуса за бой даёт ему защиту от 15% следующего урона.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "SACRED-006"
    ]
  },
  {
    "id": "SUPPLY-001",
    "name": "Производственная сеть",
    "description": "+5% ресурса за победу.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "DIRECTION-8",
      "SUPPLY-002",
      "SUPPLY-003"
    ]
  },
  {
    "id": "SUPPLY-002",
    "name": "Полные склады",
    "description": "+8% ресурса за завершение боя без поражения.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SUPPLY-001",
      "SUPPLY-004"
    ]
  },
  {
    "id": "SUPPLY-003",
    "name": "Ресурсный обмен",
    "description": "Снижение стоимости найма на 3%.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SUPPLY-001",
      "SUPPLY-005"
    ]
  },
  {
    "id": "SUPPLY-004",
    "name": "Запас компонентов",
    "description": "Снижение стоимости контейнеров на 3%.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SUPPLY-002",
      "SUPPLY-006"
    ]
  },
  {
    "id": "SUPPLY-005",
    "name": "Верная мера",
    "description": "+5% ценности наград из контейнеров.",
    "nodeType": "normal",
    "connectedNodeIds": [
      "SUPPLY-003",
      "SUPPLY-006"
    ]
  },
  {
    "id": "SUPPLY-006",
    "name": "Корпоративный резерв",
    "description": "Ключевой протокол: +10% ресурса за победу.",
    "nodeType": "keystone",
    "connectedNodeIds": [
      "SUPPLY-004",
      "SUPPLY-005",
      "SUPPLY-007",
      "SUPPLY-008"
    ]
  },
  {
    "id": "SUPPLY-007",
    "name": "Обмен трофеями",
    "description": "Снижение стоимости найма ещё на 5%.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "SUPPLY-006"
    ]
  },
  {
    "id": "SUPPLY-008",
    "name": "Расширенная поставка",
    "description": "Один раз между боями кампании получить небольшую фиксированную прибавку ресурса.",
    "nodeType": "terminal",
    "connectedNodeIds": [
      "SUPPLY-006"
    ]
  }
] as const
