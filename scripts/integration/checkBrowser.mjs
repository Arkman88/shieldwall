import { strictEqual, ok, deepStrictEqual } from 'node:assert'
import { mkdir, writeFile, readFile, rm } from 'node:fs/promises'

// Use an installed Playwright without adding a game runtime dependency.
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const baseURL = process.env.RENDERER_BASE_URL ?? 'http://127.0.0.1:5173'
const artifactDirectory = new URL('../../docs/architecture/stage8/', import.meta.url)
const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_EXECUTABLE ? { executablePath: process.env.CHROME_EXECUTABLE } : {}), args: ['--use-angle=metal'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 })
const errors = []
const report = { date: '2026-12-10', viewport: '1440x1000 DPR 1', browser: browser.version(), checks: [], measurements: [], errors }
const check = (name, actual) => { report.checks.push({ name, result: 'PASS', actual }) }
const state = () => page.evaluate(() => ({ ...__stage8.battleRenderer.getMetrics(), elapsed: __stage8.context.elapsed, alive: __stage8.context.units.filter(unit => unit.alive).length, paused: __stage8.runner.clock.paused, speed: __stage8.runner.clock.simulationSpeed, pendingRAF: __rafState.pending.size, listeners: __rafState.listeners.size, publications: __react.publications, screenRenders: __react.screenRenders, controlsRenders: __react.controlsRenders, commits: __react.commits, reactMs: __react.reactMs, selectedUnit: __stage8.session.getSnapshot().selectedUnit?.id ?? null, selectedGroup: __stage8.session.getSnapshot().selectedGroup?.id ?? null }))
const waitFrames = async (count = 5) => {
  const before = await state()

  await page.waitForFunction(frames => __stage8.battleRenderer.getMetrics().frames >= frames, before.frames + count)
}
const measure = async name => {
  const before = await state()

  // A measurement window, not a synchronization substitute.
  await page.waitForTimeout(2000)
  const after = await state()
  const measured = { name, frames: after.frames - before.frames, fps: after.fps, drawCalls: after.drawCalls, triangles: after.triangles, geometries: after.geometries, materials: after.materials, gpuGeometries: after.gpuGeometries, gpuTextures: after.gpuTextures, unitUpdateMs: after.unitUpdateMs, debugUpdateMs: after.debugUpdateMs, hpBarUpdates: after.hpBarUpdates - before.hpBarUpdates, elapsedDelta: after.elapsed - before.elapsed, pendingRAF: after.pendingRAF, publications: after.publications - before.publications, screenRenders: after.screenRenders - before.screenRenders, controlsRenders: after.controlsRenders - before.controlsRenders, commits: after.commits - before.commits, reactMs: after.reactMs - before.reactMs }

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
    window.__react = { publications: 0, screenRenders: 0, controlsRenders: 0, commits: 0, reactMs: 0 }
    window.__sessions = []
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
  // Test-only lexical instrumentation. None of these globals ship in the product.
  await page.route('**/src/integration/createBattleSession.ts*', async route => {
    const response = await route.fetch()
    const source = (await response.text()).split('//# sourceMappingURL=')[0]
    const body = source.replace('return {\n    subscribe: store.subscribe', 'const session = {\n    subscribe: store.subscribe')
      .replace(/\n};\s*$/, `
        globalThis.__stage8 = { context, runner, battleRenderer, session, reset: count => reset({ armySize: count }), dispose: session.dispose, getSelectedId: () => selectedId };
        globalThis.__sessions.push(globalThis.__stage8);
        return session;
      };`)

    ok(body.includes('const session = {'), 'session instrumentation applied')
    await route.fulfill({ response, body })
  })
  await page.route('**/src/rendering/core/createBattleRenderer.ts*', async route => {
    const response = await route.fetch()
    const body = (await response.text()).replace('const { scene, camera, renderer } = sceneOwner;', 'const { scene, camera, renderer } = sceneOwner; globalThis.__camera = camera; globalThis.__scene = scene;')

    await route.fulfill({ response, body })
  })
  await page.route('**/src/integration/createBattleStore.ts*', async route => {
    const response = await route.fetch()
    const body = (await response.text()).replace('snapshot = next;', 'snapshot = next; globalThis.__react.publications++;')

    await route.fulfill({ response, body })
  })
  for (const component of ['BattleScreen', 'BattleControls']) {
    await page.route(`**/src/ui/components/${component}.tsx*`, async route => {
      const response = await route.fetch()
      const body = await response.text()
      // Both components have an arrow body; wrap only the function invocation for memo controls.
      const instrumented = component === 'BattleScreen'
        ? body.replace('const BattleScreen = ({ session }) => {', 'const BattleScreen = ({ session }) => { globalThis.__react.screenRenders++;')
        : body.replace('=> /* @__PURE__ */ jsxDEV(', '=> (globalThis.__react.controlsRenders++, /* @__PURE__ */ jsxDEV(').replace(/\)\);\n/, ')));\n')

      await route.fulfill({ response, body: instrumented })
    })
  }
  await page.route('**/src/app/main.tsx*', async route => {
    const response = await route.fetch()
    const source = (await response.text()).split('//# sourceMappingURL=')[0]
    const hook = `const profile = (...args) => { globalThis.__react.commits++; globalThis.__react.reactMs += args[2]; };
      globalThis.__root = root;
      globalThis.__mount = () => { const next = createRoot(container); next.render(__vite__cjsImport1_react.createElement(StrictMode, null, __vite__cjsImport1_react.createElement(__vite__cjsImport1_react.Profiler, {id:'battle', onRender:profile}, __vite__cjsImport1_react.createElement(App)))); globalThis.__root = next; };
    `
    const body = source.replace(/  root.render\([\s\S]*?\n  if \(import.meta.hot\)/, hook + `root.render(__vite__cjsImport1_react.createElement(StrictMode, null, __vite__cjsImport1_react.createElement(__vite__cjsImport1_react.Profiler, {id:'battle',onRender:profile}, __vite__cjsImport1_react.createElement(App))));\n  if (import.meta.hot)`)


    await route.fulfill({ response, body })
  })
  await page.goto(baseURL)
  await page.waitForFunction(() => globalThis.__stage8?.battleRenderer.getMetrics().frames > 3)
  strictEqual(await page.locator('canvas').count(), 1)
  strictEqual(await page.evaluate(() => __sessions.length), 2)
  strictEqual(await page.evaluate(() => __sessions[0].battleRenderer.getMetrics().disposed), true)
  strictEqual((await state()).pendingRAF, 2)
  check('StrictMode setup-cleanup-setup: first session disposed; one canvas and two independent RAF', await state())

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
  strictEqual(await page.evaluate(() => __stage8.session.getSnapshot() === __stage8.session.getSnapshot()), true)
  const pausedMeasure = await measure('React while paused')

  strictEqual(pausedMeasure.publications, 0)
  strictEqual(pausedMeasure.screenRenders, 0)
  strictEqual(pausedMeasure.commits, 0)

  await page.screenshot({ path: new URL('200-units.png', artifactDirectory).pathname })
  await measure('200 units paused, debug off')
  const initialPaused = await state()

  await page.evaluate(() => { __stage8.battleRenderer.start(); __stage8.battleRenderer.start() })
  await waitFrames()
  strictEqual((await state()).pendingRAF, 2)
  strictEqual((await state()).elapsed, initialPaused.elapsed)
  check('pause keeps renderer active; repeated start has one render RAF', await state())
  await page.evaluate(() => __stage8.battleRenderer.stop())
  const stopped = await state()

  await page.waitForTimeout(150)
  strictEqual((await state()).frames, stopped.frames)
  strictEqual((await state()).pendingRAF, 1)
  await page.evaluate(() => { __stage8.battleRenderer.start(); __stage8.battleRenderer.start() })
  await waitFrames()
  strictEqual((await state()).pendingRAF, 2)
  check('stop/start independent of runner', await state())

  // Project a known unit with the original camera specification, then use real pointer input.
  const picked = await page.evaluate(async () => {
    const { Vector3 } = await import('/node_modules/three/build/three.module.js')
    const canvas = document.querySelector('canvas')
    const bounds = canvas.getBoundingClientRect()
    const camera = __camera
    const unit = __stage8.context.units[10]
    const point = new Vector3(unit.x, .8, unit.z)

    camera.updateMatrixWorld()
    point.project(camera)
    return { id: unit.id, x: bounds.left + (point.x + 1) * bounds.width / 2, y: bounds.top + (1 - point.y) * bounds.height / 2 }
  })

  await page.mouse.click(picked.x, picked.y)
  strictEqual(await page.evaluate(() => __stage8.getSelectedId()), picked.id)
  strictEqual(await page.evaluate(id => __scene.children.some(object => object.visible && object.userData.selectedUnitId === id), picked.id), true)
  check('picking returns unit ID through callback and highlights unit without debug', picked.id)
  ok((await page.locator('#inspect').innerText()).includes(`#${picked.id}`))
  ok((await page.locator('#group-inspect').innerText()).includes('Участники:'))
  const groupId = await page.locator('#group-select option').nth(2).getAttribute('value')

  await page.locator('#group-select').selectOption(groupId)
  strictEqual((await state()).selectedGroup, Number(groupId))
  strictEqual((await state()).selectedUnit, null)
  ok((await page.locator('#group-inspect').innerText()).includes(`#${groupId}`))
  await page.locator('#group-inspect button:enabled').first().click()
  ok((await state()).selectedUnit !== null)
  check('React Unit/Group inspectors and member selection round trip', true)

  await page.locator('#debug').check()
  await waitFrames(20)
  await measure('200 units paused, selected unit, debug on')
  await page.screenshot({ path: new URL('200-units-debug.png', artifactDirectory).pathname })
  await page.locator('#debug').uncheck()
  await waitFrames()
  const bounds = await page.locator('canvas').boundingBox()

  await page.mouse.click(bounds.x + bounds.width * .5, bounds.y + 70)
  strictEqual(await page.evaluate(() => __stage8.getSelectedId()), null)
  strictEqual(await page.evaluate(() => __scene.children.some(object => object.visible && object.userData.selectedUnitId != null)), false)
  check('empty click cancels selection and hides marker', true)
  const beforeCamera = await page.screenshot()

  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
  await page.mouse.down()
  await page.mouse.move(bounds.x + bounds.width / 2 + 70, bounds.y + bounds.height / 2 + 35, { steps: 8 })
  await page.mouse.up()
  await page.mouse.wheel(0, 260)
  await waitFrames()
  ok(Buffer.compare(beforeCamera, await page.screenshot()) !== 0)
  strictEqual(await page.evaluate(() => __stage8.getSelectedId()), null)
  await page.evaluate(() => __stage8.battleRenderer.setCameraMode('overview'))
  await waitFrames()
  check('camera drag + zoom + overview; drag does not select', true)
  await page.setViewportSize({ width: 1200, height: 800 })
  await waitFrames()
  const resized = await page.locator('canvas').evaluate(canvas => ({ width: canvas.width, height: canvas.height, cssWidth: canvas.clientWidth, cssHeight: canvas.clientHeight }))

  strictEqual(resized.width, resized.cssWidth)
  strictEqual(resized.height, resized.cssHeight)
  check('resize updates canvas to container', resized)
  await page.evaluate(() => { __camera.position.set(0, 39, 37); __camera.lookAt(0, 0, 0) })
  for (const viewport of [{width: 390, height: 844}, {width: 900, height: 800}]) {
    await page.setViewportSize(viewport)
    await waitFrames()
    const layout = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth, canvas: document.querySelector('canvas').getBoundingClientRect().toJSON() }))

    ok(layout.scrollWidth <= layout.width)
    ok(layout.canvas.height >= 350)
    const visible = await page.evaluate(async () => {
      const { Vector3 } = await import('/node_modules/three/build/three.module.js')
      const point = new Vector3()
      let clipped = 0

      __camera.updateMatrixWorld()
      for (const unit of __stage8.context.units) {
        point.set(unit.x, .8, unit.z).project(__camera)
        if (Math.abs(point.x) > .98 || Math.abs(point.y) > .98) { clipped++ }
      }
      return clipped
    })

    strictEqual(visible, 0, 'responsive camera must keep all 200 unit centers in view')
    await page.screenshot({ path: new URL(`viewport-${viewport.width}.png`, artifactDirectory).pathname, fullPage: true })
    check(`responsive layout ${viewport.width}`, layout)
  }
  await page.setViewportSize({ width: 1440, height: 1000 })
  await waitFrames()
  await page.reload()
  await page.waitForFunction(() => globalThis.__stage8?.battleRenderer.getMetrics().frames > 3)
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
    strictEqual(await page.evaluate(() => __stage8.getSelectedId()), null)
    strictEqual((await state()).selectedUnit, null)
    strictEqual((await state()).selectedGroup, null)
    strictEqual(await page.locator('#inspect').innerText(), 'Выбери бойца на поле')
    resets.push({ gpuGeometries: current.gpuGeometries, materials: current.materials, gpuTextures: current.gpuTextures })
  }
  check('10 real resets: stable GPU counts/listeners/RAF, selection cleared', resets)
  await page.mouse.click(picked.x, picked.y)
  strictEqual(await page.evaluate(() => __stage8.getSelectedId()), picked.id)
  check('picking after repeated reset', picked.id)
  await page.locator('#pause').click()
  for (const speed of ['1', '2', '4']) {
    await page.locator('#sim-speed').selectOption(speed)
    const result = await measure(`200 units running ×${speed}, debug off`)

    ok(result.elapsedDelta > 0)
    ok(result.publications >= 7 && result.publications <= 12, `HUD publication rate: ${result.publications}`)
    strictEqual(result.controlsRenders, 0)
    ok(result.commits <= 12, `React commit rate: ${result.commits}`)
    strictEqual(result.pendingRAF, 2)
  }
  check('speed ×1/×2/×4 advances simulation with independent render RAF', true)
  await page.locator('#debug').check()
  await measure('200 units running ×4, debug on')
  await page.waitForFunction(() => __stage8.context.units.some(unit => unit.alive === false), null, { timeout: 30000 })
  check('combat updates positions/HP and reaches deaths', await state())
  await page.screenshot({ path: new URL('combat.png', artifactDirectory).pathname })
  const downloadPromise = page.waitForEvent('download')

  await page.locator('#export-log').click()
  const download = await downloadPromise

  ok(download.suggestedFilename().startsWith('shieldwall-diagnostics-'))
  const exported = JSON.parse(await readFile(await download.path(), 'utf8'))

  strictEqual(exported.version, '0.6.0')
  strictEqual(exported.finalState.units.length, 200)
  strictEqual(exported.simulation.speedAtExport, 4)
  ok(exported.samples.length > 0)
  check('diagnostics download and real JSON 0.6.0 contents', { filename: download.suggestedFilename(), samples: exported.samples.length })
  await page.waitForFunction(() => __stage8.context.finished, null, { timeout: 30000 })
  await page.locator('#pause').click()
  await waitFrames(25)
  check('death animations finish; combat completes', await state())
  ok((await page.locator('#status').innerText()).includes('ПОБЕДА'))
  ok((await page.locator('#log').innerText()).includes('Победа'))
  ok(await page.locator('#log p').count() <= 16)
  check('winner/status and bounded battle log', true)

  const beforeSwitch = await page.evaluate(() => JSON.stringify(__stage8.context.units))

  await page.evaluate(() => __stage8.battleRenderer.setSimulationView({ units: [], battleGroups: [], unitById: new Map(), elapsed: 0, config: __stage8.context.config }))
  await waitFrames()
  strictEqual((await state()).units, 0)
  strictEqual(await page.evaluate(() => JSON.stringify(__stage8.context.units)), beforeSwitch)
  await page.evaluate(async () => {
    const { createSimulationRenderView } = await import('/src/integration/createSimulationRenderView.ts')

    __stage8.battleRenderer.setSimulationView(createSimulationRenderView(__stage8.context))
  })
  await waitFrames()
  strictEqual((await state()).units, 200)
  check('replace read-only view and restore without mutating simulation', true)
  await page.evaluate(() => { __stage8.battleRenderer.dispose(); __stage8.battleRenderer.dispose(); __stage8.battleRenderer.start(); __stage8.battleRenderer.reset() })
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
  await page.evaluate(() => { __stage8.dispose(); __stage8.dispose() })
  strictEqual((await state()).pendingRAF, 0)
  check('App dispose releases runner RAF', true)
  const frozen = await page.evaluate(() => __stage8.session.getSnapshot())

  await page.evaluate(() => { __stage8.session.reset(); __stage8.session.resume(); __stage8.session.start(); __stage8.session.setSpeed(4) })
  deepStrictEqual(await page.evaluate(() => __stage8.session.getSnapshot()), frozen)
  await page.evaluate(() => __root.unmount())
  strictEqual(await page.locator('canvas').count(), 0)
  strictEqual((await state()).pendingRAF, 0)
  await page.evaluate(() => __mount())
  await page.waitForFunction(() => __stage8.battleRenderer.getMetrics().frames > 3)
  strictEqual(await page.locator('canvas').count(), 1)
  strictEqual((await state()).pendingRAF, 2)
  strictEqual((await state()).alive, 40)
  check('React root unmount/remount recreates independent clean StrictMode session', await state())
  await page.evaluate(() => __root.unmount())
  strictEqual((await state()).pendingRAF, 0)
  strictEqual((await state()).listeners, 0)
  strictEqual((await state()).gpuGeometries, 0)
  strictEqual((await state()).gpuTextures, 0)
  check('final React unmount releases all owned/GPU resources and RAF/listeners', await state())

  deepStrictEqual(errors, [])
  await rm(new URL('failure.png', artifactDirectory), { force: true })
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
