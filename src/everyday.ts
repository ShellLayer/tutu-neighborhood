import { tutuPortrait } from './art'
import { toySceneURL } from './toy-scene'
import { tapNote } from './music'
import { card, shuffle, touch, type TownTable } from './town-table'
import type { DailyKey } from './town-games'
import { cutout, tourURL } from './tour-art'
import { homeArt } from './picnic-art'
import { shopping, sortBags, toyPairs } from './shopping'
import { playWithFriends } from './friends'
import { bindDragToZone, bindPullUp, bindScrubSurface, bindSlideCurtain, bindSwirlBowl } from './tactile'
import { bindDragToTargets } from './gesture'

export function playDay(t:TownTable,key:DailyKey){
  t.voice(`try-${key}`)
  switch(key){
    case 'goShopping':case 'shopList':case 'weighVeg':case 'fruitShop':case 'toyShop':case 'cashier':
      return shopping(t,key)
    case 'packing':return sortBags(t)
    case 'toyPairs':return toyPairs(t)
    case 'bedtime':case 'napTime':return sleepGame(t,key==='napTime')
    case 'washFace':case 'brushTeeth':return wash(t,key==='brushTeeth')
    case 'bubbleBath':return bubbleBath(t)
    case 'duckPond':return duckPond(t)
    case 'eggKitchen':return eggKitchen(t)
    default:return playWithFriends(t,key)
  }
}

