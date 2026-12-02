import { before, after, test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

let server, browser, site=process.env.GAME_TEST_URL
const places=['home','school','grand','mall','market']
const rooms={home:['客厅','卧室'],school:['教室','活动室'],grand:['厨房','餐厅'],mall:['轮滑馆','甜品店'],market:['生鲜大厅','糖果玩具屋']}
const oldKey='tutu-neighborhood.atlas.1'
before(async()=>{
  if(!site){
    server=await preview({build:{outDir:'dist-pages'},preview:{host:'127.0.0.1',port:0,open:false}})
    site='http://127.0.0.1:'+server.httpServer.address().port+'/'
  }
  browser=await chromium.launch({channel:process.env.PW_CHANNEL || undefined,args:['--enable-unsafe-swiftshader']})
})
after(async()=>{await browser?.close();if(server)await server.close()})
async function game(t,options={},life={},seed=true){
  const ctx=await browser.newContext({hasTouch:true,locale:'zh-CN',reducedMotion:'reduce',viewport:{width:1000,height:800},...options})
  t.after(()=>ctx.close())
  if(seed)await ctx.addInitScript(({key,places,life,path})=>{
    if(window!==top || location.pathname!==path || localStorage.getItem(key))return
    const pins=Object.fromEntries(places.map(id=>[id,{point:[195,180],confirmed:true}]))
    localStorage.setItem(key,JSON.stringify({version:1,last:'demo',maps:{demo:pins},sound:false,life:{diary:[],bag:{},...life}}))
  },{key:oldKey,places,life,path:new URL(site).pathname})
  return ctx
}
function button(p,name){return p.getByRole('button',{name,exact:true})}
const tap=(p,name)=>button(p,name).tap()
async function page(ctx){const p=await ctx.newPage();p.setDefaultTimeout(18000);await p.goto(site,{waitUntil:'domcontentloaded'});return p}
async function room(p,id,part=0){await p.locator('.play-book[data-theme="'+id+'"] #room-surface[data-part="'+part+'"] canvas[aria-label]').waitFor()}
async function enter(p,id){await p.locator('[data-action=go][data-place='+id+']').tap();await room(p,id)}
async function setRoom(p,id,part){await tap(p,'去'+rooms[id][part]);await room(p,id,part)}
async function start(p){await tap(p,'出发')}
async function life(p){return p.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('tutu-neighborhood.progress')
  req.onsuccess=()=>{const db=req.result,read=db.transaction('game').objectStore('game').get('slot')
    read.onsuccess=()=>{db.close();resolve(read.result.save.life)};read.onerror=()=>reject(read.error)}
}))}
async function draw(p,brush){await tap(p,'画画');await tap(p,brush);await p.locator('dialog[open] .paint-paper').tap();await tap(p,'装进书包')}

test('an old tab starting and two simultaneously active children retain their saved work',async t=>{
  const ctx=await game(t),a=await page(ctx),b=await page(ctx)
  await button(b,'出发').waitFor();await a.bringToFront();await start(a);await enter(a,'school');await draw(a,'星星印章')
  await b.bringToFront();await start(b);await tap(b,'书包');await button(b,'看第1张画').waitFor();await tap(b,'关闭弹窗')
  await enter(b,'school');await tap(b,'画画');await tap(b,'星星印章');await b.locator('.paint-paper').tap()
  await a.bringToFront();await tap(a,'画画');await tap(a,'小花印章');await a.locator('.paint-paper').tap()
  await Promise.all([tap(a,'装进书包'),tap(b,'装进书包')])
  await Promise.all([a,b].map(p=>p.locator('dialog[open]').waitFor({state:'hidden'})));await a.bringToFront()
  await a.reload();await start(a);await tap(a,'书包')
  assert.equal(await a.locator('[data-action=view-drawing]').count(),3)
  assert.equal((await life(a)).bag.drawing,3)
})

test('sketches and blocks survive closing and refreshing; a finished picture is packed once',async t=>{
  const p=await page(await game(t));await start(p);await enter(p,'school');await tap(p,'画画')
  await tap(p,'星星印章');await p.locator('.paint-paper').tap();await tap(p,'收起来')
  await p.reload();await start(p);await enter(p,'school');await tap(p,'画画')
  assert.equal(await p.locator('.paint-paper g').first().evaluate(g=>g.childElementCount),1)
  await tap(p,'装进书包');await tap(p,'画画');assert.equal(await button(p,'装进书包').isDisabled(),true)
  await tap(p,'收起来');await tap(p,'上街');await enter(p,'home');await tap(p,'搭积木')
  await p.locator('[data-studio=arch]').tap();await p.locator('[data-studio=cell16]').tap();await tap(p,'收起来')
  await p.reload();await start(p);await enter(p,'home');await tap(p,'搭积木')
  assert.match(await p.locator('[data-studio=cell16]').getAttribute('aria-label'),/拱门/)
  assert.equal((await life(p)).bag.drawing,1)
})

