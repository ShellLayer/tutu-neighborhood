import {after, before, test} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {preview} from 'vite'

const counts={home:7,school:7,grand:4,mall:4,market:4,supermarket:2,hospital:4,restaurant:2,plaza:3,bisha:2,ersha:2,kidspark:2,stadium:2,woods:2,botanic:2,ocean:2,museum:2,theater:2,gallery:2}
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
const town=(p,id)=>p.locator('dialog[open] [data-town="'+id+'"]').tap()
const studio=(p,id)=>p.locator('dialog[open] [data-studio="'+id+'"]').tap()
const room=(p,id,part)=>p.locator('.play-book[data-theme="'+id+'"] #room-surface[data-part="'+part+'"] canvas[aria-label]').waitFor()
async function open(t,viewport={width:390,height:844}){
  const ctx=await browser.newContext({hasTouch:true,locale:'zh-CN',reducedMotion:'reduce',viewport})
  t.after(()=>ctx.close())
  const p=await ctx.newPage();p.setDefaultTimeout(20000)
  await p.goto(site,{waitUntil:'domcontentloaded'})
  await button(p,'用这张地图').tap();await button(p,'出发').tap()
  return p
}
async function visit(p,id){
  if(await action(p,'return').count())await action(p,'return').tap()
  const door=p.locator('[data-action=go][data-place="'+id+'"]')
  await door.tap();await room(p,id,0)
}
async function select(p,id,part){
  if(await p.locator('#room-surface[data-part="'+part+'"]').count())return
  let tab=p.locator('.room-menu [data-part="'+part+'"]')
  if(!await tab.count()){
    await button(p,'选房间').tap()
    tab=p.locator('dialog[open] [data-part="'+part+'"]')
  }
  await tab.tap();await room(p,id,part)
}
function slot(p){
  return p.evaluate(()=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('tutu-neighborhood.progress')
    open.onsuccess=()=>{
      const db=open.result,read=db.transaction('game').objectStore('game').get('slot')
      read.onsuccess=()=>{db.close();resolve(read.result)};read.onerror=()=>reject(read.error)
    }
  }))
}
async function done(p){await town(p,'done');await p.locator('dialog[open]').waitFor({state:'hidden'})}
async function putOnTable(p,house,ingredient){
  await game(p,'cook');await town(p,ingredient);await town(p,'prep');await town(p,'pot');await town(p,'stir');await town(p,'next')
  await room(p,house,house==='home'?4:1)
  const cooked=(await slot(p)).save.life
  assert.equal(cooked.kitchens[house][ingredient],1)
  assert.equal(cooked.kitchens[house==='home'?'grand':'home'][ingredient],0)
  await game(p,'serve');await town(p,ingredient)
  for(const seat of [2,0,1])await town(p,'seat'+seat)
  await done(p)
  assert.equal((await slot(p)).save.life.kitchens[house][ingredient],0)
}
test('market and school vegetables reach the right kitchen and dinner table; unfinished cooking spends nothing',async t=>{
  const p=await open(t)
  await visit(p,'market');await game(p,'tomato');await studio(p,'add');await studio(p,'pack')
  await visit(p,'home');await select(p,'home',3)
  await game(p,'cook');await town(p,'tomato');await town(p,'prep');await button(p,'收起来').tap()
  assert.equal((await slot(p)).save.life.bag.tomato,1)
  await putOnTable(p,'home','tomato')
  await visit(p,'school');await select(p,'school',3);await game(p,'growGreens')
  for(const tile of [0,1,2]){await town(p,tile);await town(p,'apply')}
  await done(p)
  await visit(p,'grand');await putOnTable(p,'grand','greens')
  const {life}=(await slot(p)).save
  assert.deepEqual([life.bag.greens,life.bag.tomato],[0,0])
  assert.equal(life.meal,'青菜面')
  assert.equal(life.diary.filter(e=>e.sticker==='serve').length,2)
})
test('a bakery purchase can be served for breakfast, shared with grandpa or packed and eaten at the park',async t=>{
  const p=await open(t,{width:844,height:390})
  await visit(p,'home');await select(p,'home',3)
  await game(p,'packLunch');await town(p,'bakery');await room(p,'mall',1)
  for(const bread of ['roll','braid','toast']){
    await game(p,'bun');await studio(p,bread);await studio(p,'pack')
  }
  await visit(p,'home');await select(p,'home',4);await game(p,'breakfast')
  await town(p,'toast');await town(p,'with1');await town(p,'serve');await done(p)
  await visit(p,'grand');await select(p,'grand',2);await game(p,'shareBread')
  await town(p,'braid');await town(p,'with1');await town(p,'serve');await done(p)
  await visit(p,'home');await select(p,'home',3);await game(p,'packLunch')
  await town(p,'roll');await town(p,'with0');await town(p,'grapes');await town(p,'lid');await town(p,'next');await room(p,'plaza',0)
  const {life}=(await slot(p)).save
  assert.deepEqual([life.bag.bun,life.breads.length,life.bag.lunchbox],[0,0,1])
  assert.deepEqual(life.lunches,[{bread:'roll',drink:'water',fruit:'grapes'}])
  await game(p,'parkLunch');await town(p,'shade');await town(p,'mom');await town(p,'box0')
  await town(p,'fruit');await town(p,'plate1')
  assert.equal(await p.locator('[data-town=plate1] [data-item-art=grapes]').count(),1)
  await button(p,'收起来').tap()
  assert.equal((await slot(p)).save.life.bag.lunchbox,1)
  await game(p,'parkLunch');await town(p,'sun');await town(p,'bear');await town(p,'box0')
  for(const part of ['drink','fruit','bread']){
    await town(p,part);await town(p,'plate1');await town(p,'plate0')
  }
  for(const item of ['glassWater','grapes','roll'])assert.equal(await p.locator('.guest-plate [data-item-art='+item+']').count(),2)
  for(const who of ['plate0','plate1','plate1','plate0'])await town(p,who)
  await button(p,'好了').waitFor()
  await done(p)
  await p.reload();await button(p,'出发').tap()
  assert.equal((await slot(p)).save.life.bag.lunchbox,0)
  await visit(p,'plaza');await game(p,'parkLunch');await town(p,'home');await room(p,'home',3)
})
test('all 57 rooms have backgrounds and two or more playable choices; park artwork keeps its chosen motifs',async t=>{
  const p=await open(t,{width:844,height:390})
  const backgrounds=new Map()
  p.on('response',response=>{
    const match=new URL(response.url()).pathname.match(/\/rooms\/([a-z]+-\d+)\.webp$/)
    if(match&&response.ok())backgrounds.set(match[1],response.url())
  })
  for(const [id,count] of Object.entries(counts)){
    await visit(p,id)
    for(let i=0;i<count;i++){
      await select(p,id,i)
      assert.ok(await p.locator('button[data-action=play]:enabled').count()>=2,id+'/'+i)
      const key=id+'-'+i
      assert.ok(backgrounds.has(key),key)
      const width=await p.evaluate(async src=>{
        const backdrop=new Image()
        backdrop.src=src
        await backdrop.decode()
        return backdrop.naturalWidth
      },backgrounds.get(key))
      assert.ok(width>=850,key)
    }
  }
  await visit(p,'ersha');await select(p,'ersha',1);await game(p,'stampPrint')
  for(const [tile,slot] of [[2,4],[0,0],[1,3]]){await town(p,tile);await town(p,'slot'+slot)}
  await town(p,'keep')
  await done(p);await p.reload();await button(p,'出发').tap()
  await action(p,'diary').tap();await action(p,'crafts').tap();await action(p,'view-craft').tap()
  assert.match(await p.locator('dialog .crafted').getAttribute('aria-label'),/花朵纹、齿轮纹、叶脉纹/)
})
test('a previous IndexedDB slot keeps its family map, artwork, bread and generation on upgrade',async t=>{
  const p=await open(t)
  const oldArt=[{brush:'star',color:2,points:[321]}]
  await p.evaluate(art=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('tutu-neighborhood.progress')
    open.onsuccess=()=>{
      const db=open.result,tx=db.transaction('game','readwrite'),store=tx.objectStore('game'),read=store.get('slot')
      read.onsuccess=()=>{
        const slot=read.result,save=slot.save
        slot.generation='previous-version';slot.revision=17
        save.maps.demo.home={point:[288,166],confirmed:true}
        const oldIds=['home','school','grand','mall','market']
        for(const mode of ['demo','amap'])for(const id of Object.keys(save.maps[mode]))if(!oldIds.includes(id))delete save.maps[mode][id]
        delete save.life.crafts;delete save.life.lunches;delete save.life.kitchens;delete save.life.bag.lunchbox
        save.life.bag.bun=1;save.life.breads=[];save.life.bag.drawing=1;save.life.drawings=[art]
        save.life.album=[{kind:'drawing',art}];store.put(slot,'slot')
      }
      tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error)
    }
  }),oldArt)
  await p.reload();await button(p,'出发').tap()
  const migrated=await slot(p)
  assert.equal(migrated.generation,'previous-version')
  assert.deepEqual(migrated.save.maps.demo.home.point,[288,166])
  assert.ok(migrated.save.maps.demo.plaza.point)
  assert.deepEqual(migrated.save.life.drawings,[oldArt]);assert.deepEqual(migrated.save.life.album,[{kind:'drawing',art:oldArt}])
  await visit(p,'home');await select(p,'home',4);await game(p,'breakfast')
  await town(p,'roll');await town(p,'with0');await town(p,'serve');await done(p)
  assert.equal((await slot(p)).save.life.bag.bun,0)
})