function sleepGame(t:TownTable,nap:boolean){
  const prefix=nap?'nap':'night'
  let sleeping=false,pillow=0
  const friends=['teddy','bunny','panda']
  const colors=['桃粉','湖蓝','薄荷']
  let friend='',quilt=0
  const dream=shuffle(['butterfly','turtle','playBall','kite','teddy']).slice(0,3)
  const found=new Set<number>()
  function scene(overlay=''){
    const keepsake=friend?'<span class="sleep-friend fabric-'+pillow+'">'+cutout(friend)+'</span>':''
    const face='<div class="sleeping-child">'+tutuPortrait(sleeping)+'</div>'
    return '<div class="sleep-view quilt-'+quilt+(sleeping?' lights-out':'')+'">'+face+keepsake+overlay+'</div>'
  }
  function awake(){
    t.backdrop(tourURL(nap?'napRoom':'nightAwake'))
    const choices=nap?
      colors.map((name,i)=>touch('pillow'+i,name+'枕头',cutout('napPillow'),'fabric-'+i)).join(''):
      friends.map((name,i)=>touch('buddy'+i,['小熊','小兔','熊猫'][i],cutout(name))).join('')
    t.view(nap?'把小枕头拖到床上，和大家一起午睡':'把小伙伴拖到床上，陪兔兔睡觉',scene('<div class="drop-zone sleep-drop-zone" aria-hidden="true"></div>'),choices,undefined,nap?'pillow0':'buddy0')
    const pickCompanion=(id:string,clientX?:number,clientY?:number)=>{
      if(nap&&/^pillow[0-2]$/.test(id)){
        pillow=Number(id.slice(-1));quilt=pillow;friend='napPillow'
      }else if(!nap&&/^buddy[0-2]$/.test(id))friend=friends[Number(id.slice(-1))]
      else return
      t.foley('fabric')
      if(clientX!==undefined&&clientY!==undefined)t.burst(clientX,clientY,'heart')
      const swatches=colors.map((name,i)=>touch('cover'+i,name+'被子',cutout('quilt'),'fabric-'+i)).join('')
      t.view('挑条小被子',scene(),swatches,undefined,'cover'+quilt)
      t.voice('restPick')
      t.listen(choice=>{
        if(!/^cover[0-2]$/.test(choice))return
        quilt=Number(choice.slice(-1))
        t.foley('fabric')
        tuck()
      })
    }
    t.listen(id=>pickCompanion(id))
    bindDragToZone({
      root:t.root,
      sourcesSelector:nap?'button[data-town^="pillow"]':'button[data-town^="buddy"]',
      targetSelector:'.sleep-drop-zone',
      signal:t.stepSignal(),
      foley:t.foley,
      burst:false,
      onDrop:(id,x,y)=>pickCompanion(id,x,y),
    })
  }
  function tuck(){
    const blanket='<div class="pull-blanket-wrap"><div class="pull-blanket-sheet"></div></div>'+
      touch('tuck','盖被子',cutout('quilt')+'<span class="pull-arrow" aria-hidden="true">⬆</span>','tuck pull-handle fabric-'+quilt)
    t.view('按住小被子往上拉，盖盖好',scene(blanket),'',undefined,'tuck')
    t.voice('restBlanket')
    const finishTuck=(clientX?:number,clientY?:number)=>{
      t.foley('fabric')
      if(clientX!==undefined&&clientY!==undefined)t.burst(clientX,clientY,'heart')
      const curtainHtml=nap?'<div class="curtain-overlay" aria-hidden="true"><div class="curtain-panel left"></div><div class="curtain-panel right"></div></div>':''
      const light=touch('dim',nap?'拉窗帘':'关夜灯',nap?cutout('curtains'):cutout('lamp'),'bed-switch '+prefix)
      t.view(nap?'往旁边拉一拉窗帘':'关掉小夜灯',scene('<div class="blanket-edge"></div>'+curtainHtml+light),'',undefined,'dim')
      t.voice(nap?'restCurtain':'restLamp')
      const finishDim=(dx?:number,dy?:number)=>{
        sleeping=true
        t.backdrop(tourURL(nap?'napRoom':'nightSleep'))
        t.foley(nap?'fabric':'switch')
        if(dx!==undefined&&dy!==undefined)t.burst(dx,dy,'sparkle')
        if(t.sound())tapNote('piano')
        t.voice('restQuiet')
        t.view('兔兔睡着了',scene('<div class="blanket-edge"></div><span class="sleep-zzz">Z z z</span>'),card('dream',['🌙','做个梦']),undefined,'dream')
        t.listen(step=>{
          if(step==='dream'){t.voice('restDream');dreams()}
        })
      }
      t.listen(action=>{
        if(action==='dim')finishDim()
      })
      if(nap){
        const handle=t.stage.querySelector<HTMLElement>('button[data-town="dim"]')
        const curtain=t.stage.querySelector<HTMLElement>('.curtain-overlay')
        if(handle&&curtain)bindSlideCurtain({handle,curtain,signal:t.stepSignal(),foley:t.foley,onComplete:(x,y)=>finishDim(x,y)})
      }
    }
    t.listen(id=>{
      if(id!=='tuck')return
      finishTuck()
    })
    const handle=t.stage.querySelector<HTMLElement>('button[data-town="tuck"]')
    const sheet=t.stage.querySelector<HTMLElement>('.pull-blanket-sheet')
    if(handle&&sheet)bindPullUp({handle,sheet,signal:t.stepSignal(),foley:t.foley,onComplete:(x,y)=>finishTuck(x,y)})
  }
  function dreams(){
    const stars=dream.map((name,i)=>touch('star'+i,'梦里的星星',found.has(i)?cutout(name):cutout('star'),'dream-star star-'+i,found.has(i))).join('')
    const wake=found.size===3
    t.view(wake?'睡醒啦，伸个懒腰':'点星星，做个甜甜的梦',scene('<div class="blanket-edge"></div>'+stars),
      wake?card('wake',['☀️','起床']):'',undefined,wake?'wake':'star'+dream.findIndex((_,i)=>!found.has(i)))
    t.listen(id=>{
      if(!wake&&/^star[0-2]$/.test(id)){
        found.add(Number(id.slice(-1)))
        if(t.sound())tapNote(['bell','piano','xylophone'][found.size-1])
        if(found.size===3)t.voice(nap?'napWake':'restWake')
        dreams()
      }else if(wake&&id==='wake'){
        t.backdrop(tourURL(nap?'napRoom':'nightAwake'))
        sleeping=false
        t.finish(nap?'和小朋友睡了个午觉':'兔兔一觉睡到天亮',scene('<span class="rise-sun">'+cutout('sunflower')+'</span>'),'restRise')
      }
    })
  }
  awake()
}

