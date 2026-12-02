const configPaths = new Set(['/api/map-config', '/__local/map-config'])
const upstreamHosts = new Map([
  ['/v3/log/init', 'restapi.amap.com'],
  ['/v3/place/text', 'restapi.amap.com'],
  ['/v5/place/text', 'restapi.amap.com'],
  ['/v3/direction/walking', 'restapi.amap.com'],
  ['/v5/direction/walking', 'restapi.amap.com'],
  ['/v3/config/district', 'restapi.amap.com'],
  ['/v4/map/styles', 'webapi.amap.com'],
])
const validKey = value => typeof value === 'string' && /^[a-z\d]{16,96}$/i.test(value)

export function isMapRequest(path) {
  return configPaths.has(path) || path.startsWith('/_AMapService/')
}

// Shared by the LAN server, the self-hosted Node service and the hosted Worker.
export async function serveMap(request, env, legacyOrigin) {
  const url = new URL(request.url)
  if (!isMapRequest(url.pathname)) return new Response(null, { status: 404 })

  const headers = new Headers({ 'Cache-Control': 'no-store', Vary: 'Origin' })
  const json = (status, value) => Response.json(value, { status, headers })
  try {
    const hostOrigin = new URL(env.PUBLIC_ORIGIN || env.RENDER_EXTERNAL_URL || url.origin).origin
    const allowedPage = env.MAP_PAGE_ORIGIN ? new URL(env.MAP_PAGE_ORIGIN).origin : null
    const origin = request.headers.get('Origin')
    const referer = request.headers.get('Referer')
    const source = origin || (referer && new URL(referer).origin)
    if ((source && source !== hostOrigin && source !== allowedPage) ||
        (!source && request.headers.get('Sec-Fetch-Site') === 'cross-site')) {
      return json(403, { error: '请从已配置的游戏网址打开地图。' })
    }
    if (origin) headers.set('Access-Control-Allow-Origin', origin)
    headers.set('Allow', 'GET, OPTIONS')
    if (request.method === 'OPTIONS') {
      headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS')
      headers.set('Access-Control-Allow-Headers', 'Accept, Content-Type, X-Requested-With')
      return new Response(null, { status: 204, headers })
    }
    if (request.method !== 'GET') return json(405, { error: '只支持读取地图。' })

    const key = env.AMAP_JS_KEY
    const secret = env.AMAP_SECURITY_CODE
    const ready = validKey(key) && validKey(secret)
    const previous = ready ? null : legacyOrigin
    if (configPaths.has(url.pathname)) {
      let browserKey = ready ? key : null
      if (previous) {
        const response = await fetch(previous + '/__local/map-config', { redirect: 'error', signal: AbortSignal.timeout(2000) })
        const cfg = await response.json()
        if (cfg.app === 'tutu-neighborhood' && validKey(cfg.key)) browserKey = cfg.key
      }
      return json(200, { app: 'tutu-neighborhood', key: browserKey })
    }

    const path = url.pathname.slice('/_AMapService'.length).replace(/\/$/, '')
    const host = upstreamHosts.get(path)
    if (!host) return json(404, { error: '此地图功能未开放。' })
    if (!ready && !previous) return json(503, { error: '开发者尚未配置地图服务。' })

    const upstream = previous ? new URL('/_AMapService' + path, previous) : new URL(path, 'https://' + host)
    upstream.search = url.search
    upstream.searchParams.delete('key')
    upstream.searchParams.delete('jscode')
    if (!previous) {
      upstream.searchParams.set('key', key)
      upstream.searchParams.set('jscode', secret)
    }
    const response = await fetch(upstream, {
      headers: { Referer: (previous || source || hostOrigin) + '/' },
      redirect: 'error', signal: AbortSignal.timeout(12000),
    })
    headers.set('Content-Type', response.headers.get('Content-Type') || 'application/json')
    return new Response(response.body, { status: response.status, headers })
  } catch {
    return json(502, { error: '地图请求未完成，请稍后再试。' })
  }
}

export default {
  fetch(request, env) { return serveMap(request, env) },
}