async function checkCenters(p,selector){
  const targets=p.locator(selector)
  await targets.first().waitFor()
  const misses=await targets.evaluateAll(nodes=>nodes.filter(node=>{
    const frame=node.offsetParent.getBoundingClientRect()
    const box=node.getBoundingClientRect()
    const x=frame.x+node.offsetParent.clientLeft+node.offsetParent.clientWidth*parseFloat(node.style.left)/100
    const y=frame.y+node.offsetParent.clientTop+node.offsetParent.clientHeight*parseFloat(node.style.top)/100
    return Math.abs(box.x+box.width/2-x)>1||Math.abs(box.y+box.height/2-y)>1||
      document.elementFromPoint(x,y)?.closest('button')!==node
  }).map(node=>node.getAttribute('aria-label')))
  assert.deepEqual(misses,[])
}

test('route stops and hidden items are centered on their playable coordinates',async t=>{
  const p=await open(t,{width:1024,height:600})
  await visit(p,'ersha');await game(p,'roofShapes')
  await checkCenters(p,'.find-object')
  await button(p,'收起来').tap();await select(p,'ersha',1);await game(p,'gearTrail')
  await checkCenters(p,'.route-stop')
  for(const n of [1,2,0])await town(p,n)
  assert.equal(await p.locator('.route-stop.reached [data-item-art=gear]').count(),3)
  await done(p)
})

