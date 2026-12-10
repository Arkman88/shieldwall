import { strictEqual, ok } from 'node:assert'
import { mkdir } from 'node:fs/promises'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const load = createModuleLoader({ structuredClone })
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { settleReward } = load('src/game/progression/settleReward.ts')
const { serializePlayerSave } = load('src/game/progression/serializePlayerSave.ts')
const game = createProgressionGame({ save: createPlayerSave() })
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_EXECUTABLE })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const errors = []
const key = 'shieldwall:player:army-progression-v1'

game.selectFaction('rus')
settleReward({ progress: game.progress(), transaction: { id: 'qa-talent-xp', gold: 100, xp: 1000, reason: 'QA' } })
page.on('pageerror', error => errors.push(String(error)))
try {
  await page.addInitScript(({ key, json }) => {
    if (localStorage.getItem(key) === null) {
      localStorage.setItem(key, json)
    }
  }, { key, json: serializePlayerSave(game.save) })
  await page.goto(process.env.TALENTS_URL ?? 'http://127.0.0.1:5189/')
  await page.getByRole('button', { name: /^Герой ·/ }).click()
  strictEqual(await page.locator('.talent-screen svg g[role="button"]').count(), 141)
  await page.locator('.talent-screen svg').getByRole('button', { name: 'Ратная сила', exact: true }).click()
  await page.getByRole('button', { name: 'Изучить', exact: true }).click()
  await page.locator('.talent-screen aside').getByText('Изучен', { exact: false }).waitFor()
  await page.reload()
  await page.getByRole('button', { name: /^Герой ·/ }).click()
  await page.locator('.talent-screen svg').getByRole('button', { name: 'Ратная сила', exact: true }).click()
  await page.locator('.talent-screen aside').getByText('Изучен', { exact: false }).waitFor()
  const before = await page.locator('.talent-screen svg > g').getAttribute('transform')
  await page.locator('.talent-screen svg').hover()
  await page.mouse.wheel(0, -400)
  await page.waitForTimeout(100)
  const zoomed = await page.locator('.talent-screen svg > g').getAttribute('transform')

  ok(before !== zoomed)
  const bounds = await page.locator('.talent-screen svg').boundingBox()

  await page.mouse.move(bounds.x + 20, bounds.y + 20)
  await page.mouse.down()
  await page.mouse.move(bounds.x + 100, bounds.y + 60)
  await page.mouse.up()
  ok(await page.locator('.talent-screen svg > g').getAttribute('transform') !== zoomed)
  await page.getByRole('button', { name: 'Сбросить таланты', exact: true }).click()
  await page.getByRole('button', { name: 'Отмена', exact: true }).click()
  await page.getByRole('button', { name: 'Сбросить таланты', exact: true }).click()
  await page.getByRole('button', { name: 'Вернуть очки', exact: true }).click()
  await page.locator('.talent-screen aside').getByText('Доступен', { exact: false }).waitFor()
  await mkdir('diagnostics/talents', { recursive: true })
  await page.screenshot({ path: 'diagnostics/talents/tree.png' })
  strictEqual(errors.length, 0, errors.join('\n'))
  console.log('PASS UI: 141 nodes, selection, purchase, F5 restore, zoom, pan, reset confirmation/cancel/refund; no page errors')
} finally {
  await browser.close()
}
