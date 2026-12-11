import { type RobotVisualAsset } from '../../core/types/robotVisualAsset'

// Legacy catalog keys preserve save identity; each machine can receive independent corporate art.
export const robotVisualAssets: Record<string, RobotVisualAsset> = {
  'rus:swordsman': { corporationId: 'nvidra', status: 'awaiting-art', silhouette: 'Низкая широкая двуногая платформа; гранёные композитные панели и разнесённые сенсоры', equipment: 'Контактный резак и фронтальная бронепанель' },
  'rus:spearman': { corporationId: 'nvidra', status: 'awaiting-art', silhouette: 'Лёгкая платформа с выдвижной опорой; гранёные композитные панели и разнесённые сенсоры', equipment: 'Импульсный контактный пробойник' },
  'rus:pikeman': { corporationId: 'nvidra', status: 'awaiting-art', silhouette: 'Длинная платформа с противооткатными опорами; гранёные композитные панели и разнесённые сенсоры', equipment: 'Удлинённый механический пробойник' },
  'rus:axeman': { corporationId: 'nvidra', status: 'awaiting-art', silhouette: 'Тяжёлый асимметричный корпус; гранёные композитные панели и разнесённые сенсоры', equipment: 'Силовой резак' },
  'rus:archer': { corporationId: 'nvidra', status: 'awaiting-art', silhouette: 'Низкая дистанционная платформа с сенсорной мачтой; гранёные композитные панели и разнесённые сенсоры', equipment: 'Кинетический ускоритель' },
  'rus:light-cavalry': { corporationId: 'nvidra', status: 'awaiting-art', silhouette: 'Лёгкое четырёхопорное шасси; гранёные композитные панели и разнесённые сенсоры', equipment: 'Контактный ударный модуль' },
  'rus:heavy-cavalry': { corporationId: 'nvidra', status: 'awaiting-art', silhouette: 'Тяжёлое шагающее шасси с бронекапсулой; гранёные композитные панели и разнесённые сенсоры', equipment: 'Таран и силовой модуль' },
  'rus:mage': { corporationId: 'nvidra', status: 'awaiting-art', silhouette: 'Изолированная энергетическая башня; гранёные композитные панели и разнесённые сенсоры', equipment: 'Энергетический излучатель' },
  'rus:priest': { corporationId: 'nvidra', status: 'awaiting-art', silhouette: 'Командное шасси с антенным массивом; гранёные композитные панели и разнесённые сенсоры', equipment: 'Защитный контур и малый излучатель' },
  'rus:healer': { corporationId: 'nvidra', status: 'awaiting-art', silhouette: 'Низкий сервисный дрон с манипуляторами; гранёные композитные панели и разнесённые сенсоры', equipment: 'Ремонтные захваты' },
  'mongol-horde:spearman': { corporationId: 'amazeon', status: 'awaiting-art', silhouette: 'Лёгкая платформа с выдвижной опорой; промышленная силовая рама и внешние сервисные узлы', equipment: 'Импульсный контактный пробойник' },
  'mongol-horde:axeman': { corporationId: 'amazeon', status: 'awaiting-art', silhouette: 'Тяжёлый асимметричный корпус; промышленная силовая рама и внешние сервисные узлы', equipment: 'Силовой резак' },
  'mongol-horde:maceman': { corporationId: 'amazeon', status: 'awaiting-art', silhouette: 'Широкая промышленная платформа; промышленная силовая рама и внешние сервисные узлы', equipment: 'Поршневой таран' },
  'mongol-horde:archer': { corporationId: 'amazeon', status: 'awaiting-art', silhouette: 'Низкая дистанционная платформа с сенсорной мачтой; промышленная силовая рама и внешние сервисные узлы', equipment: 'Кинетический ускоритель' },
  'mongol-horde:thrower': { corporationId: 'amazeon', status: 'awaiting-art', silhouette: 'Приземистая платформа с пусковыми пакетами; промышленная силовая рама и внешние сервисные узлы', equipment: 'Ракетные направляющие' },
  'mongol-horde:light-cavalry': { corporationId: 'amazeon', status: 'awaiting-art', silhouette: 'Лёгкое четырёхопорное шасси; промышленная силовая рама и внешние сервисные узлы', equipment: 'Контактный ударный модуль' },
  'mongol-horde:heavy-cavalry': { corporationId: 'amazeon', status: 'awaiting-art', silhouette: 'Тяжёлое шагающее шасси с бронекапсулой; промышленная силовая рама и внешние сервисные узлы', equipment: 'Таран и силовой модуль' },
  'mongol-horde:horse-archer': { corporationId: 'amazeon', status: 'awaiting-art', silhouette: 'Быстрое шагающее огневое шасси; промышленная силовая рама и внешние сервисные узлы', equipment: 'Стабилизированный кинетический модуль' },
  'mongol-horde:mage': { corporationId: 'amazeon', status: 'awaiting-art', silhouette: 'Изолированная энергетическая башня; промышленная силовая рама и внешние сервисные узлы', equipment: 'Энергетический излучатель' },
  'mongol-horde:healer': { corporationId: 'amazeon', status: 'awaiting-art', silhouette: 'Низкий сервисный дрон с манипуляторами; промышленная силовая рама и внешние сервисные узлы', equipment: 'Ремонтные захваты' },
}
