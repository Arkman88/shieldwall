import { isRecord } from '../army/isRecord'
import { validateLearnedTalents } from './validateLearnedTalents'

type TalentNode = { id: string; name: string; description: string; nodeType: string; connectedNodeIds: string[] }

// Parses design catalogs. Descriptions are text, never executable combat effects.
export const parseTalentCatalog = (input: unknown): readonly TalentNode[] => {
  const nodes: TalentNode[] = []
  const ids = new Set<string>()

  if (Array.isArray(input) && input.length > 0) {
    for (const node of input) {
      if (isRecord(node) && typeof node.id === 'string' && node.id.length > 0 && ids.has(node.id) === false && typeof node.name === 'string' && node.name.length > 0 && typeof node.description === 'string' && node.description.length > 0 && typeof node.nodeType === 'string' && ['hero', 'base', 'direction', 'normal', 'keystone', 'terminal'].includes(node.nodeType) && Array.isArray(node.connectedNodeIds) && node.connectedNodeIds.every(id => typeof id === 'string' && id !== node.id) && new Set(node.connectedNodeIds).size === node.connectedNodeIds.length && Object.hasOwn(node, 'effect') === false) {
        ids.add(node.id)
        nodes.push({ id: node.id, name: node.name, description: node.description, nodeType: node.nodeType, connectedNodeIds: [...node.connectedNodeIds] })
      } else {
        throw new Error('invalid-talent-catalog: node contract')
      }
    }
    const catalog = new Map(nodes.map(node => [node.id, node]))
    const validLinks = nodes.every(node => node.connectedNodeIds.every(id => catalog.get(id)?.connectedNodeIds.includes(node.id)))

    if (catalog.get('hero')?.nodeType === 'hero' && nodes.filter(node => node.nodeType === 'hero').length === 1 && validLinks && validateLearnedTalents({ learnedIds: nodes.filter(node => node.id !== 'hero').map(node => node.id), nodes })) {
      return nodes
    }
  }
  throw new Error('invalid-talent-catalog: empty, disconnected or invalid links')
}
