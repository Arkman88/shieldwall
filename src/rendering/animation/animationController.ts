import { type ObservedUnit } from '../../simulation/observation/simulationView'
import { type UnitVisualState } from '../units/unitVisualState'

export type AnimationState = 'idle' | 'movement' | 'attack' | 'hit' | 'knockback' | 'death' | 'healing'
type AnimationInput = { unit: ObservedUnit; visual: UnitVisualState; deltaSeconds: number; elapsed: number }

// Only presentation history is stored here. No callbacks enter combat or movement.
export const createAnimationController = () => {
  const history = new Map<number, { hp: number; pulse: number; state: AnimationState; deathAge: number; height: number }>()
  const update = ({ unit: { id, hp, vx, vz, attackFlash, knockVx, knockVz, alive, criticalFlash, damageFlash, healFlash, defenseFlash, defenseEvent }, visual: { mesh, model, bar, effect, spriteAnimation }, deltaSeconds, elapsed }: AnimationInput): AnimationState => {
    const previous = history.get(id) ?? { hp: hp, pulse: 0, state: 'idle' as AnimationState, deathAge: 0, height: model.position.y }
    const deathDuration = spriteAnimation?.spriteDefinition.death === undefined ? .35 : spriteAnimation.spriteDefinition.death.frames.length * spriteAnimation.spriteDefinition.death.frameSeconds
    const moving = Math.hypot(vx, vz) > .05
    let state: AnimationState = moving ? 'movement' : 'idle'

    if (hp !== previous.hp) {
      previous.state = hp > previous.hp ? 'healing' : 'hit'
      previous.pulse = .22
    }
    previous.pulse = Math.max(0, previous.pulse - deltaSeconds)
    if (attackFlash > 0) {
      state = 'attack'
    }
    if (previous.pulse > 0) {
      state = previous.state
    }
    if (Math.hypot(knockVx, knockVz) > .1) {
      state = 'knockback'
    }
    if (alive === false) {
      state = 'death'
      previous.deathAge += deltaSeconds
    }
    if (moving && spriteAnimation === undefined) {
      model.rotation.y = Math.atan2(vx, vz)
    }
    model.rotation.x = spriteAnimation !== undefined ? 0 : state === 'attack' ? -.2 * attackFlash / .16 : state === 'knockback' ? -.15 : 0
    model.rotation.z = spriteAnimation !== undefined && (alive || spriteAnimation.spriteDefinition.death !== undefined) ? 0 : state === 'hit' ? Math.sin(previous.pulse * 45) * .12 : state === 'death' ? Math.min(1, previous.deathAge / .3) * Math.PI / 2 : 0
    model.position.y = previous.height + (state === 'movement' && spriteAnimation === undefined ? Math.sin(elapsed * 14 + id) * .025 : state === 'healing' ? .08 * previous.pulse / .22 : 0)
    mesh.visible = alive || previous.deathAge < deathDuration
    bar.visible = alive
    if (effect !== undefined) {
      effect.visible = alive && ((defenseFlash ?? 0) > 0 || (criticalFlash ?? 0) > 0 || (damageFlash ?? 0) > 0 || (healFlash ?? 0) > 0 || state === 'knockback')
      effect.material.color.set((defenseFlash ?? 0) > 0 ? defenseEvent === 'miss' ? 0xc5e9ed : defenseEvent === 'block' ? 0xe6d8a7 : 0xc389f5 : (criticalFlash ?? 0) > 0 ? 0xffd43b : (healFlash ?? 0) > 0 ? 0x62f598 : state === 'knockback' ? 0x73baff : 0xff625a)
    }
    previous.hp = hp
    previous.state = state
    history.set(id, previous)
    return state
  }

  return { update, remove: (id: number) => { history.delete(id) }, clear: () => { history.clear() } }
}
