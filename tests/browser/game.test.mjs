import { before, after, test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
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

test('WebKit opens and confirms the bedroom wardrobe when both Pages games share an origin',
  {skip:!existsSync(webkit.executablePath()) && 'Install Playwright WebKit to run the same-origin check'},async t=>{
    const mobile=await webkit.launch()
    t.after(()=>mobile.close())
    const ctx=await mobile.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844}})
    const root='https://shelllayer.github.io/tutu-neighborhood/'
    await ctx.route(root+'**',async route=>{
      const file=route.request().url().slice(root.length)
      await route.fulfill({response:await route.fetch({url:new URL(file,site).href})})
    })
    await ctx.route('https://shelllayer.github.io/petal-princess-wardrobe/**',route=>route.fulfill({
      contentType:'text/html',body:`<script>
        onmessage=event=>{
          if(event.source!==parent || event.origin!==location.origin)return
          if(event.data.type==='tutu:open-wardrobe')parent.postMessage({type:'tutu:visit-ready'},event.origin)
          if(event.data.type==='tutu:wear-here'){
            const portrait=document.createElement('canvas').toDataURL('image/png')
            parent.postMessage({type:'tutu:wear-outfit',portrait,stay:true},event.origin)
          }
        }
      </script>`
    }))
    const p=await ctx.newPage()
    p.setDefaultTimeout(15000)
    await p.goto(root)
    await tap(p,'用这张地图');await start(p);await enter(p,'home');await setRoom(p,'home',1)
    await tap(p,'家庭衣柜');await tap(p,'穿这套')
    await p.locator('dialog.visiting-game').waitFor({state:'detached'})
    await room(p,'home',1)
    assert.match(await p.evaluate(()=>JSON.parse(localStorage.getItem('tutu-neighborhood.outfit.2')).portrait),/^data:image\/png;base64,/)
  })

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
  await tap(p,'上街');await enter(p,'home');await tap(p,'书包');await tap(p,'吃冰淇淋');for(const key of ['bite0','bite1','bite2','done'])await p.locator('[data-town='+key+']').tap()
  await tap(p,'上街');await enter(p,'mall');await setRoom(p,'mall',1);await tap(p,'买冰淇淋')
  for(const key of ['base0','top1','wrap','done'])await p.locator('[data-town='+key+']').tap()
  await p.locator('#reward').getByText('冰淇淋买好啦',{exact:true}).waitFor()
  assert.deepEqual((await life(p)).iceCreams,[{base:'cone',scoops:['chocoScoop']}])
  await tap(p,'上街');await enter(p,'home');await tap(p,'书包');await tap(p,'吃冰淇淋');for(const key of ['bite0','bite1','bite2','done'])await p.locator('[data-town='+key+']').tap()
  await tap(p,'贴纸');await p.locator('[aria-label="坐在家里吃了冰淇淋"]').first().waitFor()
})

test('wardrobe can retry a missed handshake and the classroom inherits mute on every poem',async t=>{
  const ctx=await game(t);let attempts=0
  await ctx.route('https://shelllayer.github.io/petal-princess-wardrobe/**',async route=>{
    // The bedroom preloads the wardrobe, so the first two loads are the
    // preload and the automatic retry when the wardrobe actually opens.
    if(++attempts<=2)return route.abort()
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

async function atlasPoint(p,point){
  const svg=p.locator('#atlas-svg')
  await svg.evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}))
  return svg.evaluate((node,[x,y])=>{
    const screen=new DOMPoint(x,y).matrixTransform(node.getScreenCTM())
    return {x:screen.x,y:screen.y}
  },point)
}
async function tapAt(p,point){
  const at=await atlasPoint(p,point)
  await p.touchscreen.tap(at.x,at.y)
}
async function dragTouch(p,from,to){
  const start=await atlasPoint(p,from),end=await atlasPoint(p,to)
  const session=await p.context().newCDPSession(p)
  try{
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]})
    for(let i=1;i<=5;i++)await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{
      x:start.x+(end.x-start.x)*i/5,y:start.y+(end.y-start.y)*i/5
    }]})
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }finally{await session.detach()}
}
function atPin(p,id){
  return p.locator('#map-pins [data-pin='+id+']').evaluate(node=>{
    const {e,f}=node.transform.baseVal.getItem(0).matrix
    return [e,f]
  })
}
function closePoint(a,b){assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<4,JSON.stringify({actual:a,wanted:b}))}
async function editMap(p){await tap(p,'家长');await tap(p,'调整手绘地图')}

