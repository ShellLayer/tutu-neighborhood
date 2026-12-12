import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'
import { preview } from 'vite'

const hostRoot = 'https://shelllayer.github.io/tutu-neighborhood/'
const poemRoot = 'https://shelllayer.github.io/gushi-toybox/'
const host = process.env.GAME_TEST_URL
const poems = process.env.POETRY_TEST_URL || (host && new URL(host).origin === new URL(hostRoot).origin ? poemRoot : undefined)
const tap = (scope, name) => scope.getByRole('button', { name, exact: true }).tap()

// Serve the real builds under their Pages paths. Local previews then have the
// same origin, history and storage behavior as the two published games.
async function mapBuild(context, root, source) {
  if (root === source) return
  const base = source.endsWith('/') ? source : source + '/'
  await context.route(root + '**', async route => {
    const relative = route.request().url().slice(root.length)
    const response = await route.fetch({ url: new URL(relative, base).href })
    await route.fulfill({ response })
  })
}

test('the real poetry classroom keeps one muted game through poems, stickers and the bookshelf', {
  skip: !poems && 'Set POETRY_TEST_URL to a poetry build or GAME_TEST_URL to the published neighborhood'
}, async t => {
  let site = host
  if (!site) {
    const server = await preview({ build: { outDir: 'dist-pages' }, preview: { host: '127.0.0.1', port: 0, open: false } })
    t.after(() => server.close())
    site = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
  }
  const browser = await chromium.launch({
    channel: process.env.PW_CHANNEL || undefined,
    args: ['--disable-quic', '--enable-unsafe-swiftshader'],
    proxy: process.env.GAME_TEST_PROXY ? { server: process.env.GAME_TEST_PROXY, bypass: 'localhost,127.0.0.1' } : undefined,
  })
  t.after(() => browser.close())
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'zh-CN', reducedMotion: 'reduce',
  })
  await mapBuild(context, hostRoot, site)
  await mapBuild(context, poemRoot, poems)
  await context.addInitScript(({ hostRoot, poemRoot }) => {
    if (location.href.startsWith(hostRoot) && window === top) {
      const places = ['home', 'school', 'grand', 'mall', 'market']
      const pins = Object.fromEntries(places.map(id => [id, { point: [195, 180], confirmed: true }]))
      localStorage.setItem('tutu-neighborhood.atlas.1', JSON.stringify({
        version: 1, last: 'demo', maps: { demo: pins }, sound: false, life: { diary: [], bag: {} },
      }))
    }
    if (!location.href.startsWith(poemRoot)) return
    window.mediaCalls = []
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      window.mediaCalls.push(this.src)
      return play.call(this)
    }
    if (window.speechSynthesis) speechSynthesis.speak = () => window.mediaCalls.push('speech')
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => {
      window.mediaCalls.push('microphone')
      throw new DOMException('Muted classroom', 'NotAllowedError')
    }
  }, { hostRoot, poemRoot })

  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(hostRoot, { waitUntil: 'domcontentloaded' })
  await tap(page, '出发')
  await page.locator('[data-action=go][data-place=school]').tap()
  const room = page.locator('.play-book[data-theme=school] #room-surface[data-part="0"] canvas[aria-label]')
  await room.waitFor()
  await tap(page, '背古诗')

  const iframe = page.locator('dialog[open] iframe[title="古诗小乐园"]')
  const lesson = iframe.contentFrame()
  await lesson.locator('.poem-byline strong').waitFor()
  await page.getByRole('button', { name: '开启古诗声音', exact: true }).waitFor()
  const original = await lesson.locator('html').elementHandle()
  const sameLesson = async () => {
    const current = await original.evaluate(node => node.isConnected && node === document.documentElement).catch(() => false)
    assert.ok(current, 'Switching activities reloaded the poetry frame')
    assert.deepEqual(await original.evaluate(() => window.mediaCalls), [])
  }
  await tap(lesson, '拨开第1丛芦苇')
  await lesson.locator('.picture-steps[aria-label="已完成1次，共3次"]').waitFor()
  await tap(page, '咏鹅')
  await tap(lesson, '拨开第2丛芦苇')
  await lesson.locator('.picture-steps[aria-label="已完成2次，共3次"]').waitFor()
  await tap(page, '咏鹅')
  await tap(lesson, '拨开第3丛芦苇')
  await lesson.locator('.poem-verses [aria-current]').filter({ hasText: '曲项向天歌' }).waitFor()
  await sameLesson()

  await tap(page, '百宝园')
  await lesson.locator('.garden-pages h2').filter({ hasText: '咏鹅' }).waitFor()
  assert.equal(await lesson.locator('.garden-token').count(), 4)
  await tap(lesson, '看全诗')
  await lesson.locator('.garden-token[data-lit="true"]').waitFor()
  await tap(lesson, '停止展示')
  await tap(lesson, '看图找画')
  const clue = await lesson.locator('.garden-visual-cue').getAttribute('data-sticker')
  assert.ok(clue)
  await lesson.locator('.garden-choices button[data-sticker="' + clue + '"]').tap()
  await lesson.locator('.sticker-garden[data-activity=find][data-verse="1"]').waitFor()
  await sameLesson()
  for (const title of ['春晓', '咏鹅', '江南']) {
    await tap(page, title)
    await lesson.locator('.poem-byline strong').filter({ hasText: title }).waitFor()
    if (title === '咏鹅') await lesson.locator('.picture-steps[aria-label="已完成0次，共3次"]').waitFor()
    await sameLesson()
  }

  // Finish the lesson through the real touch controls, including the microphone stage.
  for (let n = 1; n <= 3; n++) await tap(lesson, '展开第' + n + '片嫩荷叶')
  await tap(lesson, '点点莲叶间的小红鱼')
  for (const direction of '东西南北') {
    await lesson.locator('.poem-verses [aria-current]').filter({ hasText: '鱼戏莲叶' + direction }).waitFor()
    await tap(lesson, '莲叶' + direction)
  }
  await lesson.locator('.mic-stage').waitFor()
  // The final fish tap must not carry over to the flower underneath the same finger.
  assert.equal(await lesson.locator('.mic-flower [stroke-dasharray]').count(), 0)
  for (let n = 0; n < 4; n++) await tap(lesson, '拍拍荷花')
  await tap(lesson, '去领古诗贴纸')
  await tap(lesson, '去百宝园贴一贴')
  await lesson.locator('.garden-pages h2').filter({ hasText: '江南' }).waitFor()
  await page.locator('.visit-toolbar [aria-label="百宝园"][aria-pressed="true"]').waitFor()
  assert.equal(await lesson.locator('.garden-token').count(), 7)
  await sameLesson()
  await tap(page, '更多古诗')
  await tap(lesson, '三年级')
  await tap(lesson, '进入《山行》')
  await lesson.locator('.illustrated-poem[data-poem=shanxing]').waitFor()
  await sameLesson()
  for (const [label, sound] of [['开启古诗声音', 'on'], ['关闭古诗声音', 'off']]) {
    await tap(page, label)
    await page.waitForFunction(value => {
      const child = document.querySelector('dialog[open] iframe').contentWindow
      return new URL(child.location.href).searchParams.get('sound') === value
    }, sound)
    assert.ok(await original.evaluate(node => node.isConnected))
  }
  await tap(page, '回教室')
  await page.locator('dialog.visiting-game iframe').waitFor({ state: 'detached' })
  await room.waitFor()
  assert.deepEqual(errors, [])
})
