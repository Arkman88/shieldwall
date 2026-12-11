import { robotVisualAssets } from '../data/visuals/robotVisualAssets'
import { resolveEvolutionVisualId } from '../game/evolutions/resolveEvolutionVisualId'
import { factionAppearances } from '../data/visuals/factionAppearances'
import { factions } from '../data/factions/factions'
import { unitAppearances } from '../data/visuals/unitAppearances'
import { unitClasses } from '../game/units/unitClasses'
import { type FactionId, type ClassId } from '../game/army/armyTypes'
import { type UnitVisualDefinition } from '../rendering/units/unitVisualDefinition'

type FactionVisualInput = { factionId: FactionId; classId: ClassId; radius: number; evolutionIds?: readonly string[]; bossId?: string }

export const resolveFactionVisual = ({ factionId, classId, radius, evolutionIds = [], bossId }: FactionVisualInput): UnitVisualDefinition => {
  const { visualId } = unitClasses[classId]
  const faction = factions[factionId]
  const factionAppearance = factionAppearances[faction.visualId]
  const robotAsset = (bossId === undefined ? undefined : robotVisualAssets[bossId]) ?? robotVisualAssets[faction.units[classId]?.id ?? '']
  const appearance = unitAppearances[resolveEvolutionVisualId(evolutionIds) ?? faction.units[classId]?.visualId ?? visualId]

  if (appearance !== undefined && factionAppearance !== undefined) {
    return { ...appearance, sprite: robotAsset?.status === 'ready' || robotAsset?.status === 'partial' ? robotAsset.sprite : undefined, scale: robotAsset?.scale ?? 1, radius, color: appearance.color ^ factionAppearance.colorXor }
  }
  throw new Error(`missing-unit-appearance:${visualId}`)
}
