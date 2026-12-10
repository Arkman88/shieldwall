import { Color, DirectionalLight, HemisphereLight, PCFSoftShadowMap, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { createBattlefield } from './createBattlefield'
import { type ResourceManager } from '../resources/resourceManager'

type BattleSceneInput = { container: HTMLElement; resources: ResourceManager; battlefieldArena?: { x: number; z: number } }

export const createBattleScene = ({ container, resources, battlefieldArena }: BattleSceneInput) => {
  const scene = new Scene()
  const camera = new PerspectiveCamera(43, 1, .1, 180)
  const renderer = new WebGLRenderer({ antialias: true })
  const sun = new DirectionalLight(0xffe5c3, 2.1)
  const environment = resources.createScope()

  scene.background = new Color(0x18221e)
  camera.position.set(0, 39, 37)
  camera.lookAt(0, 0, 0)
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  container.appendChild(renderer.domElement)
  scene.add(new HemisphereLight(0xd7e2e2, 0x35372a, 2))
  sun.position.set(-13, 28, 16)
  sun.castShadow = true
  scene.add(sun)
  createBattlefield(scene, battlefieldArena)
  environment.trackTree(scene)
  return { scene, camera, renderer, dispose: () => {
    // LightShadow owns lazily allocated shadow render targets.
    sun.shadow.dispose()
    environment.dispose()
    scene.clear()
    renderer.dispose()
    renderer.forceContextLoss()
    renderer.domElement.remove()
  } }
}