test('fish move to selected food, wrapped sweets keep their appearance, and a park craft keeps its chosen positions',async t=>{
  const p=await open(t,{width:1366,height:768})
  await visit(p,'market');await game(p,'fish')
  await checkCenters(p,'.feed-spot')
  const before=await p.locator('.swimmer').first().getAttribute('style')
  await town(p,'feed2')
  assert.notEqual(await p.locator('.swimmer').first().getAttribute('style'),before)
  await town(p,'feed0');await town(p,'keep');await done(p)
  await select(p,'market',1);await game(p,'lollipop')
  await town(p,'base2');await town(p,'top1');await town(p,'wrap');await done(p)
  await action(p,'bag').tap()
  assert.ok(await p.locator('.collect-card [data-item-art=greenPop]').isVisible())
  await action(p,'close').tap()
  await visit(p,'kidspark');await game(p,'sandCastle')
  for(const [piece,position] of [[0,5],[1,0],[2,1]]){await town(p,piece);await town(p,'slot'+position)}
  await town(p,'undo');await town(p,2);await town(p,'slot3');await town(p,'keep');await done(p)
  const {life}=(await slot(p)).save
  assert.deepEqual(life.crafts.at(-1).slots,[5,0,3])
  assert.deepEqual(life.candies,[{flavor:'greenPop',ribbon:1}])
  await p.reload();await button(p,'出发').tap();await action(p,'diary').tap();await action(p,'crafts').tap()
  assert.equal(await p.locator('.craft-card .crafted [data-item-art=sandGate]').count(),1)
})

