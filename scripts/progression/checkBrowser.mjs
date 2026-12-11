import { strictEqual, ok, deepStrictEqual } from 'node:assert'
import { mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createModuleLoader } from '../rendering/loadModule.mjs'
import { PerspectiveCamera, Vector3 } from 'three'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const baseURL = process.env.PROGRESSION_URL ?? 'http://127.0.0.1:4173'
const directory = new URL('../../diagnostics/progression/', import.meta.url)
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_EXECUTABLE, args: ['--use-angle=metal'] })
const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 })
const page = await context.newPage()
const errors = []
const report = { result: 'RUNNING', browser: browser.version(), checks: [], measurements: [], errors }
const key = 'shieldwall:player:corporations-v1'
const diskProfile = await mkdtemp(join(tmpdir(), 'shieldwall-progression-'))
let persistentContext
const checkpoint = target => target.evaluate(key => JSON.parse(localStorage.getItem(key)), key)
const measure = async (target, name) => {
  await target.evaluate(() => { __progressionQA.frames = [] })
  // Deliberate measurement interval, not synchronization.
  await target.waitForTimeout(3000)
  const result = await target.evaluate(() => {
    const { frames } = __progressionQA
    const intervals = frames.slice(1).map((time, i) => time - frames[i]).sort((a, b) => a - b)

    return { fps: (frames.length - 1) * 1000 / (frames.at(-1) - frames[0]), p95Ms: intervals[Math.floor(intervals.length * .95)], heapBytes: performance.memory?.usedJSHeapSize ?? null }
  })

  report.measurements.push({ name, ...result })
}

