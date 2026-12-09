import { strictEqual, ok, deepStrictEqual } from 'node:assert'
import { mkdir, writeFile } from 'node:fs/promises'

// Use an installed Playwright without adding a game runtime dependency.
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const baseURL = process.env.RENDERER_BASE_URL ?? 'http://127.0.0.1:5173'
const artifactDirectory = new URL('../../docs/architecture/stage7/', import.meta.url)
const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_EXECUTABLE ? { executablePath: process.env.CHROME_EXECUTABLE } : {}), args: ['--use-angle=metal'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 })
const errors = []
const report = { date: '2026-12-10', viewport: '1440x1000 DPR 1', browser: browser.version(), checks: [], measurements: [], errors }
const check = (name, actual) => { report.checks.push({ name, result: 'PASS', actual }) }
const state = () => page.evaluate(() => ({ ...__stage7.battleRenderer.getMetrics(), elapsed: __stage7.context.elapsed, alive: __stage7.context.units.filter(unit => unit.alive).length, paused: __stage7.runner.paused, speed: __stage7.runner.simulationSpeed, pendingRAF: __rafState.pending.size, listeners: __rafState.listeners.size }))
const waitFrames = async (count = 5) => {
  const before = await state()

  await page.waitForFunction(frames => __stage7.battleRenderer.getMetrics().frames >= frames, before.frames + count)
}
const measure = async name => {
  const before = await state()

  // A measurement window, not a synchronization substitute.
  await page.waitForTimeout(2000)
  const after = await state()
  const measured = { name, frames: after.frames - before.frames, fps: after.fps, drawCalls: after.drawCalls, triangles: after.triangles, geometries: after.geometries, materials: after.materials, gpuGeometries: after.gpuGeometries, gpuTextures: after.gpuTextures, unitUpdateMs: after.unitUpdateMs, debugUpdateMs: after.debugUpdateMs, hpBarUpdates: after.hpBarUpdates - before.hpBarUpdates, elapsedDelta: after.elapsed - before.elapsed, pendingRAF: after.pendingRAF }

  report.measurements.push(measured)
  return measured
}