function wash(t:TownTable,brush:boolean){
  const count=brush?6:3,clean=new Set<number>()
  const tool=brush?'toothbrush':'facecloth'
  t.backdrop(brush?toySceneURL('bathroom'):tourURL('mirror'))
  function surface(working=false){
    const marks=Array.from({length:count},(_,i)=>touch('wipe'+i,brush?'刷刷牙':'擦一擦',
      clean.has(i)?'<span class="clean-spark"></span>':'<i></i>','smudge mark-'+i,clean.has(i)||!working)).join('')
    return '<div class="wash-view '+(brush?'tooth-model':'cheeks')+'">'+(brush?cutout('teeth'):tutuPortrait())+marks+'</div>'
  }
  function scrub(){
    t.view(brush?'按住牙刷，在牙齿上来回刷干净':'按住毛巾，在小脸上来回擦干净',surface(true),'',undefined,'wipe'+Array.from({length:count},(_,i)=>i).find(i=>!clean.has(i)))
    const cleanSpot=(id:string)=>{
      if(!/^wipe[0-5]$/.test(id))return
      const idx=Number(id.slice(-1))
      if(clean.has(idx))return
      clean.add(idx)
      t.foley('brush')
      if(t.sound())tapNote('xylophone')
      const btn=t.stage.querySelector<HTMLButtonElement>('button[data-town="'+id+'"]')
      if(btn){btn.disabled=true;btn.innerHTML='<span class="clean-spark"></span>';btn.removeAttribute('data-suggest')}
      if(clean.size<count){
        const next=Array.from({length:count},(_,i)=>i).find(i=>!clean.has(i))
        if(next!==undefined)t.stage.querySelector('button[data-town="wipe'+next+'"]')?.setAttribute('data-suggest','')
        return
      }
      const finalTool=brush?'rinse':'facecloth'
      t.view(brush?'漱漱口':'擦干小脸',surface(),touch('finishWash',brush?'漱口':'擦干',cutout(finalTool)),undefined,'finishWash')
      t.voice(brush?'mouthWater':'cleanTowel')
      t.listen(action=>{
        if(action!=='finishWash')return
        t.foley(brush?'splash':'fabric')
        t.backdrop(tourURL('mirror'))
        t.finish(brush?'刷出了亮晶晶的小牙':'小脸洗干净啦','<div class="wash-view cheeks">'+tutuPortrait()+'<div class="clean-glow"><span class="clean-spark"></span></div></div>','cleanSmile')
      })
    }
    t.listen(id=>cleanSpot(id))
    const washSurface=t.stage.querySelector<HTMLElement>('.wash-view')
    if(washSurface)bindScrubSurface({
      surface:washSurface,
      targetSelector:'button[data-town^="wipe"]',
      toolHtml:cutout(tool),
      burstKind:'bubble',
      foleyKind:'brush',
      signal:t.stepSignal(),
      foley:t.foley,
      onHit:id=>cleanSpot(id),
    })
  }
  t.view(brush?'拿起小牙刷':'毛巾蘸点水',surface(),touch('tool',brush?'拿牙刷':'湿毛巾',cutout(tool)),undefined,'tool')
  t.listen(id=>{
    if(id!=='tool')return
    t.voice(brush?'cleanTooth':'cleanCheeks')
    scrub()
  })
}

