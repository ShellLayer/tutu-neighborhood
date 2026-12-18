import assert from 'node:assert/strict'
import {after,before,test} from 'node:test'
import {chromium} from 'playwright'
import {preview} from 'vite'

let server,browser,site=process.env.GAME_TEST_URL
before(async()=>{
  if(!site){
    server=await preview({build:{outDir:'dist-pages'},preview:{host:'127.0.0.1',port:0}})
    site='http://127.0.0.1:'+server.httpServer.address().port+'/'
  }
  browser=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,
    proxy:process.env.GAME_TEST_PROXY?{server:process.env.GAME_TEST_PROXY,bypass:'localhost,127.0.0.1'}:undefined,
    args:['--disable-quic','--enable-unsafe-swiftshader']})
})
after(async()=>{await browser?.close();await server?.close()})
const action=(p,id)=>p.locator('[data-action="'+id+'"]')
const dest=(p,id)=>p.locator('[data-action=go][data-place="'+id+'"]')
const toy=(p,id)=>p.locator('[data-action=play][data-key="'+id+'"]')
const clip=(p,id)=>p.waitForFunction(cue=>window.playedCues.at(-1)===cue,id)
const inside=(p,id,part=0)=>p.locator('.play-book[data-theme="'+id+'"] #room-surface[data-part="'+part+'"] canvas[aria-label]').waitFor()
async function start(t,{withoutPreviews=false}={}){
  const ctx=await browser.newContext({viewport:{width:1366,height:768},locale:'zh-CN',reducedMotion:'reduce'})
  t.after(()=>ctx.close())
  if(withoutPreviews){
    await ctx.route('**/rooms/previews/*.webp',route=>route.abort())
    await ctx.route('**/toy-scenes/**',route=>route.abort())
  }
  await ctx.addInitScript(()=>{
    window.playedCues=[]
    const AudioTag=window.Audio
    window.Audio=class extends AudioTag{
      constructor(...args){super(...args);this.addEventListener('playing',()=>{
        const m=this.currentSrc.match(/\/voice\/([\w-]+)\.mp3/)
        if(m)window.playedCues.push(m[1])
      })}
    }
  })
  const p=await ctx.newPage();p.setDefaultTimeout(process.env.GAME_TEST_URL?30000:16000)
  await p.goto(site,{waitUntil:'domcontentloaded'})
  await action(p,'save-layout').click();await action(p,'start').click();await clip(p,'mouseMap')
  return p
}
test('each desktop destination shows the actual scene and two activities; map, cards and narration agree',async t=>{
  const p=await start(t)
  const cards=action(p,'go')
  assert.equal(await cards.count(),19)
  assert.equal(await p.locator('#map-pins .landmark-example').count(),19)
  for(const card of await cards.all()){
    const id=await card.getAttribute('data-place')
    assert.equal(await card.locator('[data-example]').count(),2)
    assert.ok(await card.locator('img').evaluate(async im=>{await im.decode();return im.naturalWidth>=400}))
    await card.hover();await clip(p,'visit-'+id)
    assert.equal(await p.locator('#map-pins [data-pin="'+id+'"].guide-linked').count(),1)
    await p.locator('#map-pins [data-pin="'+id+'"] .landmark-sign text').hover()
    await p.waitForFunction(id=>document.querySelector('[data-action=go][data-place="'+id+'"]').classList.contains('guide-linked'),id)
  }
  assert.equal(await action(p,'place-group').count(),0)
  await p.locator('#map-pins [data-pin=market] .landmark-sign text').click();await inside(p,'market')
  assert.equal(await p.locator('.room-menu [data-part]').count(),4)
  const toys=p.locator('.room-menu [data-part="1"]')
  await toys.hover();await clip(p,'room-market1');await toys.click();await inside(p,'market',1)
  await toy(p,'clawGame').hover();await clip(p,'clawGame')
  assert.equal(await p.locator('dialog[open]').count(),0)
  await toy(p,'clawGame').click();await p.locator('dialog.arc-dialog[open]').waitFor()
})
test('pictures remain actionable when the photo thumbnails are unavailable',async t=>{
  const p=await start(t,{withoutPreviews:true})
  const card=dest(p,'market')
  await card.locator('.postcard-picture img').waitFor({state:'hidden'})
  assert.equal(await card.locator('.postcard-picture img').evaluate(im=>im.naturalWidth),0)
  assert.ok((await card.locator('.postcard-picture svg').boundingBox()).height>=45)
  assert.equal(await card.locator('[data-example]').count(),2)
  await card.click();await inside(p,'market')
  const stall=p.locator('.room-menu [data-part="1"]')
  assert.ok((await stall.locator('.room-picture svg').boundingBox()).height>=24)
  await stall.click();await inside(p,'market',1)
  assert.ok(await toy(p,'clawGame').isEnabled())
})
test('passing the mouse, muting, pressing Tab and replaying instructions do not select anything',async t=>{
  const p=await start(t)
  await dest(p,'mall').hover();await dest(p,'market').hover();await clip(p,'visit-market')
  assert.ok(!(await p.evaluate(()=>window.playedCues)).includes('visit-mall'))
  await action(p,'hear').click();await clip(p,'mouseMap')
  await action(p,'sound').click()
  const before=await p.evaluate(()=>window.playedCues.length)
  await dest(p,'school').hover()
  await p.waitForTimeout(800)
  assert.equal(await p.evaluate(()=>window.playedCues.length),before)
  await action(p,'sound').click();await clip(p,'mouseMap')
  await dest(p,'home').focus();await p.keyboard.press('Tab');await clip(p,'visit-school')
  assert.equal(await p.locator('.on-street').count(),1)
  await p.keyboard.press('Enter');await inside(p,'school')
  const box=await p.locator('#room-surface canvas').boundingBox()
  await p.mouse.move(box.x+box.width*54/900,box.y+box.height*267/500)
  await clip(p,'try-draw')
  assert.equal(await toy(p,'draw').evaluate(n=>n.classList.contains('guide-linked')),true)
  await action(p,'hear').click();await clip(p,'school0')
  await p.mouse.click(box.x+box.width*54/900,box.y+box.height*267/500)
  await p.locator('[data-studio-room=draw]').waitFor();await clip(p,'guideDesktopPaint')
})
test('with labels hidden and sound muted the hand points to a valid next action without spending the ingredient',async t=>{
  const p=await start(t)
  await action(p,'sound').click()
  await p.addStyleTag({content:'.kid-page b,.kid-page h1,.kid-page button>span:not(:has(svg,img)):not(.postcard-toys),.town-hint,.town-card b,.landmark-sign text,.room-tab span{visibility:hidden}'})
  await dest(p,'market').click();await inside(p,'market')
  await toy(p,'tomato').click();await p.locator('[data-studio=add]').click();await p.locator('[data-studio=pack]').click()
  await action(p,'return').click();await p.mouse.move(1,1)
  await p.locator('[data-place=home].guide-target').waitFor({timeout:10000})
  assert.equal(await p.locator('.guide-finger').count(),1)
  await dest(p,'home').click();await inside(p,'home')
  await p.locator('.room-menu [data-part="3"].guide-target').waitFor({timeout:11000})
  await p.locator('.room-menu [data-part="3"]').click();await inside(p,'home',3);await toy(p,'cook').click()
  await p.locator('[data-town=tomato]').click();await p.mouse.move(1,1)
  await p.locator('dialog [data-town=prep].guide-target').waitFor({timeout:11000})
  assert.equal(await p.locator('dialog .guide-finger').count(),1)
  assert.equal(await p.locator('[data-town=pot]').count(),0)
  await p.locator('[data-town=prep]').click();await p.locator('[data-town=pot]').click();await p.locator('[data-town=stir]').click()
  await p.locator('[data-town=next]').click();await inside(p,'home',4)
})
