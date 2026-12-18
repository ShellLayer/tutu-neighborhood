import {after, before, test} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {preview} from 'vite'
import AxeBuilder from '@axe-core/playwright'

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
const action=(p,id)=>p.locator('[data-action="'+id+'"]')
const game=(p,id)=>p.locator('[data-action=play][data-key="'+id+'"]').tap()
const room=(p,id,part)=>p.locator('.play-book[data-theme="'+id+'"] #room-surface[data-part="'+part+'"] canvas[aria-label]').waitFor()
async function open(t){
  const ctx=await browser.newContext({hasTouch:true,locale:'zh-CN',reducedMotion:'reduce',viewport:{width:1280,height:820}})
  t.after(()=>ctx.close())
  const p=await ctx.newPage();p.setDefaultTimeout(20000)
  await p.goto(site,{waitUntil:'domcontentloaded'})
  await button(p,'用这张地图').tap();await button(p,'出发').tap()
  return p
}
async function visit(p,id){
  if(await action(p,'return').count())await action(p,'return').tap()
  await p.locator('[data-action=go][data-place="'+id+'"]').tap();await room(p,id,0)
}
async function audit(p){
  await p.waitForTimeout(800)
  const result=await new AxeBuilder({page:p}).analyze()
  return result.violations
}

test('the home, a mini-game, the storybook and the parent menu have no accessibility violations',async t=>{
  const p=await open(t)
  assert.deepEqual(await audit(p),[])
  await visit(p,'hospital');await game(p,'findClinic')
  await p.locator('.town-work').waitFor()
  assert.deepEqual(await audit(p),[])
  await p.locator('dialog[open] [data-action=close]').first().tap()
  await visit(p,'home');await game(p,'read')
  await p.locator('.story-stage').first().waitFor()
  assert.deepEqual(await audit(p),[])
  await p.locator('dialog[open] [data-action=close]').first().tap()
  await p.locator('[data-action=family]').tap()
  await p.waitForTimeout(500)
  assert.deepEqual(await audit(p),[])
})