test('existing Pages saves can picnic with an older lunch and a second undetailed box',async t=>{
  const p=await open(t,{width:1366,height:768})
  await p.evaluate(()=>new Promise((resolve,reject)=>{
    const request=indexedDB.open('tutu-neighborhood.progress')
    request.onsuccess=()=>{
      const db=request.result,tx=db.transaction('game','readwrite'),store=tx.objectStore('game'),read=store.get('slot')
      read.onsuccess=()=>{
        const save=read.result,life=save.save.life
        delete life.iceCreams;delete life.candies
        life.bag.lunchbox=2;life.lunches=[{bread:'braid',drink:'milk'}];store.put(save,'slot')
      }
      tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error)
    }
  }))
  await p.reload();await button(p,'出发').tap();await visit(p,'bisha');await game(p,'parkLunch')
  await town(p,'shade');await town(p,'grandma')
  assert.equal(await p.locator('.choose-bento').count(),2)
  await town(p,'box0')
  assert.equal(await p.locator('[data-town=fruit]').count(),0)
  for(const part of ['bread','drink']){await town(p,part);await town(p,'plate0');await town(p,'plate1')}
  assert.equal(await p.locator('.plate-food [data-item-art=braid]').count(),2)
  assert.equal(await p.locator('.plate-food [data-item-art=glassMilk]').count(),2)
  for(const target of ['plate1','plate0','plate0','plate1'])await town(p,target)
  await done(p)
  const {life}=(await slot(p)).save
  assert.deepEqual(life.lunches,[]);assert.equal(life.bag.lunchbox,1)
  assert.deepEqual(life.iceCreams,[]);assert.deepEqual(life.candies,[])
})

test('a moved park is reachable from the updated map; a child can follow the visible notes with sound off',async t=>{
  const p=await open(t,{width:844,height:390})
  await button(p,'关闭声音').tap()
  await action(p,'family').tap();await action(p,'edit-pins').tap()
  await button(p,'设置绿城广场').tap()
  const svg=p.locator('#atlas-svg')
  await svg.scrollIntoViewIfNeeded()
  const point=await svg.evaluate(n=>{const pos=new DOMPoint(548,315).matrixTransform(n.getScreenCTM());return {x:pos.x,y:pos.y}})
  await p.touchscreen.tap(point.x,point.y);await action(p,'save-layout').tap()
  await button(p,'出发').tap()
  const park=(await slot(p)).save.maps.demo.plaza.point
  assert.ok(Math.hypot(park[0]-548,park[1]-315)<4,JSON.stringify(park))
  await visit(p,'plaza');await game(p,'flyKite')
  for(let i=0;i<3;i++)await town(p,i)
  await done(p);await select(p,'plaza',1)
  await p.evaluate(()=>{
    window.heard=[];let previous
    new MutationObserver(()=>{
      const now=document.querySelector('.town-object strong')
      if(now&&now!==previous)window.heard.push(now.textContent)
      previous=now
    }).observe(document.querySelector('dialog'),{childList:true,subtree:true})
  })
  await game(p,'fountain')
  let previous=[]
  for(let length=1;length<=3;length++){
    await p.getByText('轮到兔兔啦',{exact:true}).waitFor()
    const notes=await p.evaluate(()=>window.heard.splice(0))
    assert.equal(notes.length,length);assert.deepEqual(notes.slice(0,-1),previous)
    for(const name of notes)await button(p,name).tap()
    previous=notes
  }
  await done(p)
  assert.ok((await slot(p)).save.life.diary.some(e=>e.sticker==='fountain'))
})

test('a child can pick an outing, a room and a kitchen activity on a small phone without scrolling',async t=>{
  const p=await open(t,{width:568,height:320})
  async function visibleControls(selector){
    for(const viewport of [{width:568,height:320},{width:360,height:640}]){
      await p.setViewportSize(viewport)
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
      const missing=await p.locator(selector).evaluateAll(nodes=>nodes.filter(node=>{
        const r=node.getBoundingClientRect()
        return !r.width||r.x<-.5||r.y<-.5||r.bottom>innerHeight+.5||r.right>innerWidth+.5
      }).map(node=>node.textContent))
      assert.deepEqual(missing,[],JSON.stringify(viewport))
    }
  }
  assert.equal(await p.locator('#map-pins [data-pin]').count(),19)
  await visibleControls('.story-nav button,.toy-dock button,.pocket-tools button')
  await visit(p,'home');await button(p,'选房间').tap()
  await visibleControls('dialog[open] button')
  await p.locator('dialog[open] [data-part="3"]').tap();await room(p,'home',3)
  await visibleControls('.room-menu button,.toy-dock button,.pocket-tools button')
  await game(p,'cook');await p.locator('.town-work').waitFor()
  await visibleControls('.town-work button')
})