try {
  await mkdir(directory, { recursive: true })
  await context.route('**/favicon.ico', route => route.fulfill({ status: 204 }))
  page.on('pageerror', error => errors.push(String(error)))
  page.on('console', message => { if (message.type() === 'error') { errors.push(message.text()) } })
  await context.addInitScript(() => {
    const request = requestAnimationFrame.bind(window)
    const original = HTMLCanvasElement.prototype.getContext

    window.__progressionQA = { frames: [], contexts: [], firstContextAt: null, firstDrawAt: null }
    window.requestAnimationFrame = callback => request(time => {
      if (__progressionQA.frames.at(-1) !== time) { __progressionQA.frames.push(time) }
      callback(time)
    })
    HTMLCanvasElement.prototype.getContext = function(...args) {
      const gl = original.apply(this, args)

      if (gl && args[0] === 'webgl2' && __progressionQA.contexts.includes(gl) === false) {
        __progressionQA.contexts.push(gl)
        __progressionQA.firstContextAt ??= performance.now()
        for (const method of ['drawArrays', 'drawElements']) {
          const draw = gl[method].bind(gl)

          gl[method] = (...values) => { __progressionQA.firstDrawAt ??= performance.now(); return draw(...values) }
        }
      }
      return gl
    }
  })
  await page.goto(baseURL, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Русь Собственный состав и постоянный прогресс' }).click()
  await page.getByRole('heading', { name: 'Обоз' }).waitFor()
  strictEqual(await page.locator('.reward-card').count(), 3)
  strictEqual(await page.getByRole('button', { name: 'Выступить', exact: true }).isEnabled(), false)
  for (let chest = 0; chest < 3; chest++) {
    const preferred = page.locator('.reward-card').filter({ hasText: 'Лучник' })

    await (await preferred.count() > 0 ? preferred.first() : page.locator('.reward-card').first()).click()
  }
  strictEqual(await page.locator('.reward-card').count(), 0)
  report.checks.push('faction choice, no prebuilt army, three free chests / three cards / one choice, permanent recruits')
  await page.getByRole('button', { name: 'Армия', exact: true }).click()
  await page.getByRole('button', { name: 'Распределить пополнение' }).click()
  ok(await page.locator('.campaign-formation form').count() > 0)
  await page.locator('.campaign-unit summary').first().click()
  ok((await page.locator('.campaign-unit').first().innerText()).includes('Сила'))
  await page.getByRole('button', { name: 'Сундуки', exact: true }).click()
  await page.getByRole('button', { name: 'Выступить', exact: true }).click()
  await page.locator('canvas').waitFor()
  const gl = await page.locator('canvas').evaluate(canvas => {
    const gl = canvas.getContext('webgl2')
    const extension = gl.getExtension('WEBGL_debug_renderer_info')

    return { version: gl.getParameter(gl.VERSION), renderer: extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER), error: gl.getError() }
  })

  strictEqual(gl.error, 0)
  report.webgl = gl
  report.startup = await page.evaluate(() => ({ sceneToFirstDrawMs: __progressionQA.firstDrawAt - __progressionQA.firstContextAt, navigation: performance.getEntriesByType('navigation').map(({ domContentLoadedEventEnd, loadEventEnd }) => ({ domContentLoadedEventEnd, loadEventEnd })), scripts: performance.getEntriesByType('resource').filter(({ name }) => name.endsWith('.js')).map(({ name, encodedBodySize }) => ({ name, encodedBodySize })) }))
  await page.screenshot({ path: new URL('campaign-initial.png', directory).pathname })
  await page.getByRole('button', { name: 'Начать / продолжить' }).click()
  await page.waitForFunction(() => document.querySelector('#time')?.textContent !== '00:00')
  await page.getByRole('button', { name: 'Пауза', exact: true }).click()
  const pausedTime = await page.locator('#time').innerText()

  await page.waitForTimeout(400)
  strictEqual(await page.locator('#time').innerText(), pausedTime)
  await page.getByRole('button', { name: 'Начать / продолжить' }).click()
  await page.getByRole('button', { name: 'Следующее сражение' }).waitFor({ timeout: 90000 })
  await page.getByRole('button', { name: 'Герой', exact: false }).click()
  ok((await page.locator('.campaign-development').innerText()).includes('Очки талантов:'))
  report.checks.push('real WebGL2, start, pause/resume, first victory, live kill gold and experience / hero level')
  await page.getByRole('button', { name: 'Следующее сражение' }).click()
  await page.getByRole('button', { name: 'Начать / продолжить' }).click()
  await page.getByRole('button', { name: 'Сундуки', exact: true }).click()
  const runtimeBefore = await page.locator('#total-count').innerText()
  const timeBefore = await page.locator('#time').innerText()

  await page.locator('.reward-card').first().waitFor() // Gold thresholds grant offers automatically.
  strictEqual(await page.locator('.reward-card').count(), 3)
  await page.locator('.reward-card').first().click()
  strictEqual(await page.locator('#total-count').innerText(), runtimeBefore)
  await page.waitForFunction(time => document.querySelector('#time').textContent !== time, timeBefore)
  report.checks.push('automatically earned chest and choice during combat: time advances, existing runtime count unchanged')
  await page.getByRole('button', { name: 'Следующее сражение' }).waitFor({ timeout: 90000 })
  await page.getByRole('button', { name: 'Следующее сражение' }).click()
  await page.getByRole('button', { name: 'Начать / продолжить' }).click()
  await page.getByRole('button', { name: 'Следующее сражение' }).waitFor({ timeout: 90000 })
  await page.screenshot({ path: new URL('campaign-three-battles.png', directory).pathname })
  const saved = await checkpoint(page)

  strictEqual(saved.factions.nvidra.battles.length, 3)
  const ids = Object.keys(saved.profile.armies['player:nvidra'].units).sort()
  const purse = saved.factions.nvidra.wallet.gold

  report.campaign = { battles: saved.factions.nvidra.battles, units: ids.length, gold: purse, hero: saved.factions.nvidra.hero }
  report.resourceLifecycle = await page.evaluate(() => ({ contexts: __progressionQA.contexts.length, destroyedPreviousContexts: __progressionQA.contexts.filter(gl => gl.isContextLost()).length }))
  strictEqual(report.resourceLifecycle.contexts, 3)
  strictEqual(report.resourceLifecycle.destroyedPreviousContexts, 2)
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  strictEqual(await page.locator('canvas').count(), 0)
  strictEqual(await page.evaluate(() => __progressionQA.contexts.every(gl => gl.isContextLost())), true)
  report.checks.push('three renderer generations; previous WebGL contexts released; pagehide destroys active context and canvas')
  await page.close()
  const reopened = await context.newPage()

  await reopened.goto(baseURL, { waitUntil: 'networkidle' })
  await reopened.getByRole('heading', { name: 'Обоз' }).waitFor()
  const reloaded = await checkpoint(reopened)

  strictEqual(reloaded.factions.nvidra.wallet.gold, purse)
  deepStrictEqual(Object.keys(reloaded.profile.armies['player:nvidra'].units).sort(), ids)
  deepStrictEqual(reloaded.factions.nvidra.hero, saved.factions.nvidra.hero)
  report.checks.push('three sequential actual battles, persistence, tab close/reopen restores gold, Hero, roster IDs, chests, progress')
  await reopened.getByRole('button', { name: 'Выступить', exact: true }).click()
  await reopened.getByRole('button', { name: 'Начать / продолжить' }).click()
  await reopened.reload({ waitUntil: 'networkidle' })
  await reopened.getByRole('heading', { name: 'Обоз' }).waitFor()
  const interrupted = await checkpoint(reopened)

  strictEqual(interrupted.activeAttempt, null)
  strictEqual(interrupted.factions.nvidra.battles.at(-1).winner, 'red')
  ok(Object.values(interrupted.profile.armies['player:nvidra'].units).every(({ life }) => life === 'alive'))
  report.checks.push('reload during combat records defeat and restores all purchased warriors')
  await reopened.close()

  // A separate real browser process uses a temporary on-disk Chrome profile.
  // Copy only this game's already verified local save, never cookies or user credentials.
  persistentContext = await chromium.launchPersistentContext(diskProfile, { headless: true, executablePath: process.env.CHROME_EXECUTABLE, args: ['--use-angle=metal'] })
  const diskPage = await persistentContext.newPage()

  await diskPage.goto(baseURL, { waitUntil: 'networkidle' })
  await diskPage.evaluate(({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)), { key, saved })
  await diskPage.reload({ waitUntil: 'networkidle' })
  await diskPage.getByRole('heading', { name: 'Обоз' }).waitFor()
  await persistentContext.close()
  persistentContext = await chromium.launchPersistentContext(diskProfile, { headless: true, executablePath: process.env.CHROME_EXECUTABLE, args: ['--use-angle=metal'] })
  const diskRestored = await persistentContext.newPage()

  await diskRestored.goto(baseURL, { waitUntil: 'networkidle' })
  await diskRestored.getByRole('heading', { name: 'Обоз' }).waitFor()
  const processRestored = await checkpoint(diskRestored)

  strictEqual(processRestored.factions.nvidra.wallet.gold, purse)
  deepStrictEqual(processRestored.factions.nvidra.hero, saved.factions.nvidra.hero)
  deepStrictEqual(Object.keys(processRestored.profile.armies['player:nvidra'].units).sort(), ids)
  await persistentContext.close()
  persistentContext = undefined
  report.checks.push('real Chrome process close/relaunch with the same on-disk temporary profile restores the verified game save')

  const load = createModuleLoader({ structuredClone })
  const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
  const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
  const { createArmyCommander } = load('src/game/army/createArmyCommander.ts')
  const { serializePlayerSave } = load('src/game/progression/serializePlayerSave.ts')

  for (const count of [100, 200]) {
    const fixture = createProgressionGame({ save: createPlayerSave() })

    fixture.selectFaction('nvidra')
    fixture.progress().campaign = count - 2
    createArmyCommander({ roster: fixture.roster(), createId: () => `persistent:${fixture.save.nextId++}` }).recruit('spearman', count, 'performance-fixture')
    fixture.organize()
    const perfContext = await browser.newContext({ viewport: { width: 1440, height: 1100 } })

    await perfContext.route('**/favicon.ico', route => route.fulfill({ status: 204 }))
    await perfContext.addInitScript(({ key, json }) => { localStorage.setItem(key, json) }, { key, json: serializePlayerSave(fixture.save) })
    const perf = await perfContext.newPage()

    perf.on('pageerror', error => errors.push(String(error)))
    await perf.addInitScript(() => {
      const request = requestAnimationFrame.bind(window)

      window.__progressionQA = { frames: [] }
      window.requestAnimationFrame = callback => request(time => {
        if (__progressionQA.frames.at(-1) !== time) { __progressionQA.frames.push(time) }
        callback(time)
      })
    })
    await perf.goto(baseURL, { waitUntil: 'networkidle' })
    await perf.getByRole('button', { name: 'Выступить', exact: true }).click()
    await perf.locator('canvas').waitFor()
    strictEqual(await perf.locator('#total-count').innerText(), `${count * 2} / ${count * 2}`)
    if (count === 100) {
      const box = await perf.locator('canvas').boundingBox()
      const camera = new PerspectiveCamera(43, box.width / box.height, .1, 180)
      const point = new Vector3(-17, .6, -14 - 4.5 * 1.14)

      camera.position.set(0, 39, 37); camera.lookAt(0, 0, 0); camera.zoom = Math.min(1, camera.aspect / 1.5); camera.updateProjectionMatrix(); camera.updateMatrixWorld()
      point.project(camera)
      await perf.mouse.click(box.x + (point.x + 1) / 2 * box.width, box.y + (1 - point.y) / 2 * box.height)
      await perf.waitForFunction(() => document.querySelector('#inspect').textContent.includes('persistent:'))
      const before = await perf.screenshot()

      await perf.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await perf.mouse.down(); await perf.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 30, { steps: 8 }); await perf.mouse.up(); await perf.mouse.wheel(0, 200)
      await perf.waitForTimeout(200)
      ok(Buffer.compare(before, await perf.screenshot()) !== 0)
      report.checks.push('main progression scenario real picking / persistent stats and camera drag / wheel')
    }
    await perf.getByRole('button', { name: 'Начать / продолжить' }).click()
    await measure(perf, `${count} per side, main campaign UI + persistence, real roster performance fixture`)
    await perf.screenshot({ path: new URL(`performance-${count * 2}.png`, directory).pathname })
    await perfContext.close()
  }
  deepStrictEqual(errors, [])
  report.result = 'PASS'
} catch (error) {
  report.result = 'FAIL'
  report.failure = String(error.stack ?? error)
  if (page.isClosed() === false) { await page.screenshot({ path: new URL('failure.png', directory).pathname }) }
  throw error
} finally {
  await writeFile(new URL('browser-report.json', directory), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report, null, 2))
  await persistentContext?.close()
  await browser.close()
  await rm(diskProfile, { recursive: true, force: true })
}
