import { type Kind } from '../entities/units/unitTypes'

export type ArmySetup = {
  kinds: readonly Kind[]
  columns: number
  blueOrigin: number
  redOrigin: number
  columnSpacing: number
  rowSpacing: number
}