test('pigeons land by the selected seeds, then fly away and can return',async t=>{
  const p=await open(t,{width:1366,height:768})
  await visit(p,'plaza');await game(p,'pigeons')
  for(const index of [4,1,0]){
    await town(p,'seed'+index)
    await p.locator('.flock.landing').waitFor({state:'hidden'})
    assert.equal(await p.locator('.flock.peck').count(),[4,1,0].indexOf(index)+1)
  }
  await town(p,'fly');await town(p,'again')
  assert.equal(await p.locator('.seed:enabled').count(),6)
  assert.equal((await slot(p)).save.life.diary.filter(e=>e.sticker==='pigeons').length,1)
})

test('every bag food works from the street, unfinished food stays and the toys remain reusable',async t=>{
  const p=await open(t,{width:1366,height:768})
  await p.evaluate(()=>new Promise((resolve,reject)=>{
    const request=indexedDB.open('tutu-neighborhood.progress')
    request.onsuccess=()=>{
      const db=request.result,tx=db.transaction('game','readwrite'),store=tx.objectStore('game'),read=store.get('slot')
      read.onsuccess=()=>{
        const record=read.result,life=record.save.life
        for(const item of Object.keys(life.bag))if(item!=='drawing')life.bag[item]=1
        life.breads=['braid'];life.candies=[{flavor:'orangePop',ribbon:2}]
        life.iceCreams=[{base:'cup',scoops:['vanillaScoop']}]
        life.lunches=[{bread:'toast',drink:'water'}]
        delete record.save.maps.demo.gallery
        store.put(record,'slot')
      }
      tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error)
    }
  }))
  await p.reload();await button(p,'出发').tap()
  assert.equal(await p.locator('[data-pin=gallery]').count(),1)
  async function unpack(id){
    await action(p,'bag').tap()
    await p.locator('button[data-item="'+id+'"]').tap()
  }
  await unpack('lollipop');await town(p,'taste');await action(p,'close').tap()
  assert.equal((await slot(p)).save.life.bag.lollipop,1)
  const play={
    lollipop:['taste','taste','taste','taste'],
    bun:['spread0','slice0','spread1','slice1','slice2','slice1','slice0','slice2'],
    sundae:['bite0','bite1','bite2'],
    fruitBasket:['fruit0','guest0','fruit2','guest1'],
    lunchbox:['sun','bear','box0','bread','plate0','plate1','drink','plate0','plate1','plate1','plate0','plate1','plate0'],
    tomato:['wash0','wash1','wash2','cook','serve','eat'],
    greens:['wash1','wash0','wash2','cook','serve','eat']
  }
  for(const [id,steps] of Object.entries(play)){
    await unpack(id)
    for(const step of steps)await town(p,step)
    await done(p)
    assert.equal((await slot(p)).save.life.bag[id],0,id)
  }
  const life=(await slot(p)).save.life
  for(const field of ['breads','candies','iceCreams','lunches'])assert.deepEqual(life[field],[])
  for(const toy of ['bear','bunnyPlush','pandaPlush','basket']){
    await unpack(toy)
    if(toy==='basket'){
      for(let i=0;i<3;i++)await p.locator('dialog[open] [data-suggest]').tap()
    }else{
      await town(p,'hat');await town(p,'hug');await town(p,'water')
    }
    await done(p);assert.equal((await slot(p)).save.life.bag[toy],1)
  }
})

test('two mixed colors keep their chosen positions after reloading the gallery',async t=>{
  const p=await open(t,{width:1366,height:768})
  await visit(p,'gallery');await select(p,'gallery',1);await game(p,'mixPaint')
  for(const key of ['color0','color1','mix','stamp4','color1','color2','mix','stamp0','doneArt'])await town(p,key)
  await done(p)
  await p.reload();await button(p,'出发').tap();await action(p,'diary').tap();await action(p,'crafts').tap()
  const stamps=p.locator('.craft-card [data-craft="mixPaint"] i')
  assert.deepEqual(await stamps.evaluateAll(nodes=>nodes.map(n=>[n.style.left,n.style.top,n.firstChild.style.color])),
    [['50%','65%','rgb(255, 150, 62)'],['22%','28%','rgb(89, 184, 119)']])
})