test('gift album preserves actual photos and drawings, including a prior version fridge',async t=>{
  const old=[{brush:'pen',color:0,points:[1,321]}]
  const p=await page(await game(t,{}, {fridge:true,pinned:old}));await start(p);await enter(p,'school')
  for(const brush of ['小花印章','星星印章'])await draw(p,brush)
  for(const label of ['小花贴花','星星贴花']){
    await tap(p,'拍照片');await tap(p,label);await tap(p,'拍一张');await tap(p,'装照片')
  }
  await p.locator('dialog[open]').waitFor({state:'hidden'})
  const bag=await life(p);assert.equal(bag.photos.length,2);assert.ok(bag.photos[0]!==bag.photos[1])
  await tap(p,'上街');await enter(p,'grand');await setRoom(p,'grand',1);await tap(p,'贴画和照片')
  for(const [i,name] of ['送第1张画','送第1张画','送第1张照片','送第1张照片'].entries()){
    if(i)await tap(p,'再送一张')
    await tap(p,name);await p.getByText('贴好啦！',{exact:true}).waitFor()
  }
  await p.reload();await start(p);await enter(p,'grand');await setRoom(p,'grand',1);await tap(p,'贴画和照片');await tap(p,'翻相册')
  const checkPhoto=async index=>{const art=await p.locator('.album-page img').getAttribute('src');assert.ok(art===bag.photos[index],JSON.stringify({wanted:index,matched:bag.photos.indexOf(art),page:await p.locator('.studio-actions').innerText(),album:(await life(p)).album.map(g=>g.kind)}))}
  await checkPhoto(1);await tap(p,'上一张');await checkPhoto(0)
  await tap(p,'上一张');assert.ok(await p.locator('.album-page svg').count())
  const saved=await life(p)
  assert.deepEqual(saved.album.map(g=>g.art),[old,...bag.drawings,...bag.photos])
  assert.equal(saved.photos.length,0);assert.equal(saved.bag.drawing,0)
})

test('all ten rooms use the wide landscape column; the portrait layout still fits',async t=>{
  const p=await page(await game(t,{viewport:{width:844,height:390}}));await start(p)
  for(const id of places){
    await enter(p,id)
    for(const part of [0,1]){
      if(part)await setRoom(p,id,1)
      const canvas=await p.locator('#room-surface canvas').boundingBox()
      const menu=await p.locator('.room-menu').boundingBox()
      assert.ok(canvas.width>360 && canvas.height>170 && canvas.width>menu.width && canvas.x<menu.x,JSON.stringify({id,canvas,menu}))
    }
    await tap(p,'上街')
  }
  await enter(p,'home');await p.setViewportSize({width:390,height:844})
  await p.waitForFunction(()=>{const rect=document.querySelector('#room-surface canvas').getBoundingClientRect();return rect.width>=350 && rect.right<=390},null,{timeout:3500})
})

test('a full bag does not award an ice cream; a purchased ice cream has the correct diary entry',async t=>{
  const p=await page(await game(t,{}, {bag:{sundae:99}}));await start(p);await enter(p,'mall');await setRoom(p,'mall',1)
  await tap(p,'买冰淇淋');await p.locator('#reward').getByText('书包装满啦',{exact:true}).waitFor()
  assert.equal((await life(p)).diary.length,0)
  await tap(p,'上街');await enter(p,'home');await tap(p,'书包');await tap(p,'吃冰淇淋')
  await tap(p,'上街');await enter(p,'mall');await setRoom(p,'mall',1);await tap(p,'买冰淇淋')
  await p.locator('#reward').getByText('冰淇淋买好啦',{exact:true}).waitFor()
  await tap(p,'上街');await enter(p,'home');await tap(p,'书包');await tap(p,'吃冰淇淋')
  await tap(p,'贴纸');await p.locator('[aria-label="坐在家里吃了冰淇淋"]').first().waitFor()
})

test('wardrobe can retry a missed handshake and the classroom inherits mute on every poem',async t=>{
  const ctx=await game(t);let attempts=0
  await ctx.route('https://shelllayer.github.io/petal-princess-wardrobe/**',async route=>{
    if(++attempts===1)return route.abort()
    await route.fulfill({contentType:'text/html',body:'<script>onmessage=e=>{if(e.data.type==="tutu:open-wardrobe")parent.postMessage({type:"tutu:visit-ready"},e.origin)}</script>'})
  })
  await ctx.route('https://shelllayer.github.io/gushi-toybox/**',route=>route.fulfill({contentType:'text/html',body:'<script>onmessage=e=>parent.postMessage({type:"tutu:visit-ready"},e.origin)</script>'}))
  const p=await page(ctx);await start(p);await enter(p,'home');await setRoom(p,'home',1);await tap(p,'家庭衣柜')
  await tap(p,'再试一次');await p.waitForFunction(()=>!document.querySelector('.wear-here')?.disabled)
  await tap(p,'取消试穿');await room(p,'home',1);await tap(p,'上街');await enter(p,'school');await tap(p,'背古诗')
  for(const [poem,id] of [['咏鹅','yonge'],['春晓','chunxiao'],['江南','jiangnan']]){
    await tap(p,poem)
    await p.locator('.visit-status').waitFor({state:'hidden'})
    const url=new URL(await p.locator('iframe').getAttribute('src'))
    assert.equal(url.searchParams.get('poem'),id);assert.equal(url.searchParams.get('sound'),'off')
  }
})

