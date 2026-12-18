import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { createGzip } from 'node:zlib'
import { parseEnv } from 'node:util'
import { networkInterfaces } from 'node:os'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mapHandler } from './maps.mjs'
import { familyHandler } from './family-entrances.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const envFile = resolve(root, '.env.local')
const launchEnv = { ...process.env }
try { process.loadEnvFile(envFile) }
catch (error) { if (error.code !== 'ENOENT') throw error }

const dist = resolve(root, process.env.DIST_DIR || 'dist')
await stat(resolve(dist, 'index.html')).catch(() => { throw Error('请先运行 npm run build。') })
const reuseLocalSession = process.argv.includes('--reuse-local-session')
const lan = process.argv.includes('--lan')
if (lan && reuseLocalSession) throw Error('局域网模式请使用主机保存的开发者配置。')
const port = process.env.PORT !== undefined ? Number(process.env.PORT) : (lan ? 47323 : reuseLocalSession ? 47322 : 47321)
if (reuseLocalSession && port === 47321) throw Error('沿用旧会话时，请选择另一端口。')
const host = reuseLocalSession ? '127.0.0.1' : process.env.HOST || (lan || process.env.PORT ? '0.0.0.0' : '127.0.0.1')
let maps = mapHandler(process.env, { reuseLocalSession })
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon' }

const household = lan ? familyHandler(resolve(root,'.tutu-family.local.json')) : null

const server = createServer(async (req, res) => {
  try {
    const path = req.url?.split('?')[0]
    if (path === '/healthz') {
      if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { Allow: 'GET, HEAD' }).end(); return }
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      }).end(req.method === 'HEAD' ? undefined : '{"ok":true}')
      return
    }
    if (req.url?.split('?')[0] === '/api/family-entrances') {
      if(household)await household(req,res)
      else res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end('{"lan":false}')
      return
    }
    if (lan && /^\/(?:api|__local)\/map-config(?:\?|$)/.test(req.url)) {
      // The host can save its key after the LAN game has already been opened.
      const local = await readFile(envFile,'utf8').catch(error => {
        if(error.code==='ENOENT') return ''
        throw error
      })
      maps = mapHandler({ ...parseEnv(local), ...launchEnv })
    }
    if (await maps(req, res)) return
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end()
      return
    }
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    const name = pathname === '/' ? 'index.html' : pathname.slice(1)
    const file = resolve(dist, name)
    if (!file.startsWith(dist + sep) || name.split(/[\\/]/).some(part => part.startsWith('.'))) {
      res.writeHead(404).end()
      return
    }
    const meta = await stat(file)
    if (!meta.isFile()) { res.writeHead(404).end(); return }
    const ext=extname(file),type=types[ext]||'application/octet-stream'
    const audio=ext==='.mp3'||ext==='.wav'
    const compressible=/^(?:text\/|image\/svg\+xml|application\/(?:javascript|json|manifest|xml))/.test(type)
    const gzip=compressible&&/\bgzip\b/.test(req.headers['accept-encoding']||'')
    const cacheControl=name.startsWith('assets/')?'public, max-age=31536000, immutable':'no-cache'
    const etag='"'+meta.size.toString(16)+'-'+Math.floor(meta.mtimeMs).toString(16)+(gzip?'-gzip':'')+'"'
    if((req.headers['if-none-match']||'').split(',').map(value=>value.trim()).includes(etag)){
      res.writeHead(304,{ETag:etag,'Cache-Control':cacheControl}).end()
      return
    }
    let start=0, end=meta.size-1
    const requested=audio&&req.headers.range
    if(requested){
      const match=/^bytes=(\d*)-(\d*)$/.exec(requested)
      if(match && (match[1]||match[2])){
        start=match[1]?Number(match[1]):Math.max(0,meta.size-Number(match[2]))
        end=match[1]&&match[2]?Math.min(end,Number(match[2])):end
      }
      if(!match || (!match[1]&&!match[2]) || start>end || start>=meta.size){
        res.writeHead(416,{'Content-Range':'bytes *'+'/'+meta.size}).end()
        return
      }
    }
    res.writeHead(requested?206:200, {
      'Content-Type': type,
      ...(gzip?{'Content-Encoding':'gzip','Vary':'Accept-Encoding'}:{'Content-Length':end-start+1}),
      ...(audio?{'Accept-Ranges':'bytes'}:{}),
      ...(requested?{'Content-Range':`bytes ${start}-${end}/${meta.size}`} : {}),
      'Cache-Control': cacheControl,
      'ETag': etag,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'SAMEORIGIN',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    })
    if (req.method === 'HEAD') { res.end(); return }
    const stream = createReadStream(file,requested?{start,end}:undefined)
    stream.on('error', () => res.destroy())
    if(gzip){
      const zipper=createGzip()
      res.on('close', () => { stream.destroy(); zipper.destroy() })
      stream.pipe(zipper).pipe(res)
    }else{
      res.on('close', () => stream.destroy())
      stream.pipe(res)
    }
  } catch {
    if (!res.headersSent) res.writeHead(404)
    res.end()
  }
})

server.requestTimeout = 30_000
server.headersTimeout = 10_000
server.listen(port, host, () => {
  const port = server.address().port
  console.log('兔兔漫游记正在端口 ' + port + ' 运行')
  if (lan) {
    for (const list of Object.values(networkInterfaces())) {
      for (const nic of list || []) {
        if (nic.family === 'IPv4' && !nic.internal && (host === '0.0.0.0' || host === nic.address)) {
          console.log('同一局域网内打开 http://' + nic.address + ':' + port + '/')
        }
      }
    }
  }
})

let closing = false
function shutdown() {
  if (closing) return
  closing = true
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(0), 5000).unref()
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
