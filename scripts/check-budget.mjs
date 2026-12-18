import { readFileSync, readdirSync, statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  const path = join(dir, entry.name)
  return entry.isDirectory() ? walk(path) : [path]
})
const bytes = files => files.reduce((total, file) => total + statSync(file).size, 0)
const gzip = files => files.reduce((total, file) => total + gzipSync(readFileSync(file), { level: 9 }).length, 0)
const assets = walk(join(root, 'dist-pages', 'assets'))
const scripts = assets.filter(file => file.endsWith('.js'))
const styles = assets.filter(file => file.endsWith('.css'))
const scenes = walk(join(root, 'public', 'toy-scenes'))
const thumbs = walk(join(root, 'public', 'toy-scenes', 'thumbs'))

const checks = [
  ['main JS gzip', gzip(scripts.filter(file => !file.includes('room-'))), 200 * 1024],
  ['lazy room JS gzip', gzip(scripts.filter(file => file.includes('room-'))), 400 * 1024],
  ['CSS gzip', gzip(styles), 60 * 1024],
  ['toy scenes', bytes(scenes), 2.5 * 1024 * 1024],
  ['postcard thumbnails', bytes(thumbs), 500 * 1024],
]

let failed = false
for (const [name, value, limit] of checks) {
  const ok = value <= limit
  if (!ok) failed = true
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${(value / 1024).toFixed(1)} KB / ${(limit / 1024).toFixed(0)} KB`)
}
if (failed) process.exit(1)
