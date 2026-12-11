import { MathUtils, type PerspectiveCamera } from 'three'

export type CameraMode = 'free' | 'overview'
type CameraControllerInput = { canvas: HTMLCanvasElement; camera: PerspectiveCamera; onClick: (event: PointerEvent) => void; getHorizontalBounds?: () => { minX: number; maxX: number } }

export const createCameraController = ({ canvas, camera, onClick, getHorizontalBounds }: CameraControllerInput) => {
  let pointerId: number | null = null
  let lastX = 0
  let lastY = 0
  let distance = 0
  let mode: CameraMode = 'free'
  const look = (): void => { camera.lookAt(camera.position.x, 0, camera.position.z - 37) }
  const down = (event: PointerEvent): void => {
    if (event.button === 0 && pointerId === null) {
      pointerId = event.pointerId
      lastX = event.clientX
      lastY = event.clientY
      distance = 0
      canvas.setPointerCapture(event.pointerId)
    }
  }
  const move = (event: PointerEvent): void => {
    if (pointerId === event.pointerId) {
      const dx = event.clientX - lastX
      const dy = event.clientY - lastY

      lastX = event.clientX
      lastY = event.clientY
      distance += Math.hypot(dx, dy)
      if (mode === 'free') {
        const bounds = getHorizontalBounds?.()
        const nextX = camera.position.x - dx * .035

        camera.position.x = bounds === undefined ? nextX : MathUtils.clamp(nextX, bounds.minX, bounds.maxX)
        camera.position.z -= dy * .035
        look()
      }
    }
  }
  const cancel = (): void => {
    const capturedId = pointerId

    pointerId = null
    if (capturedId !== null && canvas.hasPointerCapture(capturedId)) {
      canvas.releasePointerCapture(capturedId)
    }
  }
  const up = (event: PointerEvent): void => {
    if (pointerId === event.pointerId) {
      const clicked = distance < 4

      cancel()
      if (clicked) {
        onClick(event)
      }
    }
  }
  const wheel = (event: WheelEvent): void => {
    camera.position.y = MathUtils.clamp(camera.position.y + event.deltaY * .025, 23, 65)
    look()
  }

  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', cancel)
  canvas.addEventListener('lostpointercapture', cancel)
  canvas.addEventListener('wheel', wheel, { passive: true })
  return { setMode: (value: CameraMode) => {
    mode = value
    if (mode === 'overview') {
      camera.position.set(0, 65, 37)
      look()
    }
  }, dispose: () => {
    cancel()
    canvas.removeEventListener('pointerdown', down)
    canvas.removeEventListener('pointermove', move)
    canvas.removeEventListener('pointerup', up)
    canvas.removeEventListener('pointercancel', cancel)
    canvas.removeEventListener('lostpointercapture', cancel)
    canvas.removeEventListener('wheel', wheel)
  } }
}
