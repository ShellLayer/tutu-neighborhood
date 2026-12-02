const preference = 'tutu-neighborhood.map-service.1'
const pages = import.meta.env.MODE === 'pages'
const published = (import.meta.env.VITE_MAP_SERVICE_URL || '').trim()

export function normalizedService(value:string):string {
  let url:URL
  try { url = new URL(value) } catch { throw Error('请输入以 https:// 开头的完整服务网址。') }
  if (!['http:','https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw Error('请填写地图服务的网址，不要附带密钥或其他参数。')
  }
  if (location.protocol==='https:' && url.protocol==='http:') {
    throw Error('此页面需要 HTTPS 地图服务。使用局域网主机时，请直接打开主机提供的游戏网址。')
  }
  return url.href.replace(/\/+$/, '')
}
export function customService() {
  try { return localStorage.getItem(preference) || '' } catch { return '' }
}
export function defaultService() {
  if (published) return normalizedService(published)
  return pages ? '' : location.origin
}
export function currentService() {
  const value=customService()
  return value ? normalizedService(value) : defaultService()
}
export function storeService(value:string) {
  try {
    if(value)localStorage.setItem(preference,value)
    else localStorage.removeItem(preference)
  }catch { throw Error('浏览器无法保存这个服务地址。') }
}
export async function browserKey(service:string):Promise<string|null> {
  if(!service)return null
  const timeout=AbortSignal.timeout(6500)
  const configPath=!pages && service===location.origin ? '/__local/map-config' : '/api/map-config'
  const response=await fetch(service+configPath,{
    credentials:'omit', cache:'no-store', redirect:'error',
    signal:timeout,
  })
  if(!response.ok)throw Error('地图服务未响应，请检查网址和允许访问的游戏域名。')
  const config=await response.json()
  if(config.app!=='tutu-neighborhood')throw Error('这个网址没有提供兔兔的地图配置接口。')
  if(config.key===null)return null
  if(typeof config.key!=='string'||!/^[a-z\d]{16,96}$/i.test(config.key))throw Error('地图服务返回的配置无效。')
  return config.key
}
