import { BoxGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, type Scene } from 'three'
import { type UnitDefinition } from '../simulation/definitions/unitDefinition'
import { type ObservedUnit } from '../simulation/observation/simulationView'
import { type UnitVisualDefinition } from './unitVisualDefinition'
import { type UnitVisualState } from './unitVisualState'

type CreateUnitVisualInput = {
  unit: ObservedUnit
  definition: UnitDefinition
  visualDefinition: UnitVisualDefinition
  scene: Scene
}

export const createUnitVisual = ({ unit: { side }, definition: { radius }, visualDefinition: { color, mounted }, scene }: CreateUnitVisualInput): UnitVisualState => {
  const mesh = new Group()
  const team = side === 'blue' ? 0x4f99d0 : 0xc45c54
  const body = new Mesh(new CylinderGeometry(radius * .76, radius, .78, 9), new MeshStandardMaterial({ color: team, roughness: .8 }))
  const head = new Mesh(new SphereGeometry(radius * .34, 8, 6), new MeshStandardMaterial({ color: 0xd9bd91 }))
  const badge = new Mesh(new BoxGeometry(.13, .62, .13), new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .12 }))
  const bg = new Mesh(new PlaneGeometry(.82, .065), new MeshBasicMaterial({ color: 0x211d19, side: DoubleSide }))
  const bar = new Mesh(new PlaneGeometry(.82, .05), new MeshBasicMaterial({ color: 0x7dc77a, side: DoubleSide }))

  body.position.y = .42
  body.castShadow = true
  mesh.add(body)
  head.position.y = .93
  mesh.add(head)
  badge.position.y = .5
  mesh.add(badge)
  if (mounted) {
    const horse = new Mesh(new BoxGeometry(.78, .5, 1.05), new MeshStandardMaterial({ color: 0x796247 }))

    horse.position.y = .35
    mesh.add(horse)
  }
  bg.rotation.x = -Math.PI / 2
  bg.position.set(0, 1.2, 0)
  mesh.add(bg)
  bar.rotation.x = -Math.PI / 2
  bar.position.set(0, 1.21, 0)
  mesh.add(bar)
  scene.add(mesh)
  return { mesh, bar }
}
