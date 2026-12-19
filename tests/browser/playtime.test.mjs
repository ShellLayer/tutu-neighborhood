import {after, before, test} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {preview} from 'vite'

let server,browser,site=process.env.GAME_TEST_URL
before(async()=>{
  if(!site){
    server=await preview({build:{outDir:'dist-pages'},preview:{host:'127.0.0.1',port:0,open:false}})
    site='http://127.0.0.1:'+server.httpServer.address().port+'/'
  }
  browser=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,
    proxy:process.env.GAME_TEST_PROXY?{server:process.env.GAME_TEST_PROXY,bypass:'localhost,127.0.0.1'}:undefined,
    args:['--enable-unsafe-swiftshader','--disable-quic']})
})
after(async()=>{await browser?.close();await server?.close()})
const button=(p,name)=>p.getByRole('button',{name,exact:true})

test('five idle minutes pause the clock and are given back',async t=>{
  const ctx=await browser.newContext({hasTouch:true,locale:'zh-CN',reducedMotion:'reduce',viewport:{width:390,height:844}})
  t.after(()=>ctx.close())
  await ctx.addInitScript(()=>{
    const now=Date.now()
    localStorage.setItem('tutu-neighborhood.playtime.v1',JSON.stringify({minutes:10,startedAt:now,remaining:600,breakStartedAt:0,breakRemaining:0}))
  })
  const p=await ctx.newPage();p.setDefaultTimeout(20000)
  await p.goto(site+'?playtimeTest=1',{waitUntil:'domcontentloaded'})
  await button(p,'用这张地图').tap();await button(p,'出发').tap()
  await p.waitForTimeout(800)
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('tutu-neighborhood.playtime.v1')))
  const before=await read()
  await p.evaluate(()=>window.__playtimeTest.advance(300))
  const counted=await read()
  assert.ok(counted.remaining<before.remaining-290)
  await p.evaluate(()=>window.__playtimeTest.idle(301000))
  await p.evaluate(()=>window.__playtimeTest.tick())
  await p.waitForTimeout(300)
  const paused=await read()
  assert.ok(paused.remaining>=599,'the five idle minutes are refunded')
  assert.match(await p.locator('.playtime-notice').innerText(),/暂停/)
  await p.mouse.click(200,400)
  await p.waitForTimeout(700)
  assert.equal(await p.locator('.playtime-notice').count(),0)
  const resumed=await read()
  assert.ok(resumed.remaining<paused.remaining)
})
