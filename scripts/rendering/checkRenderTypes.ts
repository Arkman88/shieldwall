import { type SimulationRenderView } from '../../src/rendering/core/simulationRenderView'

// Compile-only assertions: the adapter keeps live identities while denying writes.
export const checkRenderTypes = (view: SimulationRenderView): void => {
  const unit = view.units[0]!
  const group = view.battleGroups[0]!

  // @ts-expect-error A renderer cannot modify combat state.
  unit.hp = 1
  // @ts-expect-error Routes are read-only, including their entries.
  unit.route.push({ q: 0, r: 0 })
  // @ts-expect-error Maps expose reads only.
  view.unitById.clear()
  // @ts-expect-error Sets expose reads only.
  unit.visibleHexes.add('0,0')
  // @ts-expect-error Nested group state is also read-only.
  group.anchor.x = 0
  // @ts-expect-error The render view does not expose the simulation scheduler.
  view.simulationStep(.05)
  // @ts-expect-error Spatial caches and occupancy are not a rendering contract.
  view.occupancyCosts.clear()
}
