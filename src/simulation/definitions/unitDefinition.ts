export type UnitDefinition = {
  hp: number
  dmg: number
  speed: number
  range: number
  // Seconds between actions, preserving the existing prototype's rate semantics.
  rate: number
  radius: number
  vision: number
  heal?: number
  push?: number
}