function bubbleBath(t:TownTable){
  const popped=new Set<number>()
  t.backdrop(toySceneURL('bathroom'))
  t.view('请大人放好水，带小鸭子入浴','',touch('bath','小鸭子下水',cutout('duck')),undefined,'bath')
  t.voice('bathStart')
  function foam(){
    const bubbles=Array.from({length:5},(_,i)=>touch('pop'+i,'戳泡泡',cutout('bubbles'),'soap-ball foam-'+i,popped.has(i))).join('')
    t.view('滑一滑或点一点，把大泡泡戳破吧','<div class="bath-game">'+bubbles+'</div>','',undefined,'pop'+[0,1,2,3,4].find(i=>!popped.has(i)))
    const bathSurface=t.stage.querySelector<HTMLElement>('.bath-game')
    if(bathSurface)bindScrubSurface({
      surface:bathSurface,
      targetSelector:'button[data-town^="pop"]',
      toolHtml:cutout('foam'),
      burstKind:'bubble',
      foleyKind:'pop',
      signal:t.stepSignal(),
      foley:t.foley,
      onHit:id=>popBubble(id),
    })
  }
  function popBubble(bubble:string){
    if(!/^pop[0-4]$/.test(bubble))return
    const idx=Number(bubble.slice(-1))
    if(popped.has(idx))return
    popped.add(idx)
    t.foley('pop')
    if(t.sound())tapNote('bell')
    const btn=t.stage.querySelector<HTMLButtonElement>('button[data-town="'+bubble+'"]')
    if(btn){btn.disabled=true;btn.removeAttribute('data-suggest')}
    if(popped.size<5){
      const next=[0,1,2,3,4].find(i=>!popped.has(i))
      if(next!==undefined)t.stage.querySelector('button[data-town="pop'+next+'"]')?.setAttribute('data-suggest','')
      return
    }
    t.view('冲掉泡泡','',touch('rinse','冲水',cutout('shower')),undefined,'rinse')
    t.voice('cleanRinse')
    t.listen(next=>{
      if(next==='rinse'){
        t.foley('splash')
        t.backdrop(tourURL('bathClear'))
        t.view('用毛巾擦干','',touch('dry','擦干',cutout('facecloth')),undefined,'dry')
        t.voice('cleanTowel')
      }else if(next==='dry'){
        t.foley('fabric')
        t.backdrop(tourURL('mirror'))
        t.finish('洗完澡，香喷喷','<div class="wash-view cheeks">'+tutuPortrait()+'<div class="clean-glow"><span class="clean-spark"></span></div></div>','cleanSmile')
      }
    })
  }
  t.listen(id=>{
    if(id==='bath'){
      t.foley('splash')
      t.backdrop(tourURL('bathClear'))
      t.view('拿起香皂','',touch('soap','拿香皂',homeArt('soap')),undefined,'soap')
      t.voice('bathSoap')
    }else if(id==='soap'){
      t.foley('pop')
      t.view('搓搓小手和小脚','<div class="bath-scrub">'+touch('hands','搓小手',homeArt('hands'))+touch('feet','洗小脚',cutout('foot'))+'</div>','',undefined,'hands')
      t.voice('bathScrub')
      const soaped=new Set<string>()
      t.listen(part=>{
        if(part!=='hands'&&part!=='feet')return
        soaped.add(part)
        t.foley('brush')
        if(soaped.size===1){
          const hand=part==='hands'
          t.view(hand?'再洗洗小脚':'再搓搓小手','<div class="bath-scrub">'+cutout('foam')+
            touch(hand?'feet':'hands',hand?'洗小脚':'搓小手',hand?cutout('foot'):homeArt('hands'))+'</div>','',undefined,hand?'feet':'hands')
          return
        }
        t.backdrop(tourURL('bathFoam'));t.voice('bathPop');foam()
        t.listen(bubble=>popBubble(bubble))
      })
    }
  })
}

function duckPond(t:TownTable){
  const spots=[[18,30],[49,19],[80,38],[66,77],[27,70]]
  let last=[48,56],before=last
  const visited=new Set<number>()
  t.backdrop(toySceneURL('bathroom'))
  function pond(){
    const targets=spots.map(([x,y],i)=>'<div style="left:'+x+'%;top:'+y+'%">'+touch('bubble'+i,'游到泡泡旁',cutout('bubbles'),'duck-target',visited.has(i))+'</div>').join('')
    return '<div class="duck-pond">'+targets+'<button type="button" class="duck-handle" data-town="duck" aria-label="拖动小鸭子去追泡泡" style="--from-x:'+before[0]+'%;--from-y:'+before[1]+'%;left:'+last[0]+'%;top:'+last[1]+'%">'+cutout('duck')+'</button></div>'
  }
  function visit(index:number){
    if(visited.has(index))return
    visited.add(index);before=last;last=spots[index]
    if(t.sound())tapNote('chirp')
    if(visited.size===5)t.finish('小鸭子游了一大圈',pond(),'duckSong')
    else show()
  }
  function show(){
    t.view('拖动小鸭子，去追泡泡',pond(),'',undefined,'bubble'+spots.findIndex((_,i)=>!visited.has(i)))
    bindDragToTargets({root:t.root,sourcesSelector:'[data-town="duck"]',targetsSelector:'.duck-target',
      signal:t.stepSignal(),foley:t.foley,onDrop:(_id,target)=>visit(Number(target.slice(6)))})
  }
  show()
  t.listen(id=>{if(/^bubble[0-4]$/.test(id))visit(Number(id.slice(-1)))})
}

