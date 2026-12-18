import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('the game server serves health, static files and security headers', async t => {
  const dist = await mkdtemp(join(tmpdir(), 'tutu-server-'))
  await writeFile(join(dist, 'index.html'), '<!doctype html><title>tutu</title>')
  await writeFile(join(dist, 'manifest.webmanifest'), '{"name":"tutu"}')
  const child = spawn(process.execPath, ['server/start.mjs'], {
    cwd: process.cwd(),
    env: { ...process.env, DIST_DIR: dist, PORT: '0', HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  t.after(async () => {
    child.kill()
    await rm(dist, { recursive: true, force: true })
  })
  const base = await new Promise((resolve, reject) => {
    let output = ''
    const timer = setTimeout(() => reject(new Error('server did not start')), 10000)
    child.stdout.on('data', chunk => {
      output += chunk
      const match = /正在端口 (\d+)/.exec(output)
      if (match) { clearTimeout(timer); resolve('http://127.0.0.1:' + match[1]) }
    })
    child.on('exit', code => { clearTimeout(timer); reject(new Error('server exited ' + code)) })
  })
  const health = await fetch(base + '/healthz')
  assert.equal(health.status, 200)
  assert.equal(await health.text(), '{"ok":true}')
  const page = await fetch(base + '/')
  assert.equal(page.status, 200)
  assert.equal(page.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(page.headers.get('referrer-policy'), 'strict-origin-when-cross-origin')
  const compressed = await fetch(base + '/', { headers: { 'accept-encoding': 'gzip' } })
  assert.equal(compressed.headers.get('content-encoding'), 'gzip')
  const identity = await fetch(base + '/', { headers: { 'accept-encoding': 'identity' } })
  const etag = identity.headers.get('etag')
  assert.ok(etag)
  const cached = await fetch(base + '/', { headers: { 'accept-encoding': 'identity', 'if-none-match': etag } })
  assert.equal(cached.status, 304)
  const manifest = await fetch(base + '/manifest.webmanifest')
  assert.equal(manifest.headers.get('content-type'), 'application/manifest+json')
  assert.equal((await fetch(base + '/missing')).status, 404)
})