test('touch editing moves buildings and streets, routes to the new doors and shares the same layout',async t=>{
  const ctx=await game(t,{viewport:{width:844,height:390}}, {},false)
  const mapRequests=[]
  ctx.on('request',r=>{if(/amap\.com|map-config|_AMapService/.test(r.url()))mapRequests.push(r.url())})
  const p=await page(ctx)
  await button(p,'用这张地图').waitFor()
  await dragTouch(p,[195,164],[344,274])
  const home=await atPin(p,'home');closePoint(home,[344,290])
  await tap(p,'设置幼儿园')
  await p.locator('#side [data-place=school][aria-pressed=true]').waitFor()
  await tapAt(p,[560,350])
  const school=await atPin(p,'school');closePoint(school,[560,350])
  await tap(p,'调道路')
  assert.equal(await p.locator('#junction-handles [data-corner]').count(),9)
  await dragTouch(p,[476,294],[517,325])
  const readCorner=()=>p.locator('#junction-handles [data-corner="7"]').evaluate(node=>{
    const m=node.transform.baseVal.getItem(0).matrix;return [m.e,m.f]
  })
  const junction=await readCorner();closePoint(junction,[517,325])
  await tap(p,'用这张地图');await button(p,'出发').waitFor()
  await p.reload();await start(p)
  assert.equal(await p.locator('#junction-handles [data-corner]').count(),0)
  assert.deepEqual(await atPin(p,'home'),home);assert.deepEqual(await atPin(p,'school'),school)
  const actor=()=>p.locator('#map-child').evaluate(e=>{const m=e.transform.baseVal.getItem(0).matrix;return [m.e,m.f]})
  closePoint(await actor(),home)
  await p.keyboard.down('ArrowDown')
  try{await p.waitForFunction(y=>document.querySelector('#map-child').transform.baseVal.getItem(0).matrix.f>y+4,home[1],{timeout:5000})}
  finally{await p.keyboard.up('ArrowDown')}
  await p.locator('#map-pins [data-pin=school] text').tap()
  const path=await p.locator('#game-trail polyline').getAttribute('points')
  const stops=path.trim().split(/\s+/).map(s=>s.split(',').map(Number))
  assert.ok(stops.some(q=>Math.hypot(q[0]-junction[0],q[1]-junction[1])<1),path)
  closePoint(stops.at(-1),school)
  await room(p,'school');await tap(p,'上街');closePoint(await actor(),school)
  await tap(p,'家长');await tap(p,'家庭入口');await tap(p,'生成家庭链接')
  const link=await p.locator('#family-link').inputValue();assert.match(link,/#tutu-family=2\/demo\//)
  const other=await game(t,{}, {},false), guest=await other.newPage()
  await guest.goto(link);await tap(guest,'使用这五个入口');await start(guest)
  assert.deepEqual(await atPin(guest,'school'),school)
  assert.ok(await guest.locator('#street-lines path').evaluateAll((paths,point)=>paths.some(path=>path.getAttribute('d')?.startsWith('M'+point.join(' ')+'L')),junction))
  assert.deepEqual(mapRequests,[])
})

test('cancel and two parent editors preserve earlier artwork, blocks and independent moves',async t=>{
  const marks=[{brush:'star',color:2,points:[143]}],board=Array(20).fill('');board[16]='arch'
  const ctx=await game(t,{}, {bag:{drawing:1},drawings:[marks],pinned:marks,fridge:true,board})
  const a=await page(ctx),b=await page(ctx)
  await editMap(a);await tap(a,'设置兔兔的家');await tapAt(a,[165,230]);await tap(a,'取消调整')
  await editMap(a);assert.deepEqual(await atPin(a,'home'),[195,180])
  await tap(a,'设置兔兔的家');await tapAt(a,[280,230])
  const home=await atPin(a,'home')
  await editMap(b);await tap(b,'设置商场');await tapAt(b,[590,420]);const mall=await atPin(b,'mall')
  await tap(a,'保存地图');await button(a,'出发').waitFor();await b.bringToFront()
  await tap(b,'保存地图');await button(b,'出发').waitFor()
  await b.reload();await start(b)
  assert.deepEqual(await atPin(b,'home'),home);assert.deepEqual(await atPin(b,'mall'),mall)
  await tap(b,'书包');await tap(b,'看第1张画');await b.locator('dialog .bag-paper path').waitFor()
  const saved=await life(b)
  assert.deepEqual(saved.drawings,[marks]);assert.deepEqual(saved.album,[{kind:'drawing',art:marks}]);assert.deepEqual(saved.board,board)
})

test('phone street signs, destination cards and room controls stay legible after rotation',async t=>{
  const ctx=await game(t,{viewport:{width:390,height:844}}, {},false)
  const p=await page(ctx)
  // Wait for ResizeObserver to rebuild all the signs, including when rotating to a wider screen.
  const checkSigns=()=>p.waitForFunction(()=>{
    const labels=[...document.querySelectorAll('.landmark-sign text')]
    return labels.length===19 && labels.every(node=>{
      const scale=node.getScreenCTM().a
      return Math.abs(scale-1)<.01 && parseFloat(getComputedStyle(node).fontSize)*scale>=15.8
    })
  })
  for(const width of [360,390]){
    await p.setViewportSize({width,height:844})
    await p.waitForFunction(()=>window.innerWidth===document.body.scrollWidth)
    await checkSigns()
  }
  await tap(p,'用这张地图');await start(p)
  const size=async(sel)=>p.locator(sel).first().evaluate(node=>({w:node.getBoundingClientRect().width,font:parseFloat(getComputedStyle(node).fontSize)}))
  assert.ok((await size('[data-action=go] b')).font>=17)
  assert.ok((await size('[data-action=go] svg')).w>=48)
  await p.setViewportSize({width:844,height:390})
  await checkSigns();await enter(p,'home')
  assert.ok((await size('.room-tab img')).w>=40);assert.ok((await size('.room-tab span')).font>=16)
  assert.ok((await size('[data-action=play] svg')).w>=44);assert.ok((await size('[data-action=play] b')).font>=16)
})

test('real Mandarin clips play from Pages paths, replay and respect muted navigation',async t=>{
  const ctx=await game(t)
  await ctx.addInitScript(()=>{
    const Native=window.Audio
    window.heard=[]
    window.Audio=class extends Native{
      constructor(...args){
        super(...args)
        this.addEventListener('playing',()=>{if(this.currentSrc.includes('/voice/'))window.heard.push(new URL(this.currentSrc).pathname)})
      }
    }
  })
  const p=await page(ctx);await start(p)
  await tap(p,'开启声音')
  await p.waitForFunction(()=>window.heard.length===1)
  await tap(p,'再听一遍')
  await p.waitForFunction(()=>window.heard.length===2)
  const clip=new URL('voice/world.mp3',site).pathname
  assert.deepEqual(await p.evaluate(()=>window.heard),[clip,clip])
  await tap(p,'关闭声音');await enter(p,'home')
  assert.deepEqual(await p.evaluate(()=>window.heard),[clip,clip])
  await tap(p,'开启声音');await p.waitForFunction(()=>window.heard.length===3)
  assert.match(await p.evaluate(()=>window.heard.at(-1)),/\/voice\/home(?:0)?\.mp3$/)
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
  await tap(p,'地图选项');await tap(p,'使用高德地图')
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
  await tap(p,'地图选项');await tap(p,'使用高德地图')
  const field=p.getByRole('textbox',{name:'高德经纬度'})
  await field.waitFor()
  assert.equal(await p.getByRole('link',{name:/去高德选点/}).getAttribute('href'),'https://amap.com/ssr/coordinate-picker')
  await field.fill('abc');await tap(p,'预览入口');assert.match(await p.locator('#coordinate-note').innerText(),/经度和纬度/)
  for(const [i] of places.entries()){
    const point=(113.63+i*0.002).toFixed(6)+',34.751000'
    await field.fill(point);await tap(p,'预览入口')
    assert.equal(new URL(await p.locator('.official-map').getAttribute('src')).searchParams.get('lng'),String(Number(point.split(',')[0])))
    await p.locator('[data-action=confirm]').tap()
  }
  await start(p);await p.locator('[data-action=go][data-place=school]').tap()
  await tap(p,'和家人一起坐车去');await room(p,'school')
  await p.reload();await start(p);await p.locator('[data-action=go][data-place=home]').tap();await room(p,'home')
})
