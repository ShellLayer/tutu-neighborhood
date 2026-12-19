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
const action=(p,id)=>p.locator('[data-action="'+id+'"]')
const game=(p,id)=>p.locator('[data-action=play][data-key="'+id+'"]').tap()
const room=(p,id,part)=>p.locator('.play-book[data-theme="'+id+'"] #room-surface[data-part="'+part+'"] canvas[aria-label]').waitFor()
async function open(t){
  const ctx=await browser.newContext({hasTouch:true,locale:'zh-CN',reducedMotion:'reduce',viewport:{width:1100,height:820}})
  t.after(()=>ctx.close())
  const p=await ctx.newPage();p.setDefaultTimeout(20000)
  await p.goto(site,{waitUntil:'domcontentloaded'})
  await button(p,'用这张地图').tap();await button(p,'出发').tap()
  return p
}
async function visit(p,id,part){
  if(await action(p,'return').count())await action(p,'return').tap()
  await p.locator('[data-action=go][data-place="'+id+'"]').tap();await room(p,id,0)
  if(part){
    const tab=p.locator('.room-menu [data-part="'+part+'"]')
    if(!await tab.count()){
      await button(p,'选房间').tap()
      await p.locator('dialog[open] [data-part="'+part+'"]').tap()
    }else await tab.tap()
    await room(p,id,part)
  }
}

test('toy memory cards use a real flip and can be paired to the end',async t=>{
  const p=await open(t)
  await visit(p,'mall',3);await game(p,'toyPairs')
  await p.locator('.toy-memory .touch-piece').first().waitFor()
  const first=p.locator('[data-town="flip0"]')
  await first.tap();await p.waitForTimeout(120)
  assert.match(await first.getAttribute('class'),/flip-in/)
  await p.locator('[data-town="flip1"]').tap();await p.waitForTimeout(1250)
  const labels=()=>p.locator('.toy-memory .touch-piece').evaluateAll(els=>els.map(e=>({d:e.disabled,l:e.getAttribute('aria-label')})))
  for(let a=0;a<6;a++)for(let b=a+1;b<6;b++){
    if(await p.locator('text=玩具都找到朋友啦').count())break
    const state=await labels()
    if(state[a].d||state[b].d)continue
    await p.locator('[data-town="flip'+a+'"]').tap();await p.waitForTimeout(120)
    await p.locator('[data-town="flip'+b+'"]').tap();await p.waitForTimeout(180)
    const after=await labels()
    if(after[a].l!==after[b].l)await p.waitForTimeout(1250)
  }
  await p.locator('text=玩具都找到朋友啦').waitFor({timeout:8000})
  assert.equal(await p.locator('text=玩具都找到朋友啦').count(),1)
})

test('hide-and-seek leaf covers slide away with a pointer drag',async t=>{
  const p=await open(t)
  await visit(p,'school',4);await game(p,'hideSeek')
  const cover=p.locator('.peek-cover').first();await cover.waitFor()
  assert.notEqual(await cover.evaluate(el=>getComputedStyle(el).clipPath),'none')
  const box=await cover.boundingBox()
  await p.mouse.move(box.x+box.width*.75,box.y+box.height*.5)
  await p.mouse.down()
  await p.mouse.move(box.x+box.width*.05,box.y+box.height*.5,{steps:10})
  await p.mouse.up()
  await p.waitForTimeout(700)
  assert.ok(await p.locator('.hiding-place:disabled').count()>=1)
})

test('the forest rhythm game rings each note and finishes after three rounds',async t=>{
  const p=await open(t)
  await visit(p,'woods',1);await game(p,'forestSong')
  await p.locator('.echo-source').first().waitFor()
  await p.evaluate(()=>{
    const sequence=[]
    const record=()=>{
      document.querySelectorAll('.echo-source.ringing').forEach(element=>{
        const id=element.getAttribute('data-town')
        if(id&&sequence.at(-1)!==id)sequence.push(id)
      })
    }
    record()
    window.__echoObserver=new MutationObserver(record)
    window.__echoObserver.observe(document.querySelector('.town-stage')||document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']})
    window.__echoSequence=sequence
  })
  const hint=()=>p.locator('.town-hint').innerText()
  async function record(){
    const start=Date.now()
    while(Date.now()-start<1200){
      if((await hint()).includes('看一看'))break
      await p.waitForTimeout(30)
    }
    const end=Date.now()+10000
    while(Date.now()<end){
      if((await hint()).includes('轮到兔兔'))break
      await p.waitForTimeout(30)
    }
    return p.evaluate(()=>{const sequence=window.__echoSequence||[];const copy=[...sequence];sequence.length=0;return copy})
  }
  for(let round=1;round<=3;round++){
    const sequence=await record()
    assert.ok(sequence.length>=round,'round '+round+' demonstrates '+round+' notes')
    for(const id of sequence){await p.locator('[data-town="'+id+'"]').tap();await p.waitForTimeout(300)}
    await p.waitForTimeout(250)
  }
  await p.waitForTimeout(900)
  assert.equal(await p.locator('text=唱完一支森林小曲').count(),1)
})

test('an ice cream can be bagged by dragging the bag onto the finished sweet',async t=>{
  const p=await open(t)
  await visit(p,'mall',1);await game(p,'iceBuy')
  await p.locator('[data-town="base0"]').waitFor()
  const drag=async(source,target)=>{
    const from=await p.locator(source).boundingBox(),to=await p.locator(target).boundingBox()
    await p.mouse.move(from.x+from.width/2,from.y+from.height/2)
    await p.mouse.down()
    await p.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:10})
    await p.mouse.up()
    await p.waitForTimeout(250)
  }
  await drag('[data-town="base0"]','[data-drop="order"]')
  await drag('[data-town="top0"]','[data-drop="order"]')
  await drag('[data-town="wrap"]','[data-drop="order"]')
  await p.locator('text=冰淇淋买好啦').waitFor({timeout:8000})
})

