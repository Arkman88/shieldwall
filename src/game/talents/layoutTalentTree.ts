type LayoutNode = { id: string; connectedNodeIds: readonly string[] }

// Alternating directions have a pronounced height offset within separate territories.
export const layoutTalentTree = (nodes: readonly LayoutNode[]) => {
  const positions = new Map<string, { x: number; y: number }>()
  const catalog = new Map(nodes.map(node => [node.id, node]))
  const bases = catalog.get('hero')?.connectedNodeIds ?? []

  positions.set('hero', { x: 0, y: 0 })
  for (const [baseIndex, baseId] of bases.entries()) {
    const directions = catalog.get(baseId)?.connectedNodeIds.filter(id => id !== 'hero') ?? []

    positions.set(baseId, { x: (baseIndex - 1.5) * 1600, y: -250 })
    for (const [directionIndex, directionId] of directions.entries()) {
      const specialties = catalog.get(directionId)?.connectedNodeIds.filter(id => id !== baseId) ?? []
      const directionX = (baseIndex * 2 + directionIndex - 3.5) * 800
      const stagger = (baseIndex * 2 + directionIndex) % 2 * 650

      positions.set(directionId, { x: directionX, y: -550 - stagger })
      for (const [specialtyIndex, specialtyId] of specialties.entries()) {
        const prefix = specialtyId.split('-')[0]
        const branch = nodes.filter(node => node.id.startsWith(`${prefix}-`))
        const centerX = directionX + (specialtyIndex - .5) * 400

        for (const [index, node] of branch.entries()) {
          const level = index === 0 ? 0 : index < 5 ? Math.ceil(index / 2) : index === 5 ? 3 : 4
          const offset = index === 0 || index === 5 ? 0 : index % 2 === 1 ? -100 : 100

          positions.set(node.id, { x: centerX + offset, y: -850 - stagger - level * 240 })
        }
      }
    }
  }
  return positions
}
