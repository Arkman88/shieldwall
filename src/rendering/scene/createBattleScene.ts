import { Color, DirectionalLight, HemisphereLight, PCFSoftShadowMap, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { createBattlefield } from './createBattlefield'
import { type ResourceManager } from '../resources/resourceManager'
import { type HeightMap } from '../../simulation/world/terrain/heightMap'

type BattleSceneInput = { container: HTMLElement; resources: ResourceManager; battlefieldArena?: { x: number; z: number }; heightMap?: HeightMap }

export const createBattleScene = ({ container, resources, battlefieldArena, heightMap }: BattleSceneInput) => {
  const scene = new Scene()
  const camera = new PerspectiveCamera(43, 1, .1, 180)
  const renderer = new WebGLRenderer({ antialias: true })
  const sun = new DirectionalLight(0xe4f0ff, 2.1)
  let fieldResources = resources.createScope()
  let field = createBattlefield(scene, battlefieldArena, heightMap)
  let fieldArena = battlefieldArena
  let fieldMap = heightMap
  const setBattlefield = (arena: BattleSceneInput['battlefieldArena'], nextHeightMap?: HeightMap): void => {
    if (fieldMap !== nextHeightMap || (nextHeightMap === undefined && (fieldArena?.x !== arena?.x || fieldArena?.z !== arena?.z))) {
      field.removeFromParent()
      fieldResources.dispose()
      fieldResources = resources.createScope()
      field = createBattlefield(scene, arena, nextHeightMap)
      fieldResources.trackTree(field)
      fieldArena = arena
      fieldMap = nextHeightMap
    }
  }

  scene.background = new Color(0x111b25)
  camera.position.set(0, 39, 37)
  camera.lookAt(0, 0, 0)
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  container.appendChild(renderer.domElement)
  scene.add(new HemisphereLight(0xd7e2e2, 0x303a45, 2))
  sun.position.set(-13, 28, 16)
  sun.castShadow = true
  scene.add(sun)
  fieldResources.trackTree(field)
  return { scene, camera, renderer, setBattlefield, dispose: () => {
    // LightShadow owns lazily allocated shadow render targets.
    sun.shadow.dispose()
    fieldResources.dispose()
    scene.clear()
    renderer.dispose()
    renderer.forceContextLoss()
    renderer.domElement.remove()
  } }
}
