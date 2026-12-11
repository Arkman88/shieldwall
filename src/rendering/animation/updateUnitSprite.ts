import { type ObservedUnit } from '../../simulation/observation/simulationView'
import { type UnitSpriteState } from '../units/createUnitSprite'

type UnitSpriteAnimationInput = { unit: ObservedUnit; spriteAnimation: UnitSpriteState; elapsed: number; targetX?: number }

export const updateUnitSprite = ({ unit: { alive, cooldown, hp, healCooldown, attackFlash, vx, vz, x, defenseFlash, defenseEvent }, spriteAnimation, elapsed, targetX }: UnitSpriteAnimationInput): void => {
  const { sprite, materials, rightGeometry, leftGeometry, lastCooldown, lastHp, lastHealCooldown, spriteDefinition: { idle, walk, walkFrameSeconds, attack, attackFrameSeconds, hit, hitFrameSeconds, block, heal, death } } = spriteAnimation
  const direction = targetX === undefined ? vx : targetX - x
  const moving = Math.hypot(vx, vz) > .05
  let frame = idle

  // Simulation time keeps pose playback in sync with pause and battle speed.
  if (moving) {
    if (spriteAnimation.moving === false) {
      spriteAnimation.walkAt = elapsed
    }
    frame = walk[Math.floor((elapsed - spriteAnimation.walkAt) / walkFrameSeconds) % walk.length] ?? idle
  }
  if (cooldown > lastCooldown && attackFlash > 0) {
    spriteAnimation.attackAt = elapsed
  }
  if ((healCooldown ?? 0) > lastHealCooldown && heal !== undefined) {
    spriteAnimation.healAt = elapsed
  }
  if (hp < lastHp) {
    spriteAnimation.hitAt = elapsed
  }
  if (elapsed - spriteAnimation.attackAt < attack.length * attackFrameSeconds) {
    frame = attack[Math.floor((elapsed - spriteAnimation.attackAt) / attackFrameSeconds)] ?? idle
  }
  if (heal !== undefined && elapsed - spriteAnimation.healAt < heal.frames.length * heal.frameSeconds) {
    frame = heal.frames[Math.floor((elapsed - spriteAnimation.healAt) / heal.frameSeconds)] ?? idle
  }
  if (elapsed - spriteAnimation.hitAt < hit.length * hitFrameSeconds) {
    frame = hit[Math.floor((elapsed - spriteAnimation.hitAt) / hitFrameSeconds)] ?? idle
  }
  if (block !== undefined && (defenseFlash ?? 0) > 0 && defenseEvent === 'block') {
    frame = block
  }
  if (alive === false && death !== undefined) {
    spriteAnimation.deathAt ??= elapsed
    frame = death.frames[Math.min(death.frames.length - 1, Math.floor((elapsed - spriteAnimation.deathAt) / death.frameSeconds))] ?? idle
  }
  if (Math.abs(direction) > .05) {
    sprite.geometry = direction > 0 ? rightGeometry : leftGeometry
  }
  sprite.material = materials[frame] ?? sprite.material
  spriteAnimation.lastCooldown = cooldown
  spriteAnimation.lastHp = hp
  spriteAnimation.lastHealCooldown = healCooldown ?? 0
  spriteAnimation.moving = moving
}
