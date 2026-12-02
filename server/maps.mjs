import { isMapRequest, serveMap } from './map-service.mjs'

export function mapHandler(env, { reuseLocalSession = false } = {}) {
  const previous = reuseLocalSession ? 'http://127.0.0.1:47321' : undefined
  return async (req, res) => {
    const protocol = req.socket.encrypted ? 'https:' : 'http:'
    const url = new URL(req.url || '/', protocol + '//' + req.headers.host)
    if (!isMapRequest(url.pathname)) return false
    const headers = new Headers()
    for (const name of ['origin', 'referer', 'sec-fetch-site']) {
      if (typeof req.headers[name] === 'string') headers.set(name, req.headers[name])
    }
    const response = await serveMap(new Request(url, { method: req.method, headers }), env, previous)
    const body = Buffer.from(await response.arrayBuffer())
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(body)
    return true
  }
}
