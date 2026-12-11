import corporations from '../../data/corporations/corporations.json'
import { factions } from '../../data/factions/factions'
import { robotVisualAssets } from '../../data/visuals/robotVisualAssets'
import { bosses } from '../../data/bosses/bosses'

// Validate authored manifests at game creation, never per frame or per simulation step.
export const validateRobotVisualAssets = (): void => {
  const owners = new Map([
    ...Object.values(factions).flatMap(({ corporationId, units }) => Object.values(units).map(({ id }) => [id, corporationId] as const)),
    ...Object.entries(bosses).flatMap(([factionId, definitions]) => definitions.map(({ id }) => [id, factionId] as const))
  ])

  for (const [id, asset] of Object.entries(robotVisualAssets)) {
    const valid = owners.has(id) && Object.hasOwn(corporations, asset.corporationId)
      && owners.get(id) === asset.corporationId
      && asset.silhouette.length > 0 && asset.equipment.length > 0
      && (asset.scale === undefined || (Number.isFinite(asset.scale) && asset.scale > 0))

    if (valid) {
      if (asset.status === 'ready' || asset.status === 'partial') {
        const { sprite: { frameFiles, size, idle, walk, walkFrameSeconds, attack, attackFrameSeconds, hit, hitFrameSeconds, block, death, groundAnchor, heal } } = asset
        const indices = [idle, ...(block === undefined ? [] : [block]), ...walk, ...attack, ...hit, ...(death?.frames ?? []), ...(heal?.frames ?? [])]
        const timings = [walkFrameSeconds, attackFrameSeconds, hitFrameSeconds, ...(death === undefined ? [] : [death.frameSeconds]), ...(heal === undefined ? [] : [heal.frameSeconds])]
        const validFrames = frameFiles.length > 0 && frameFiles.every(file => file.endsWith('.png'))
          && [walk, attack, hit, ...(death === undefined ? [] : [death.frames]), ...(heal === undefined ? [] : [heal.frames])].every(frames => frames.length > 0)
          && indices.every(index => Number.isInteger(index) && index >= 0 && index < frameFiles.length)
          && timings.every(seconds => Number.isFinite(seconds) && seconds > 0)
          && Number.isFinite(size) && size > 0 && Number.isFinite(groundAnchor) && groundAnchor >= 0 && groundAnchor <= 1

        if (validFrames === false) {
          throw new Error(`invalid-robot-sprite:${id}`)
        }
      }
    } else {
      throw new Error(`invalid-robot-asset:${id}`)
    }
  }
}
