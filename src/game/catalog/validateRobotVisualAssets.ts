import corporations from '../../data/corporations/corporations.json'
import { factions } from '../../data/factions/factions'
import { robotVisualAssets } from '../../data/visuals/robotVisualAssets'

// Validate authored manifests at game creation, never per frame or per simulation step.
export const validateRobotVisualAssets = (): void => {
  const units = Object.values(factions).flatMap(({ units }) => Object.values(units))

  for (const [id, asset] of Object.entries(robotVisualAssets)) {
    const unit = units.find(unit => unit.id === id)
    const valid = unit !== undefined && Object.hasOwn(corporations, asset.corporationId)
      && factions[unit.factionId as keyof typeof factions].corporationId === asset.corporationId
      && asset.silhouette.length > 0 && asset.equipment.length > 0

    if (valid) {
      if (asset.status === 'ready') {
        const { sprite: { frameFiles, size, idle, walk, walkFrameSeconds, attack, attackFrameSeconds, hit, hitFrameSeconds, block, death, groundAnchor, heal } } = asset
        const indices = [idle, block, ...walk, ...attack, ...hit, ...death.frames, ...(heal?.frames ?? [])]
        const timings = [walkFrameSeconds, attackFrameSeconds, hitFrameSeconds, death.frameSeconds, ...(heal === undefined ? [] : [heal.frameSeconds])]
        const validFrames = frameFiles.length > 0 && frameFiles.every(file => file.endsWith('.png'))
          && [walk, attack, hit, death.frames, ...(heal === undefined ? [] : [heal.frames])].every(frames => frames.length > 0)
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