test('a storybook swipe turns one page without a second synthetic click',async t=>{
  const p=await open(t)
  await visit(p,'home',0);await game(p,'read')
  await p.locator('.story-stage').waitFor()
  await button(p,'下一页').tap()
  await p.locator('.story-opt').first().tap()
  assert.match(await p.locator('.page-dots').getAttribute('aria-label'),/第3页/)
  const page=await p.locator('.storybook-page').boundingBox()
  await p.mouse.move(page.x+page.width*.78,page.y+page.height*.45)
  await p.mouse.down()
  await p.mouse.move(page.x+page.width*.2,page.y+page.height*.45,{steps:10})
  await p.mouse.up()
  await p.waitForTimeout(500)
  assert.match(await p.locator('.page-dots').getAttribute('aria-label'),/第4页/)
  assert.equal(await p.evaluate(()=>!!document.querySelector('dialog[open]')?.contains(document.activeElement)),true)
})

test('cancelling a craft drag removes the ghost and every drop highlight',async t=>{
  const p=await open(t)
  await visit(p,'bisha',0);await game(p,'petalPrint')
  const source=p.locator('.town-tray [data-town="0"]'),target=p.locator('.art-slot').first()
  const from=await source.boundingBox(),to=await target.boundingBox()
  await p.mouse.move(from.x+from.width/2,from.y+from.height/2)
  await p.mouse.down()
  await p.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:8})
  assert.ok(await target.evaluate(el=>el.classList.contains('drop-hot')))
  await p.evaluate(()=>window.dispatchEvent(new PointerEvent('pointercancel')))
  await p.mouse.up()
  assert.equal(await p.locator('.drag-ghost,.drop-hot,.drop-ready,.dragging-source').count(),0)
})

test('craft play moves keyboard focus to the next suggested position',async t=>{
  const p=await open(t)
  await visit(p,'bisha',0);await game(p,'petalPrint')
  await p.locator('.town-tray [data-town="0"]').focus()
  await p.keyboard.press('Enter')
  assert.equal(await p.evaluate(()=>document.activeElement?.dataset.town),'slot0')
  await p.keyboard.press('Enter')
  assert.equal(await p.evaluate(()=>document.activeElement?.dataset.town),'slot1')
})

test('storybook tabs support arrow keys and activation',async t=>{
  const p=await open(t)
  await visit(p,'home',0);await game(p,'read')
  const first=p.locator('.story-tab').first()
  await first.focus()
  await p.keyboard.press('ArrowRight')
  assert.equal(await p.evaluate(()=>document.activeElement?.getAttribute('aria-label')),'寻找小月亮')
  await p.keyboard.press('Enter')
  assert.equal(await p.locator('.story-tab[aria-selected="true"]').getAttribute('aria-label'),'寻找小月亮')
  await p.keyboard.press('Home')
  assert.equal(await p.evaluate(()=>document.activeElement?.getAttribute('aria-label')),'小熊等雨停')
})

test('game controls press, rebound and emit a success burst when motion is allowed',async t=>{
  const ctx=await browser.newContext({hasTouch:true,locale:'zh-CN',reducedMotion:'no-preference',viewport:{width:1100,height:820}})
  t.after(()=>ctx.close())
  const p=await ctx.newPage();p.setDefaultTimeout(20000)
  await p.goto(site,{waitUntil:'domcontentloaded'})
  await button(p,'用这张地图').tap();await button(p,'出发').tap()
  await visit(p,'home',0);await game(p,'read')
  const tab=p.locator('.story-tab').first()
  const box=await tab.boundingBox()
  await p.mouse.move(box.x+box.width/2,box.y+box.height/2)
  await p.mouse.down()
  assert.ok(await tab.evaluate(el=>el.getAnimations().length>0))
  await p.mouse.up()
  await p.waitForTimeout(60)
  assert.ok(await p.locator('.tactile-burst').count()>0)
  assert.ok(await tab.evaluate(el=>el.getAnimations().length>0))
})

test('reduced motion suppresses the new press and burst feedback',async t=>{
  const p=await open(t)
  await visit(p,'home',0);await game(p,'read')
  const tab=p.locator('.story-tab').first()
  const box=await tab.boundingBox()
  await p.mouse.move(box.x+box.width/2,box.y+box.height/2)
  await p.mouse.down()
  assert.equal(await tab.evaluate(el=>el.getAnimations().length),0)
  await p.mouse.up()
  await p.waitForTimeout(60)
  assert.equal(await p.locator('.tactile-burst').count(),0)
})