test('groceries enter the bag only after pickup, then become a dish for the whole family',async t=>{
  const p=await open(t,{width:1366,height:768})
  await visit(p,'supermarket')
  await game(p,'goShopping')
  for(const step of ['buy0','buy1','checkout','scan0','scan1','pay'])await town(p,step)
  await button(p,'收起来').tap()
  assert.equal((await slot(p)).save.life.bag.tomato,0)
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('tutu-neighborhood.fat-bunny.v1')||'{"coins":15}').coins),15)
  await game(p,'goShopping')
  for(const step of ['buy0','buy1','undo','buy2','checkout','scan1','scan0','pay','pack'])await town(p,step)
  await done(p)
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('tutu-neighborhood.fat-bunny.v1')).coins),9)
  const groceries=(await slot(p)).save.life
  assert.deepEqual([groceries.bag.tomato,groceries.bag.greens,groceries.bag.bun],[1,0,1])
  assert.deepEqual(groceries.breads,['roll'])
  await visit(p,'home');await select(p,'home',3);await game(p,'eggKitchen')
  for(const step of ['tomatoEgg','egg','mix','mix','mix','eggs','halfTomato','plate','next'])await town(p,step)
  await room(p,'home',4)
  const cooked=(await slot(p)).save.life
  assert.equal(cooked.bag.tomato,0);assert.equal(cooked.kitchens.home.tomatoEgg,1)
  await p.reload();await button(p,'出发').tap()
  await visit(p,'home');await select(p,'home',4);await game(p,'serve')
  await town(p,'tomatoEgg')
  assert.ok(await p.locator('.family-supper .tutu-portrait').isVisible())
  for(const seat of [1,2,0])await town(p,'seat'+seat)
  await done(p)
  assert.equal((await slot(p)).save.life.kitchens.home.tomatoEgg,0)
})

test('a wrapped rabbit comes to school, shared play and building preserve the toy and home blocks',async t=>{
  const p=await open(t,{width:1366,height:768})
  const oldBoard=(await slot(p)).save.life.board
  await visit(p,'mall');await select(p,'mall',3);await game(p,'toyShop')
  for(const step of ['buy0','wrap1','pay','pack'])await town(p,step)
  await done(p)
  await visit(p,'school');await select(p,'school',5);await game(p,'shareToys')
  await p.locator('dialog[open] [aria-label="书包里的小兔"]').waitFor({state:'visible'})
  await town(p,'pick1')
  for(const i of [1,2,0]){await town(p,'friend'+i);await town(p,'return')}
  await done(p)
  await game(p,'togetherBlocks')
  for(const step of ['block0','place0','block1','place1','block2','place1','undo','block2','place0','save'])await town(p,step)
  await done(p)
  const {life}=(await slot(p)).save
  assert.equal(life.bag.bunnyPlush,1);assert.deepEqual(life.board,oldBoard)
  assert.deepEqual(life.crafts.at(-1).slots,[3,4,0])
  assert.deepEqual(life.crafts.at(-1).picks,[0,1,2])
})

test('the saved outfit follows the child through both beds, the mirror, and a reload',async t=>{
  const p=await open(t,{width:1366,height:768})
  const look=await p.evaluate(()=>{
    const canvas=document.createElement('canvas')
    canvas.width=236;canvas.height=300
    const paint=canvas.getContext('2d')
    paint.fillStyle='#984455';paint.fillRect(90,65,56,135)
    const portrait=canvas.toDataURL('image/png')
    localStorage.setItem('tutu-neighborhood.outfit.2',JSON.stringify({portrait}))
    return portrait
  })
  await p.reload();await button(p,'出发').tap()
  const wearsLook=async()=>{
    const portrait=p.locator('dialog[open] .tutu-portrait image')
    assert.equal(await portrait.getAttribute('href'),look)
    const width=await p.waitForFunction(()=>{
      const image=document.querySelector('dialog[open] .tutu-portrait image')
      const box=image?.getBoundingClientRect()
      return box&&box.width>60?box.width:false
    }).then(result=>result.jsonValue())
    assert.ok(width>60)
  }
  await visit(p,'home');await select(p,'home',2);await game(p,'washFace')
  await town(p,'tool');await wearsLook()
  for(const id of ['wipe2','wipe1','wipe0','finishWash'])await town(p,id)
  await wearsLook();await done(p)
  for(const [place,part,activity,pick] of [['home',1,'bedtime','buddy1'],['school',2,'napTime','pillow2']]){
    if(place==='school')await visit(p,place)
    await select(p,place,part);await game(p,activity)
    for(const id of [pick,'cover1','tuck','dim'])await town(p,id)
    await wearsLook()
    for(const id of ['dream','star0','star2','star1','wake'])await town(p,id)
    await wearsLook();await done(p)
  }
  await p.reload();await button(p,'出发').tap()
  assert.equal(await p.locator('#map-child image').first().getAttribute('href'),look)
})