try {
  await mkdir(artifactDirectory, { recursive: true })
  page.on('pageerror', error => errors.push(String(error)))
  page.on('console', message => {
    if (message.type() === 'error') { errors.push(message.text()) }
  })
  // Instrument scheduling before App loads. No fake WebGL, DOM, simulation or renderer.
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window)
    const cancel = window.cancelAnimationFrame.bind(window)
    const add = EventTarget.prototype.addEventListener
    const remove = EventTarget.prototype.removeEventListener
    const pending = new Set()
    const listeners = new Set()
    const tracked = new Set(['resize', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture', 'wheel'])

    window.__rafState = { pending, listeners }
    window.requestAnimationFrame = callback => {
      const id = request(now => { pending.delete(id); callback(now) })

      pending.add(id)
      return id
    }
    window.cancelAnimationFrame = id => { pending.delete(id); cancel(id) }
    EventTarget.prototype.addEventListener = function(type, listener, options) {
      if (tracked.has(type) && new Error().stack.includes('/src/rendering/')) { listeners.add(listener) }
      return add.call(this, type, listener, options)
    }
    EventTarget.prototype.removeEventListener = function(type, listener, options) {
      if (tracked.has(type)) { listeners.delete(listener) }
      return remove.call(this, type, listener, options)
    }
  })
  await page.route('**/favicon.ico', route => route.fulfill({ status: 204 }))
  // Test-only exports of lexical App bindings. Product has no test globals or debug backdoors.
  await page.route('**/src/app/startApplication.ts*', async route => {
    const response = await route.fetch()
    const source = await response.text()

    await route.fulfill({ response, body: `${source}\nglobalThis.__stage7 = { context, runner, battleRenderer, reset, dispose, getSelectedId: () => selectedId };` })
  })
  await page.goto(baseURL)
  await page.waitForFunction(() => globalThis.__stage7?.battleRenderer.getMetrics().frames > 3)
  strictEqual(await page.locator('canvas').count(), 1)
  report.webgl = await page.locator('canvas').evaluate(canvas => {
    const gl = canvas.getContext('webgl2')
    const extension = gl.getExtension('WEBGL_debug_renderer_info')

    return { version: gl.getParameter(gl.VERSION), vendor: extension ? gl.getParameter(extension.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR), renderer: extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) }
  })
  await page.locator('#army-size').selectOption('100')
  await page.locator('#pause').click()
  await waitFrames()
  strictEqual((await state()).units, 200)
  strictEqual((await state()).alive, 200)
  check('WebGLRenderer + battlefield + 200 visuals', await state())
  await page.screenshot({ path: new URL('200-units.png', artifactDirectory).pathname })
  await measure('200 units paused, debug off')
  const initialPaused = await state()

  await page.evaluate(() => { __stage7.battleRenderer.start(); __stage7.battleRenderer.start() })
  await waitFrames()
  strictEqual((await state()).pendingRAF, 2)
  strictEqual((await state()).elapsed, initialPaused.elapsed)
  check('pause keeps renderer active; repeated start has one render RAF', await state())
  await page.evaluate(() => __stage7.battleRenderer.stop())
  const stopped = await state()

  await page.waitForTimeout(150)
  strictEqual((await state()).frames, stopped.frames)
  strictEqual((await state()).pendingRAF, 1)
  await page.evaluate(() => { __stage7.battleRenderer.start(); __stage7.battleRenderer.start() })
  await waitFrames()
  strictEqual((await state()).pendingRAF, 2)
  check('stop/start independent of runner', await state())

  // Project a known unit with the original camera specification, then use real pointer input.
  const picked = await page.evaluate(async () => {
    const { PerspectiveCamera, Vector3 } = await import('/node_modules/three/build/three.module.js')
    const canvas = document.querySelector('canvas')
    const bounds = canvas.getBoundingClientRect()
    const camera = new PerspectiveCamera(43, bounds.width / bounds.height, .1, 180)
    const unit = __stage7.context.units[10]
    const point = new Vector3(unit.x, .8, unit.z)

    camera.position.set(0, 39, 37)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    point.project(camera)
    return { id: unit.id, x: bounds.left + (point.x + 1) * bounds.width / 2, y: bounds.top + (1 - point.y) * bounds.height / 2 }
  })

  await page.mouse.click(picked.x, picked.y)
  strictEqual(await page.evaluate(() => __stage7.getSelectedId()), picked.id)
  check('picking returns unit ID through callback', picked.id)
  await page.locator('#debug').check()
  await waitFrames(20)
  await measure('200 units paused, selected unit, debug on')
  await page.screenshot({ path: new URL('200-units-debug.png', artifactDirectory).pathname })
  await page.locator('#debug').uncheck()
  await waitFrames()
  const bounds = await page.locator('canvas').boundingBox()

  await page.mouse.click(bounds.x + bounds.width * .5, bounds.y + 70)
  strictEqual(await page.evaluate(() => __stage7.getSelectedId()), null)
  check('empty click cancels selection', true)
  const beforeCamera = await page.screenshot()

  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
  await page.mouse.down()
  await page.mouse.move(bounds.x + bounds.width / 2 + 70, bounds.y + bounds.height / 2 + 35, { steps: 8 })
  await page.mouse.up()
  await page.mouse.wheel(0, 260)
  await waitFrames()
  ok(Buffer.compare(beforeCamera, await page.screenshot()) !== 0)
  strictEqual(await page.evaluate(() => __stage7.getSelectedId()), null)
  await page.evaluate(() => __stage7.battleRenderer.setCameraMode('overview'))
  await waitFrames()
  check('camera drag + zoom + overview; drag does not select', true)
  await page.setViewportSize({ width: 1200, height: 800 })
  await waitFrames()
  const resized = await page.locator('canvas').evaluate(canvas => ({ width: canvas.width, height: canvas.height, cssWidth: canvas.clientWidth, cssHeight: canvas.clientHeight }))

  strictEqual(resized.width, resized.cssWidth)
  strictEqual(resized.height, resized.cssHeight)
  check('resize updates canvas to container', resized)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await waitFrames()
  await page.reload()
  await page.waitForFunction(() => globalThis.__stage7?.battleRenderer.getMetrics().frames > 3)
  await page.locator('#army-size').selectOption('100')
  await page.locator('#pause').click()
  await waitFrames()
  const baseline = await state()
  const resets = []

  for (let index = 0; index < 10; index++) {
    await page.locator('#reset').click()
    await page.locator('#pause').click()
    await waitFrames()
    const current = await state()

    strictEqual(current.units, 200)
    strictEqual(current.geometries, baseline.geometries)
    strictEqual(current.materials, baseline.materials)
    strictEqual(current.gpuGeometries, baseline.gpuGeometries)
    strictEqual(current.gpuTextures, baseline.gpuTextures)
    strictEqual(current.listeners, baseline.listeners)
    strictEqual(current.pendingRAF, 2)
    strictEqual(await page.evaluate(() => __stage7.getSelectedId()), null)
    resets.push({ gpuGeometries: current.gpuGeometries, materials: current.materials, gpuTextures: current.gpuTextures })
  }
  check('10 real resets: stable GPU counts/listeners/RAF, selection cleared', resets)
  await page.mouse.click(picked.x, picked.y)
  strictEqual(await page.evaluate(() => __stage7.getSelectedId()), picked.id)
  check('picking after repeated reset', picked.id)
  await page.locator('#pause').click()
  for (const speed of ['1', '2', '4']) {
    await page.locator('#sim-speed').selectOption(speed)
    const result = await measure(`200 units running ×${speed}, debug off`)

    ok(result.elapsedDelta > 0)
    strictEqual(result.pendingRAF, 2)
  }
  check('speed ×1/×2/×4 advances simulation with independent render RAF', true)
  await page.locator('#debug').check()
  await measure('200 units running ×4, debug on')
  await page.waitForFunction(() => __stage7.context.units.some(unit => unit.alive === false), null, { timeout: 30000 })
  check('combat updates positions/HP and reaches deaths', await state())
  await page.screenshot({ path: new URL('combat.png', artifactDirectory).pathname })
  const downloadPromise = page.waitForEvent('download')

  await page.locator('#export-log').click()
  const download = await downloadPromise

  ok(download.suggestedFilename().startsWith('shieldwall-diagnostics-'))
  check('diagnostics download', download.suggestedFilename())
  await page.waitForFunction(() => __stage7.context.finished, null, { timeout: 30000 })
  await page.locator('#pause').click()
  await waitFrames(25)
  check('death animations finish; combat completes', await state())
  const beforeSwitch = await page.evaluate(() => JSON.stringify(__stage7.context.units))

  await page.evaluate(() => __stage7.battleRenderer.setSimulationView({ units: [], battleGroups: [], unitById: new Map(), elapsed: 0, config: __stage7.context.config }))
  await waitFrames()
  strictEqual((await state()).units, 0)
  strictEqual(await page.evaluate(() => JSON.stringify(__stage7.context.units)), beforeSwitch)
  await page.evaluate(async () => {
    const { createSimulationRenderView } = await import('/src/integration/createSimulationRenderView.ts')

    __stage7.battleRenderer.setSimulationView(createSimulationRenderView(__stage7.context))
  })
  await waitFrames()
  strictEqual((await state()).units, 200)
  check('replace read-only view and restore without mutating simulation', true)
  await page.evaluate(() => { __stage7.battleRenderer.dispose(); __stage7.battleRenderer.dispose(); __stage7.battleRenderer.start(); __stage7.battleRenderer.reset() })
  const disposed = await state()

  strictEqual(disposed.running, false)
  strictEqual(disposed.geometries, 0)
  strictEqual(disposed.materials, 0)
  strictEqual(disposed.scopes, 0)
  strictEqual(disposed.units, 0)
  strictEqual(disposed.pendingRAF, 1)
  strictEqual(disposed.listeners, 0)
  strictEqual(await page.locator('canvas').count(), 0)
  check('dispose releases canvas/resources/listeners/render RAF; runner remains independent', disposed)
  await page.evaluate(() => { __stage7.dispose(); __stage7.dispose() })
  strictEqual((await state()).pendingRAF, 0)
  check('App dispose releases runner RAF', true)
  deepStrictEqual(errors, [])
  report.result = 'PASS'
  console.log(JSON.stringify({ result: report.result, checks: report.checks.length, measurements: report.measurements, errors }, null, 2))
} catch (error) {
  report.result = 'FAIL'
  report.failure = String(error.stack ?? error)
  report.failedState = await state().catch(() => null)
  await page.screenshot({ path: new URL('failure.png', artifactDirectory).pathname })
  throw error
} finally {
  await writeFile(new URL('browser-report.json', artifactDirectory), JSON.stringify(report, null, 2) + '\n')
  await browser.close()
}
