export type RenderLoop = ReturnType<typeof createRenderLoop>

export const createRenderLoop = (draw: (deltaSeconds: number, now: number) => void) => {
  let running = false
  let disposed = false
  let frameId: number | null = null
  let last = 0
  const frame = (now: number): void => {
    if (running && disposed === false) {
      const delta = Math.min(Math.max(0, (now - last) / 1000), .1)

      frameId = null
      last = now
      draw(delta, now)
      if (running && disposed === false) {
        frameId = requestAnimationFrame(frame)
      }
    }
  }
  const stop = (): void => {
    running = false
    if (frameId !== null) {
      cancelAnimationFrame(frameId)
      frameId = null
    }
  }

  return { start: () => {
    if (running === false && disposed === false) {
      running = true
      last = performance.now()
      frameId = requestAnimationFrame(frame)
    }
  }, stop, dispose: () => {
    stop()
    disposed = true
  }, isRunning: () => running }
}
