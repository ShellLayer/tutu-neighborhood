import test from 'node:test'
import assert from 'node:assert/strict'
import { serveMap } from '../server/map-service.mjs'

const service='https://maps.example.test'
const page='https://family.example.test'
const env={ MAP_PAGE_ORIGIN:page, AMAP_JS_KEY:'K'.repeat(32), AMAP_SECURITY_CODE:'S'.repeat(32) }
const configRequest=(origin, method='GET')=>new Request(service+'/api/map-config',{method,headers:{Origin:origin}})

test('a separate Pages origin can read a configured service without receiving its security code',async()=>{
  const response=await serveMap(configRequest(page),env)
  assert.equal(response.status,200)
  assert.equal(response.headers.get('Access-Control-Allow-Origin'),page)
  assert.deepEqual(await response.json(),{app:'tutu-neighborhood',key:env.AMAP_JS_KEY})
  const unknown=await serveMap(configRequest('https://other.example.test'),env)
  assert.equal(unknown.status,403)
  assert.equal(unknown.headers.has('Access-Control-Allow-Origin'),false)
  assert.equal((await serveMap(configRequest(page,'OPTIONS'),env)).status,204)
})

test('every player on a LAN origin receives the host configuration',async()=>{
  const lan='http://192.168.1.10:47323'
  const request=new Request(lan+'/api/map-config',{headers:{Referer:lan+'/'}})
  assert.deepEqual(await (await serveMap(request,{})).json(),{app:'tutu-neighborhood',key:null})
  assert.deepEqual(await (await serveMap(request,env)).json(),{app:'tutu-neighborhood',key:env.AMAP_JS_KEY})
})

test('route lookups use the developer key and the configured page origin',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async (url,options)=>{
    assert.equal(url.origin,'https://restapi.amap.com')
    assert.equal(url.searchParams.get('key'),env.AMAP_JS_KEY)
    assert.equal(url.searchParams.get('jscode'),env.AMAP_SECURITY_CODE)
    assert.equal(options.headers.Referer,page+'/')
    return Response.json({status:'1'})
  })
  const request=new Request(service+'/_AMapService/v3/direction/walking?key=unused&jscode=unused',{headers:{Origin:page}})
  assert.deepEqual(await (await serveMap(request,env)).json(),{status:'1'})
  assert.equal(mock.mock.callCount(),1)
})
