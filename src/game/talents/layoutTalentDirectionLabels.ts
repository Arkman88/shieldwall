type DirectionLabelNode = { id: string; name: string; nodeType: string; direction: string | null }
type DirectionLabelsInput = { nodes: readonly DirectionLabelNode[]; positions: ReadonlyMap<string, { x: number; y: number }> }

export const layoutTalentDirectionLabels = ({ nodes, positions }: DirectionLabelsInput) => nodes
  .filter(({ nodeType }) => nodeType === 'direction')
  .flatMap(({ id, name }) => {
    const origin = positions.get(id)
    const branchPositions = nodes.filter(({ direction }) => direction === name).flatMap(({ id }) => {
      const position = positions.get(id)

      return position === undefined ? [] : [position]
    })
    const words = name.split(' ')
    const lines = words.length > 1 ? [words.slice(0, -1).join(' '), words.at(-1)!] : [name]

    return origin !== undefined && branchPositions.length > 0
      ? [{ id, name, lines, x: origin.x, y: Math.min(...branchPositions.map(({ y }) => y)) - 120 }]
      : []
  })
