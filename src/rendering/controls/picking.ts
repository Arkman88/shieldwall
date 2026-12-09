import { Raycaster, Vector2, type PerspectiveCamera, type Object3D } from 'three'

type PickingInput = { canvas: HTMLCanvasElement; camera: PerspectiveCamera; getObjects: () => Object3D[] }

export const createPicking = ({ canvas, camera, getObjects }: PickingInput) => {
  const raycaster = new Raycaster()
  const mouse = new Vector2()

  return ({ clientX, clientY }: PointerEvent): number | null => {
    const bounds = canvas.getBoundingClientRect()

    if (bounds.width > 0 && bounds.height > 0) {
      const objects = getObjects()
      let object: Object3D | null = null

      mouse.set((clientX - bounds.left) / bounds.width * 2 - 1, -(clientY - bounds.top) / bounds.height * 2 + 1)
      camera.updateMatrixWorld()
      for (const object of objects) {
        object.updateWorldMatrix(true, true)
      }
      raycaster.setFromCamera(mouse, camera)
      object = raycaster.intersectObjects(objects, true)[0]?.object ?? null

      while (object !== null) {
        const { unitId } = object.userData

        if (typeof unitId === 'number') {
          return unitId
        }
        object = object.parent
      }
    }
    return null
  }
}