function eggKitchen(t:TownTable){
  const {bag,kitchens}=t.life
  const stock=kitchens.home
  let chosen:'friedRice'|'tomatoEgg'='friedRice',mixed=0
  t.backdrop(tourURL('counter'))
  const bowl=(art:string)=>'<div class="day-bowl">'+cutout(art)+'</div>'
  function cook(){
    const side=chosen==='tomatoEgg'?'halfTomato':'rice'
    let ingredients=['eggs',side]
    function show(){
      const tray=ingredients.map(name=>touch(name,name==='eggs'?'鸡蛋':side==='rice'?'米饭':'番茄',cutout(name))).join('')
      const pot='<div class="family-pot">'+cutout('mother')+cutout('cooking')+'<div class="drop-zone pot-drop-zone" aria-hidden="true"></div></div>'
      t.view('把食材拖进锅里，请妈妈帮忙炒一炒',pot,tray,undefined,ingredients[0])
      bindDragToZone({
        root:t.root,
        sourcesSelector:'.town-tray button[data-town]',
        targetSelector:'.pot-drop-zone',
        signal:t.stepSignal(),
        foley:t.foley,
        burst:false,
        onDrop:(id,x,y)=>addIngredient(id,x,y),
      })
    }
    const addIngredient=(id:string,clientX?:number,clientY?:number)=>{
      if(!ingredients.includes(id))return
      ingredients=ingredients.filter(key=>key!==id)
      t.foley('splash')
      if(clientX!==undefined&&clientY!==undefined)t.burst(clientX,clientY,'sparkle')
      if(t.sound())tapNote('drum')
      if(ingredients.length){show();return}
      t.view('盛到盘子里',bowl(chosen),card('plate',['🍽️','盛出来']),undefined,'plate')
      t.voice('eggPlate')
      t.listen(action=>{
        if(action!=='plate')return
        t.foley('snap')
        t.finish(chosen==='tomatoEgg'?'做好了番茄炒蛋':'做好了蛋炒饭',bowl(chosen),'eggReady',()=>{
          if(stock[chosen]>=99||chosen==='tomatoEgg'&&!bag.tomato)return false
          if(chosen==='tomatoEgg')bag.tomato--
          stock[chosen]++
          return true
        },'dining')
      })
    }
    t.voice('eggPot');show()
    t.listen(id=>addIngredient(id))
  }
  function mix(){
    const spoon=touch('mix','搅鸡蛋',cutout('eggs')+'<b style="rotate:'+mixed*90+'deg">'+cutout('spoon')+'</b>','egg-mix')
    t.view('按住勺子画圈搅一搅',spoon,'',mixed,'mix')
    const bowlEl=t.stage.querySelector<HTMLElement>('button[data-town="mix"]')
    const spoonEl=bowlEl?.querySelector<HTMLElement>('b')
    if(bowlEl&&spoonEl)bindSwirlBowl({
      bowl:bowlEl,
      spoon:spoonEl,
      signal:t.stepSignal(),
      foley:t.foley,
      onStep:(x,y)=>{
        t.burst(x,y,'sparkle')
        if(t.sound())tapNote('xylophone')
        if(++mixed>=3)cook()
        else {
          const beads=t.root.querySelectorAll('.town-beads i')
          beads.forEach((b,i)=>b.classList.toggle('filled',i<mixed))
        }
      },
    })
  }
  t.view('今天做什么？','<div class="day-dishes">'+touch('friedRice','蛋炒饭',cutout('friedRice'),'dish-choice',stock.friedRice>=99)+
    touch('tomatoEgg','番茄炒蛋',cutout('tomatoEgg'),'dish-choice',!bag.tomato||stock.tomatoEgg>=99)+'</div>',
    !bag.tomato?card('market',['🍅','去买番茄']):'',undefined,stock.friedRice<99?'friedRice':bag.tomato?'tomatoEgg':'market')
  t.voice('riceChoose')
  t.listen(id=>{
    if(id==='market'){t.travel('market',3);return}
    if(id==='tomatoEgg'||id==='friedRice'){
      chosen=id
      t.view('把鸡蛋打进碗里',touch('egg','敲开鸡蛋',cutout('egg'),'egg-crack'),'',undefined,'egg')
      t.voice('eggCrack')
    }else if(id==='egg'){
      t.foley('crack')
      mix();t.voice('eggMix')
    }else if(id==='mix'){
      t.foley('swirl')
      if(t.sound())tapNote('xylophone')
      if(++mixed===3)cook()
      else mix()
    }
  })
}


