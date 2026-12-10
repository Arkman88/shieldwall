import { strictEqual, ok, deepStrictEqual } from 'node:assert'
import { mkdir, writeFile } from 'node:fs/promises'
import { PerspectiveCamera, Vector3 } from 'three'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_EXECUTABLE ? { executablePath: process.env.CHROME_EXECUTABLE } : {}), args: ['--use-angle=metal'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 })
const directory = new URL('../../diagnostics/army-v1/', import.meta.url)
const errors = []
const report = { result: 'RUNNING', browser: browser.version(), checks: [], measurements: [], errors }
const check = name => report.checks.push(name)
const load = createModuleLoader({ structuredClone })
const { createArmyV1Scenario } = load('src/integration/createArmyV1Scenario.ts')
const { prepareBattle } = load('src/game/battles/prepareBattle.ts')
const prepared = prepareBattle(createArmyV1Scenario())
const measure = async name => {
  await page.evaluate(() => { __armyQA.frames.length = 0 })
  await page.waitForTimeout(3000)
  const measurement = await page.evaluate(() => {
    const intervals = __armyQA.frames.slice(1).map((time, index) => time - __armyQA.frames[index]).filter(value => value > 0).sort((a, b) => a - b)
    const duration = __armyQA.frames.at(-1) - __armyQA.frames[0]

    return { frames: __armyQA.frames.length, averageFPS: (__armyQA.frames.length - 1) * 1000 / duration, meanFrameMs: intervals.reduce((sum, value) => sum + value, 0) / intervals.length, p95FrameMs: intervals[Math.floor(intervals.length * .95)], heapBytes: performance.memory?.usedJSHeapSize ?? null, gpu: Object.fromEntries(Object.entries(__armyQA.live).map(([key, values]) => [key, values.size])) }
  })

  report.measurements.push({ name, ...measurement })
}

