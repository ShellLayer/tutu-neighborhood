const configPaths = new Set(['/api/map-config', '/__local/map-config'])
const allowedPaths = new Map([
  ['/v3/log/init', 'restapi.amap.com'],
  ['/v3/place/text', 'restapi.amap.com'],
  ['/v5/place/text', 'restapi.amap.com'],
  ['/v3/direction/walking', 'restapi.amap.com'],
  ['/v5/direction/walking', 'restapi.amap.com'],
  ['/v3/config/district', 'restapi.amap.com'],
  ['/v4/map/styles', 'webapi.amap.com'],
])
const valid = value => typeof value === 'string' && /^[a-z\d]{16,96}$/i.test(value)

function json(res, status, data, extra = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra })
  res.end(JSON.stringify(data))
}

const previousService = 'http://127.0.0.1:47321'

export function mapHandler(env, { reuseLocalSession = false } = {}) {
  const key = env.AMAP_JS_KEY
  const securityCode = env.AMAP_SECURITY_CODE
  const ready = valid(key) && valid(securityCode)
  const usePrevious = !ready && reuseLocalSession
  const siteUrl = env.PUBLIC_ORIGIN || env.RENDER_EXTERNAL_URL
  const publicOrigin = siteUrl ? new URL(siteUrl).origin : undefined

  return async function handle(req, res) {
    const address = new URL(req.url || '/', 'http://localhost')
    const config = configPaths.has(address.pathname)
    if (!config && !address.pathname.startsWith('/_AMapService/')) return false
    if (req.method !== 'GET') {
      json(res, 405, { error: '只支持读取地图。' }, { Allow: 'GET' })
      return true
    }
    try {
      const protocol = req.socket.encrypted ? 'https:' : 'http:'
      const origin = publicOrigin || new URL(protocol + '//' + req.headers.host).origin
      const source = req.headers.origin || req.headers.referer
      if (req.headers['sec-fetch-site'] === 'cross-site' || (source && new URL(source).origin !== origin)) {
        json(res, 403, { error: '请从游戏页面打开地图。' })
        return true
      }
      if (config) {
        let browserKey = ready ? key : null
        if (usePrevious) {
          const response = await fetch(previousService + '/__local/map-config', { redirect:'error', signal:AbortSignal.timeout(2000) })
          const previous = await response.json()
          if (previous.app === 'tutu-neighborhood' && valid(previous.key)) browserKey = previous.key
        }
        json(res, 200, { app:'tutu-neighborhood', key:browserKey })
        return true
      }
      const path = address.pathname.slice('/_AMapService'.length).replace(/\/$/, '')
      const host = allowedPaths.get(path)
      if (!host) {
        json(res, 404, { error: '此地图功能未开放。' })
        return true
      }
      if (!ready && !usePrevious) {
        json(res, 503, { error: '地图暂时不可用。' })
        return true
      }
      const upstream = usePrevious ? new URL('/_AMapService' + path, previousService) : new URL(path, 'https://' + host)
      upstream.search = address.search
      upstream.searchParams.delete('key')
      upstream.searchParams.delete('jscode')
      if (!usePrevious) {
        upstream.searchParams.set('key', key)
        upstream.searchParams.set('jscode', securityCode)
      }
      const response = await fetch(upstream, {
        headers: { Referer: (usePrevious ? previousService : origin) + '/' }, signal: AbortSignal.timeout(12000), redirect: 'error',
      })
      const body = Buffer.from(await response.arrayBuffer())
      res.writeHead(response.status, { 'Content-Type': response.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store' })
      res.end(body)
    } catch {
      json(res, 502, { error: '地图请求未完成，请稍后再试。' })
    }
    return true
  }
}
