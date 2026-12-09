import { type unitDefinitions } from './unitDefinitions'
import { type ArmySetup } from '../simulation/setup/armySetup'

export const armySetup: ArmySetup & { kinds: readonly (keyof typeof unitDefinitions)[] } = {
  kinds: ['spearman','infantry','infantry','spearman','infantry','cavalry','archer','infantry','spearman','infantry','archer','healer','infantry','cavalry','infantry','archer','infantry','spearman','healer','infantry'],
  columns: 5,
  blueOrigin: -23,
  redOrigin: 23,
  columnSpacing: .82,
  rowSpacing: 1.28
}