test('a school trip keeps the backpack and adult through arrival, pickup and homecoming',async t=>{
  const p=await open(t,{width:1366,height:768})
  const play=async(...steps)=>{for(const key of steps)await town(p,key)}
  await visit(p,'home')
  const before=(await slot(p)).save.life.bag
  await game(p,'schoolRun')
  await play('father','water','book','lunch','badge2','boots','walk','hold')
  assert.ok(await p.locator('[data-town=foot0]').isDisabled())
  await play('foot0','foot1','foot2','next')
  await p.locator('#map-child[data-companion=father]').waitFor()
  await room(p,'school',6)
  await play('teacher','wave','hook0')
  assert.ok(await p.locator('[data-town=hook2]').isVisible())
  await play('hook2')
  await p.locator('[data-town=next]').waitFor()
  assert.equal(await p.locator('.arrival-shelf>*').count(),5)
  const trip=(await slot(p)).save.life.schoolTrip
  assert.equal(trip.stage,'school')
  assert.deepEqual(trip.packed,['water','book','lunch'])
  assert.equal(trip.spare,'boots')
  await town(p,'next');await room(p,'school',0)
  await game(p,'schoolPickup')
  await play('grandma','ball','pack1','pack2','grandpa')
  assert.ok(await p.locator('[data-town=grandma]').isVisible())
  await play('grandma','wave','bus','fare','seat1','buckle','leaveBus')
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('tutu-neighborhood.fat-bunny.v1')).coins),13)
  await p.locator('[data-town=next]').waitFor()
  assert.equal((await slot(p)).save.life.schoolTrip.stage,'inbound')
  await p.reload();await button(p,'出发').tap()
  await p.locator('[data-action=go][data-place=home]').tap()
  await room(p,'home',6)
  await play('hang','show')
  assert.equal(await p.locator('.memory-frame img[src$="playBall.webp"]').count(),1)
  await play('hug');await done(p)
  const life=(await slot(p)).save.life
  assert.equal(life.schoolTrip,null)
  assert.deepEqual(life.bag,before)
  assert.ok(life.diary.some(item=>item.title.includes('奶奶')&&item.title.includes('传皮球')))
})

test('the same patient returns after reload, finishes the visit and keeps the decorated badge',async t=>{
  const p=await open(t,{width:1280,height:720})
  const play=async(...ids)=>{for(const id of ids)await town(p,id)}
  await visit(p,'hospital');await game(p,'checkIn')
  await play('tutu','tissue','book')
  const match=await p.locator('.town-tray [data-suggest]').getAttribute('data-town')
  await p.locator('.town-tray [data-town]:not([data-suggest])').first().tap()
  assert.equal((await slot(p)).save.life.clinic,null)
  await town(p,match)
  await p.locator('[data-town=next]').waitFor()
  await p.reload();await button(p,'出发').tap()
  await visit(p,'hospital');await game(p,'checkIn');await town(p,'resume')
  await room(p,'hospital',2)
  await p.locator('.patient-picture .tutu-portrait').waitFor()
  assert.ok(await p.locator('.patient-picture img[src$="tissue.webp"]').isVisible())
  await play('greet','temp','listen','pulse','pulse','pulse','comfort','next')
  await room(p,'hospital',3)
  assert.equal((await slot(p)).save.life.clinic.stage,'rest')
  await play('moonPillow','panda','music','water','next','1','slot3','0','slot2','keep')
  await done(p)
  const {life}=(await slot(p)).save
  assert.equal(life.clinic,null)
  assert.equal(life.crafts.at(-1).game,'braveSticker')
  await p.reload();await button(p,'出发').tap();await action(p,'diary').tap();await action(p,'crafts').tap()
  await p.locator('[data-craft=braveSticker] img[src$="cloudStamp.webp"]').waitFor()
})
