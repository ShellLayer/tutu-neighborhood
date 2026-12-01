import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mapHandler } from './maps.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
try { process.loadEnvFile(resolve(root, '.env.local')) }
catch (error) { if (error.code !== 'ENOENT') throw error }

const dist = resolve(root, 'dist')
await stat(resolve(dist, 'index.html')).catch(() => { throw Error('请先运行 npm run build。') })
const reuseLocalSession = process.argv.includes('--reuse-local-session')
const port = Number(process.env.PORT || (reuseLocalSession ? 47322 : 47321))
if (reuseLocalSession && port === 47321) throw Error('沿用旧会话时，请选择另一端口。')
const host = reuseLocalSession ? '127.0.0.1' : process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1')
const maps = mapHandler(process.env, { reuseLocalSession })
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon' }

const server = createServer(async (req, res) => {
  try {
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
    const wav=extname(file)==='.wav'
    let start=0, end=meta.size-1
    const requested=wav&&req.headers.range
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
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'Content-Length': end-start+1,
      ...(wav?{'Accept-Ranges':'bytes'}:{}),
      ...(requested?{'Content-Range':`bytes ${start}-${end}/${meta.size}`} : {}),
      'Cache-Control': name.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    })
    if (req.method === 'HEAD') { res.end(); return }
    const stream = createReadStream(file,requested?{start,end}:undefined)
    stream.on('error', () => res.destroy())
    res.on('close', () => stream.destroy())
    stream.pipe(res)
  } catch {
    if (!res.headersSent) res.writeHead(404)
    res.end()
  }
})

server.listen(port, host, () => console.log('兔兔漫游记正在端口 ' + server.address().port + ' 运行'))