test('configured map selects a search result and a map click, saves five pins and follows a walking route',async t=>{
  const ctx=await game(t,{}, {},false)
  await ctx.addInitScript(()=>{if(top===window)localStorage.setItem('tutu-neighborhood.map-service.1','https://map.test')})
  await ctx.route('https://map.test/api/map-config',r=>r.fulfill({json:{app:'tutu-neighborhood',key:'testkeyforuitestonly'}}))
  await ctx.route('https://webapi.amap.com/maps?**',r=>r.fulfill({contentType:'application/javascript',body:`
    const pos=([x,y])=>({getLng:()=>x,getLat:()=>y});
    class TestMap {
      constructor(el){this.el=el;el.innerHTML='<button id="test-map-click">测试地图上的点</button>'}
      on(ev,cb){if(ev==='complete')setTimeout(cb,10);if(ev==='click')this.el.querySelector('button').onclick=()=>cb({lnglat:pos([113.632,34.752])})}
      setZoomAndCenter(){} setCity(s){window.testCity=s} setCenter(){} setFitView(){} destroy(){}
      getBounds(){return {contains:()=>true}}
    }
    class Marker{on(){} setMap(){} setPosition(){}}
    class PlaceSearch{search(word,cb){const i=Number(word.slice(-1));cb('complete',{poiList:{pois:[{name:word,adname:'中原区',location:pos([113.63+i*0.0003,34.751])}]}})}}
    class Walking{search(start,end,cb){window.testRoute=[start,end];cb('complete',{routes:[{steps:[{path:[pos(start),pos(end)]}]}]})}}
    window.AMap={Map:TestMap,PlaceSearch,Walking,Marker,Polyline:Marker,Pixel:class{}};
    window.tutuMapReady();
  `}))
  const p=await page(ctx)
  await p.locator('#test-map-click').waitFor()
  await p.getByRole('textbox',{name:'搜索地图地点'}).fill('郑州');await tap(p,'移到所填城市')
  assert.equal(await p.evaluate(()=>window.testCity),'郑州')
  for(const [i] of places.entries()){
    if(i===4)await p.locator('#test-map-click').click()
    else{
      await p.getByRole('textbox',{name:'搜索地图地点'}).fill('公共入口'+i);await tap(p,'找地点')
      await p.locator('#search-results [data-index]').first().tap()
    }
    await p.locator('[data-action=confirm]').tap()
  }
  await start(p);await p.locator('[data-action=go][data-place=school]').tap();await room(p,'school')
  const route=await p.evaluate(()=>window.testRoute)
  assert.deepEqual(route[0],[113.63,34.751]);assert.ok(Math.abs(route[1][0]-113.6303)<1e-8)
})

test('official map coordinates can confirm all five entrances and start without a JS key',async t=>{
  const ctx=await game(t,{}, {}, false)
  await ctx.route('**/*map-config',r=>r.fulfill({json:{app:'tutu-neighborhood',key:null}}))
  await ctx.route('https://www.amap.com/ssr/embed/**',r=>r.fulfill({contentType:'text/html',body:'<title>地图预览</title>'}))
  const p=await page(ctx)
  const field=p.getByRole('textbox',{name:'高德经纬度'})
  await field.waitFor()
  assert.equal(await p.getByRole('link',{name:/去高德选点/}).getAttribute('href'),'https://amap.com/ssr/coordinate-picker')
  await field.fill('abc');await tap(p,'预览入口');assert.match(await p.locator('#coordinate-note').innerText(),/经度和纬度/)
  for(const [i,id] of places.entries()){
    const point=(113.63+i*0.002).toFixed(6)+',34.751000'
    await field.fill(point);await tap(p,'预览入口')
    assert.equal(new URL(await p.locator('.official-map').getAttribute('src')).searchParams.get('lng'),String(Number(point.split(',')[0])))
    await p.locator('[data-action=confirm]').tap()
  }
  await start(p);await p.locator('[data-action=go][data-place=school]').tap()
  await tap(p,'和家人一起坐车去');await room(p,'school')
  await p.reload();await start(p);await p.locator('[data-action=go][data-place=home]').tap();await room(p,'home')
})
