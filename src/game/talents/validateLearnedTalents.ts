type TalentLink = { id: string; connectedNodeIds: readonly string[] }
type ValidateLearnedTalentsInput = { learnedIds: readonly string[]; nodes: readonly TalentLink[] }

// Validate the learned subgraph, rather than purchase order: links are bidirectional.
export const validateLearnedTalents = ({ learnedIds, nodes }: ValidateLearnedTalentsInput): boolean => {
  const catalog = new Map(nodes.map(node => [node.id, node]))
  const learned = new Set(learnedIds)
  const reached = new Set(['hero'])
  const pending = ['hero']

  if (learned.size === learnedIds.length && learned.has('hero') === false && learnedIds.every(id => catalog.has(id))) {
    while (pending.length > 0) {
      const id = pending.pop()
      const node = id === undefined ? undefined : catalog.get(id)

      if (node !== undefined) {
        for (const neighbor of node.connectedNodeIds) {
          if (learned.has(neighbor) && reached.has(neighbor) === false) {
            reached.add(neighbor)
            pending.push(neighbor)
          }
        }
      }
    }
    return learnedIds.every(id => reached.has(id))
  }
  return false
}