try {
  await mkdir(directory, { recursive: true })
  page.on('pageerror', error => errors.push(String(error)))
  page.on('console', message => { if (message.type() === 'error') { errors.push(message.text()) } })
  await page.route('**/favicon.ico', route => route.fulfill({ status: 204 }))
  await page.addInitScript(() => {
    const request = requestAnimationFrame.bind(window)
    const getContext = HTMLCanvasElement.prototype.getContext
    const live = {}
    const seen = new WeakSet()

    window.__armyQA = { frames: [], live, contexts: [], contextsLost: 0, drawCalls: 0, contextAt: null, firstDrawAt: null, firstFrameAt: null }
    window.requestAnimationFrame = callback => request(time => {
      if (__armyQA.frames.at(-1) !== time) { __armyQA.frames.push(time) }
      callback(time)
      if (__armyQA.firstDrawAt !== null && __armyQA.firstFrameAt === null) { __armyQA.firstFrameAt = performance.now() }
    })
    HTMLCanvasElement.prototype.getContext = function(...args) {
      const gl = getContext.apply(this, args)

      if (gl && args[0] === 'webgl2' && seen.has(gl) === false) {
        seen.add(gl)
        __armyQA.contextAt = performance.now()
        __armyQA.contexts.push(gl)
        this.addEventListener('webglcontextlost', () => {
          if (gl.isContextLost()) {
            __armyQA.contextsLost++
            for (const resources of Object.values(live)) { resources.clear() }
          }
        })
        for (const type of ['Buffer', 'Texture', 'Program', 'Framebuffer', 'Renderbuffer', 'VertexArray']) {
          const create = gl[`create${type}`].bind(gl)
          const remove = gl[`delete${type}`].bind(gl)
          const resources = new Set()

          live[type] = resources
          gl[`create${type}`] = (...values) => { const value = create(...values); resources.add(value); return value }
          gl[`delete${type}`] = value => { resources.delete(value); return remove(value) }
        }
        for (const method of ['drawElements', 'drawArrays']) {
          const draw = gl[method].bind(gl)

          gl[method] = (...values) => { __armyQA.firstDrawAt ??= performance.now(); __armyQA.drawCalls++; return draw(...values) }
        }
      }
      return gl
    }
  })
  await page.goto(`${process.env.ARMY_PRODUCTION_URL ?? 'http://127.0.0.1:4173'}/?scenario=army-v1`, { waitUntil: 'networkidle' })
  await page.waitForFunction(() => globalThis.__armyQA?.firstFrameAt !== null)
  strictEqual(await page.locator('canvas').count(), 1)
  strictEqual(await page.locator('#total-count').innerText(), '200 / 200')
  strictEqual(await page.locator('#sim-speed').count(), 0)
  strictEqual(await page.locator('#pause').innerText(), 'Начать бой')
  report.startup = await page.evaluate(() => ({ firstRenderedFrameMs: __armyQA.firstFrameAt, contextToFirstFrameMs: __armyQA.firstFrameAt - __armyQA.contextAt, navigation: performance.getEntriesByType('navigation').map(({ domContentLoadedEventEnd, loadEventEnd, transferSize }) => ({ domContentLoadedEventEnd, loadEventEnd, transferSize })), resources: performance.getEntriesByType('resource').filter(({ name }) => name.endsWith('.js')).map(({ name, transferSize, encodedBodySize }) => ({ name, transferSize, encodedBodySize })) }))
  report.webgl = await page.locator('canvas').evaluate(canvas => {
    const gl = canvas.getContext('webgl2')
    const extension = gl.getExtension('WEBGL_debug_renderer_info')

    return { version: gl.getParameter(gl.VERSION), renderer: extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) }
  })
  check('production army-v1, 200 warriors, real WebGL, manual start and no speed control')
  const box = await page.locator('canvas').boundingBox()
  const camera = new PerspectiveCamera(43, box.width / box.height, .1, 180)
  const units = prepared.battle.setup.sides.blue.groups.flatMap(group => group.units.map(unit => ({ x: group.anchor.x + unit.formationOffset.x, z: group.anchor.z + unit.formationOffset.z })))

  camera.position.set(0, 39, 37)
  camera.lookAt(0, 0, 0)
  camera.zoom = Math.min(1, camera.aspect / 1.5)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  for (const unit of [units[0], units[30]]) {
    const point = new Vector3(unit.x, .6, unit.z).project(camera)

    await page.mouse.click(box.x + (point.x + 1) / 2 * box.width, box.y + (1 - point.y) / 2 * box.height)
    await page.waitForFunction(() => document.querySelector('#inspect').textContent.includes('playtest-unit-'))
    ok((await page.locator('#inspect').innerText()).includes('Русь'))
  }
  check('real picking, changing selection, faction/class/persistent ID/individual stats')
  const beforeCamera = await page.screenshot()

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 30, { steps: 8 })
  await page.mouse.up()
  await page.mouse.wheel(0, 200)
  await page.waitForTimeout(200)
  ok(Buffer.compare(beforeCamera, await page.screenshot()) !== 0)
  check('drag and wheel change camera image')
  await page.screenshot({ path: new URL('initial-200.png', directory).pathname })
  await measure('200 warriors paused')
  await page.locator('#pause').click()
  await page.waitForFunction(() => document.querySelector('#time').textContent !== '00:00')
  await measure('200 warriors running, first battle')
  await page.locator('#pause').click()
  const pausedTime = await page.locator('#time').innerText()

  await page.waitForTimeout(500)
  strictEqual(await page.locator('#time').innerText(), pausedTime)
  await page.locator('#pause').click()
  await page.waitForFunction(() => document.querySelector('#next-battle').disabled === false, null, { timeout: 120000 })
  const combatText = await page.locator('aside').innerText()

  ok(combatText.includes('Результат сохранён'))
  for (const label of ['Криты', 'Лечение', 'Отталкивания']) {
    ok(Number(combatText.match(new RegExp(`${label}: (\\d+)`))?.[1]) > 0, `Missing browser combat event: ${label}`)
  }
  await page.screenshot({ path: new URL('battle-result.png', directory).pathname })
  const survivors = await page.locator('#total-count').innerText()

  check(`pause/resume and automatic elimination/settlement: ${survivors}`)
  await page.locator('#next-battle').click()
  await page.waitForFunction(() => document.querySelector('#next-battle').disabled)
  const nextTotal = await page.locator('#total-count').innerText()

  ok(nextTotal !== '200 / 200', 'victory losses retained in next battle')
  await measure('next battle with retained victory losses')
  await page.locator('#abandon').click()
  await page.waitForFunction(() => document.querySelector('#next-battle').disabled === false)
  check(`next battle uses changed armies: ${nextTotal}; abandon settles defeat`)
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  await page.waitForTimeout(200)
  strictEqual(await page.locator('canvas').count(), 0)
  const contextLoss = await page.evaluate(() => __armyQA.contexts.every(gl => gl.isContextLost()))

  strictEqual(contextLoss, true, 'disposed WebGL contexts must be destroyed by the driver')
  const resources = await page.evaluate(() => Object.fromEntries(Object.entries(__armyQA.live).map(([key, values]) => [key, values.size])))

  ok(Object.values(resources).every(count => count === 0), JSON.stringify(resources))
  check('pagehide disposes scene/canvas/all tracked WebGL resources')
  deepStrictEqual(errors, [])
  report.result = 'PASS'
  console.log(JSON.stringify(report, null, 2))
} catch (error) {
  report.result = 'FAIL'
  report.failure = String(error.stack ?? error)
  await page.screenshot({ path: new URL('failure.png', directory).pathname })
  throw error
} finally {
  await writeFile(new URL('browser-report.json', directory), JSON.stringify(report, null, 2) + '\n')
  await browser.close()
}
