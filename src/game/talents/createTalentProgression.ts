import { type FactionProgress } from '../progression/progressionTypes'

type TalentLink = { id: string; connectedNodeIds: readonly string[] }
type TalentProgressionInput = { progress: FactionProgress; nodes: readonly TalentLink[]; onChange?: () => void }

// Owns purchases and refunds; callers supply a validated, approved catalog.
export const createTalentProgression = ({ progress, nodes, onChange }: TalentProgressionInput) => {
  const catalog = new Map(nodes.map(node => [node.id, node]))
  const available = (id: string): boolean => {
    const node = catalog.get(id)

    return id !== 'hero' && node !== undefined && progress.talents.includes(id) === false && node.connectedNodeIds.some(neighbor => neighbor === 'hero' || progress.talents.includes(neighbor))
  }
  const purchase = (id: string): void => {
    if (Number.isSafeInteger(progress.hero.talentPoints) && progress.hero.talentPoints > 0 && available(id)) {
      progress.talents.push(id)
      progress.hero.talentPoints--
      onChange?.()
    } else {
      throw new Error('talent-purchase-unavailable')
    }
  }
  const reset = (): void => {
    progress.hero.talentPoints += progress.talents.length
    progress.talents = []
    onChange?.()
  }

  return { available, purchase, reset }
}
