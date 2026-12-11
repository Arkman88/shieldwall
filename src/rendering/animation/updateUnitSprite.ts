import { type ObservedUnit } from '../../simulation/observation/simulationView'
import { type UnitSpriteState } from '../units/createUnitSprite'

const WALK_START_SPEED = .05
const WALK_STOP_SPEED = .025
const WALK_RESTART_SECONDS = .12
const WALK_REFERENCE_SPEED = 1
const MAX_WALK_RATE = 2.5
const FACING_MIN_SPEED = .12

type UnitSpriteAnimationInput = { unit: ObservedUnit; spriteAnimation: UnitSpriteState; elapsed: number; targetX?: number }

export const updateUnitSprite = ({ unit: { alive, cooldown, hp, healCooldown, attackFlash, vx, vz, x, defenseFlash, defenseEvent }, spriteAnimation, elapsed, targetX }: UnitSpriteAnimationInput): void => {
  const { sprite, materials, rightGeometry, leftGeometry, lastCooldown, lastHp, lastHealCooldown, spriteDefinition: { idle, walk, walkFrameSeconds, attack, attackFrameSeconds, hit, hitFrameSeconds, block, heal, death } } = spriteAnimation
  const speed = Math.hypot(vx, vz)
  const moving = alive && speed > (spriteAnimation.moving ? WALK_STOP_SPEED : WALK_START_SPEED)
  const deltaSeconds = Math.max(0, elapsed - (spriteAnimation.lastElapsed ?? elapsed))
  const attacking = elapsed - spriteAnimation.attackAt < attack.length * attackFrameSeconds || (cooldown > lastCooldown && attackFlash > 0)
  const direction = moving && attacking === false ? vx : targetX === undefined ? vx : targetX - x
  const facingThreshold = moving && attacking === false ? FACING_MIN_SPEED : .05
  let frame = idle

  // Simulation time keeps pose playback in sync with pause and battle speed.
  if (moving) {
    if (spriteAnimation.moving) {
      // Integrate cadence so speed changes preserve the current step.
      spriteAnimation.walkTime += deltaSeconds * Math.min(MAX_WALK_RATE, speed / WALK_REFERENCE_SPEED)
    } else if (elapsed - spriteAnimation.lastMovingAt > WALK_RESTART_SECONDS) {
      spriteAnimation.walkTime = 0
    }
    spriteAnimation.lastMovingAt = elapsed
  }
  if (moving || (alive && elapsed - spriteAnimation.lastMovingAt <= WALK_RESTART_SECONDS)) {
    frame = walk[Math.floor(spriteAnimation.walkTime / walkFrameSeconds) % walk.length] ?? idle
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
  if (Math.abs(direction) > facingThreshold) {
    sprite.geometry = direction > 0 ? rightGeometry : leftGeometry
  }
  sprite.material = materials[frame] ?? sprite.material
  spriteAnimation.lastCooldown = cooldown
  spriteAnimation.lastHp = hp
  spriteAnimation.lastHealCooldown = healCooldown ?? 0
  spriteAnimation.lastElapsed = elapsed
  spriteAnimation.moving = moving
}
