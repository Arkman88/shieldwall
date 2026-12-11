import { robotVisualAssets } from '../data/visuals/robotVisualAssets'
import { resolveEvolutionVisualId } from '../game/evolutions/resolveEvolutionVisualId'
import { factionAppearances } from '../data/visuals/factionAppearances'
import { factions } from '../data/factions/factions'
import { unitAppearances } from '../data/visuals/unitAppearances'
import { unitClasses } from '../game/units/unitClasses'
import { type FactionId, type ClassId } from '../game/army/armyTypes'
import { type UnitVisualDefinition } from '../rendering/units/unitVisualDefinition'

type FactionVisualInput = { factionId: FactionId; classId: ClassId; radius: number; evolutionIds?: readonly string[] }

export const resolveFactionVisual = ({ factionId, classId, radius, evolutionIds = [] }: FactionVisualInput): UnitVisualDefinition => {
  const { role, visualId } = unitClasses[classId]
  const faction = factions[factionId]
  const factionAppearance = factionAppearances[faction.visualId]
  const robotAsset = robotVisualAssets[faction.units[classId]?.id ?? '']
  const appearance = unitAppearances[resolveEvolutionVisualId(evolutionIds) ?? faction.units[classId]?.visualId ?? visualId]

  if (appearance !== undefined && factionAppearance !== undefined) {
    return { ...appearance, sprite: robotAsset?.status === 'ready' ? robotAsset.sprite : undefined, radius, factionStyle: factionAppearance.style, color: appearance.color ^ factionAppearance.colorXor, mounted: role === 'mounted-melee' || role === 'mounted-ranged' }
  }
  throw new Error(`missing-unit-appearance:${visualId}`)
}
