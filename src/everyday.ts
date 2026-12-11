import { tutuPortrait } from './art'
import { roomImage } from './indoors'
import { tapNote } from './music'
import { card, shuffle, touch, type TownTable } from './town-table'
import type { DailyKey } from './town-games'
import { cutout, tourURL } from './tour-art'
import { homeArt } from './picnic-art'
import { shopping, sortBags, toyPairs } from './shopping'
import { playWithFriends } from './friends'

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
    t.view(nap?'挑个枕头，和大家一起午睡':'选一个玩偶陪兔兔睡觉',scene(),choices,undefined,nap?'pillow0':'buddy0')
    t.listen(id=>{
      if(nap&&/^pillow[0-2]$/.test(id)){
        pillow=Number(id.slice(-1));quilt=pillow;friend='napPillow'
      }else if(!nap&&/^buddy[0-2]$/.test(id))friend=friends[Number(id.slice(-1))]
      else return
      const swatches=colors.map((name,i)=>touch('cover'+i,name+'被子',cutout('quilt'),'fabric-'+i)).join('')
      t.view('挑条小被子',scene(),swatches,undefined,'cover'+quilt)
      t.voice('restPick')
      t.listen(choice=>{
        if(!/^cover[0-2]$/.test(choice))return
        quilt=Number(choice.slice(-1))
        tuck()
      })
    })
  }
  function tuck(){
    t.view('点小被子，盖盖好',scene(touch('tuck','盖被子',cutout('quilt'),'tuck fabric-'+quilt)),'',undefined,'tuck')
    t.voice('restBlanket')
    t.listen(id=>{
      if(id!=='tuck')return
      const light=touch('dim',nap?'拉窗帘':'关夜灯',nap?cutout('curtains'):cutout('lamp'),'bed-switch '+prefix)
      t.view(nap?'拉上窗帘':'关掉小夜灯',scene('<div class="blanket-edge"></div>'+light),'',undefined,'dim')
      t.voice(nap?'restCurtain':'restLamp')
      t.listen(action=>{
        if(action!=='dim')return
        sleeping=true
        t.backdrop(tourURL(nap?'napRoom':'nightSleep'))
        if(t.sound())tapNote('piano')
        t.voice('restQuiet')
        t.view('兔兔睡着了',scene('<div class="blanket-edge"></div><span class="sleep-zzz">Z z z</span>'),card('dream',['🌙','做个梦']),undefined,'dream')
        t.listen(step=>{
          if(step==='dream'){t.voice('restDream');dreams()}
        })
      })
    })
  }
  function dreams(){
    const stars=dream.map((name,i)=>touch('star'+i,'梦里的星星',found.has(i)?cutout(name):'⭐','dream-star star-'+i,found.has(i))).join('')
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
        t.finish(nap?'和小朋友睡了个午觉':'兔兔一觉睡到天亮',scene('<span class="rise-sun">☀️</span>'),'restRise')
      }
    })
  }
  awake()
}

function wash(t:TownTable,brush:boolean){
  const count=brush?6:3,clean=new Set<number>()
  const tool=brush?'toothbrush':'facecloth'
  t.backdrop(brush?roomImage('home',2):tourURL('mirror'))
  function surface(working=false){
    const marks=Array.from({length:count},(_,i)=>touch('wipe'+i,brush?'刷刷牙':'擦一擦',
      clean.has(i)?'✨':'<i></i>','smudge mark-'+i,clean.has(i)||!working)).join('')
    return '<div class="wash-view '+(brush?'tooth-model':'cheeks')+'">'+(brush?cutout('teeth'):tutuPortrait())+marks+'</div>'
  }
  function scrub(){
    t.view(brush?'把每颗牙刷干净':'把小脸擦干净',surface(true),'',undefined,'wipe'+Array.from({length:count},(_,i)=>i).find(i=>!clean.has(i)))
    t.listen(id=>{
      if(!/^wipe[0-5]$/.test(id))return
      clean.add(Number(id.slice(-1)))
      if(t.sound())tapNote('xylophone')
      if(clean.size<count){scrub();return}
      const finalTool=brush?'rinse':'facecloth'
      t.view(brush?'漱漱口':'擦干小脸',surface(),touch('finishWash',brush?'漱口':'擦干',cutout(finalTool)),undefined,'finishWash')
      t.voice(brush?'mouthWater':'cleanTowel')
      t.listen(action=>{
        if(action!=='finishWash')return
        t.backdrop(tourURL('mirror'))
        t.finish(brush?'刷出了亮晶晶的小牙':'小脸洗干净啦','<div class="wash-view cheeks">'+tutuPortrait()+'<div class="clean-glow">✨</div></div>','cleanSmile')
      })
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
  t.backdrop(roomImage('home',5))
  t.view('请大人放好水，带小鸭子入浴','',touch('bath','小鸭子下水',cutout('duck')),undefined,'bath')
  t.voice('bathStart')
  function foam(){
    const bubbles=Array.from({length:5},(_,i)=>touch('pop'+i,'戳泡泡',cutout('bubbles'),'soap-ball foam-'+i,popped.has(i))).join('')
    t.view('把大泡泡戳破吧','<div class="bath-game">'+bubbles+'</div>','',undefined,'pop'+[0,1,2,3,4].find(i=>!popped.has(i)))
  }
  t.listen(id=>{
    if(id==='bath'){
      t.backdrop(tourURL('bathClear'))
      t.view('拿起香皂','',touch('soap','拿香皂',homeArt('soap')),undefined,'soap')
      t.voice('bathSoap')
    }else if(id==='soap'){
      t.view('搓搓小手和小脚','<div class="bath-scrub">'+touch('hands','搓小手',homeArt('hands'))+touch('feet','洗小脚','🦶🏻')+'</div>','',undefined,'hands')
      t.voice('bathScrub')
      const soaped=new Set<string>()
      t.listen(part=>{
        if(part!=='hands'&&part!=='feet')return
        soaped.add(part)
        if(soaped.size===1){
          const hand=part==='hands'
          t.view(hand?'再洗洗小脚':'再搓搓小手','<div class="bath-scrub">'+cutout('foam')+
            touch(hand?'feet':'hands',hand?'洗小脚':'搓小手',hand?'🦶🏻':homeArt('hands'))+'</div>','',undefined,hand?'feet':'hands')
          return
        }
        t.backdrop(tourURL('bathFoam'));t.voice('bathPop');foam()
        t.listen(bubble=>{
          if(!/^pop[0-4]$/.test(bubble))return
          popped.add(Number(bubble.slice(-1)))
          if(t.sound())tapNote('bell')
          if(popped.size<5){foam();return}
          t.view('冲掉泡泡','',touch('rinse','冲水',cutout('shower')),undefined,'rinse')
          t.voice('cleanRinse')
          t.listen(next=>{
            if(next==='rinse'){
              t.backdrop(tourURL('bathClear'))
              t.view('用毛巾擦干','',touch('dry','擦干',cutout('facecloth')),undefined,'dry')
              t.voice('cleanTowel')
            }else if(next==='dry'){
              t.backdrop(tourURL('mirror'))
              t.finish('洗完澡，香喷喷','<div class="wash-view cheeks">'+tutuPortrait()+'<div class="clean-glow">✨</div></div>','cleanSmile')
            }
          })
        })
      })
    }
  })
}

function duckPond(t:TownTable){
  const spots=[[18,30],[49,19],[80,38],[66,77],[27,70]]
  let last=[48,56],before=last
  const visited=new Set<number>()
  t.backdrop(roomImage('home',5))
  function pond(){
    const targets=spots.map(([x,y],i)=>'<div style="left:'+x+'%;top:'+y+'%">'+touch('bubble'+i,'游到泡泡旁',cutout('bubbles'),'duck-target',visited.has(i))+'</div>').join('')
    return '<div class="duck-pond">'+targets+'<b style="--from-x:'+before[0]+'%;--from-y:'+before[1]+'%;left:'+last[0]+'%;top:'+last[1]+'%">'+cutout('duck')+'</b></div>'
  }
  function show(){t.view('让小鸭子去追泡泡',pond(),'',undefined,'bubble'+spots.findIndex((_,i)=>!visited.has(i)))}
  show()
  t.listen(id=>{
    if(!/^bubble[0-4]$/.test(id))return
    const i=Number(id.slice(-1))
    visited.add(i);before=last;last=spots[i]
    if(t.sound())tapNote('chirp')
    if(visited.size===5)t.finish('小鸭子游了一大圈',pond(),'duckSong')
    else show()
  })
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
      const pot='<div class="family-pot">'+cutout('mother')+cutout('cooking')+'</div>'
      t.view('请妈妈帮忙炒一炒',pot,tray,undefined,ingredients[0])
    }
    t.voice('eggPot');show()
    t.listen(id=>{
      if(!ingredients.includes(id))return
      ingredients=ingredients.filter(key=>key!==id)
      if(t.sound())tapNote('drum')
      if(ingredients.length){show();return}
      t.view('盛到盘子里',bowl(chosen),card('plate',['🍽️','盛出来']),undefined,'plate')
      t.voice('eggPlate')
      t.listen(action=>{
        if(action!=='plate')return
        t.finish(chosen==='tomatoEgg'?'做好了番茄炒蛋':'做好了蛋炒饭',bowl(chosen),'eggReady',()=>{
          if(stock[chosen]>=99||chosen==='tomatoEgg'&&!bag.tomato)return false
          if(chosen==='tomatoEgg')bag.tomato--
          stock[chosen]++
          return true
        },'dining')
      })
    })
  }
  function mix(){
    const spoon=touch('mix','搅鸡蛋',cutout('eggs')+'<b style="rotate:'+mixed*90+'deg">🥄</b>','egg-mix')
    t.view('搅一搅',spoon,'',mixed,'mix')
  }
  t.view('今天做什么？','<div class="day-dishes">'+touch('friedRice','蛋炒饭',cutout('friedRice'),'dish-choice',stock.friedRice>=99)+
    touch('tomatoEgg','番茄炒蛋',cutout('tomatoEgg'),'dish-choice',!bag.tomato||stock.tomatoEgg>=99)+'</div>',
    !bag.tomato?card('market',['🍅','去买番茄']):'',undefined,stock.friedRice<99?'friedRice':bag.tomato?'tomatoEgg':'market')
  t.voice('riceChoose')
  t.listen(id=>{
    if(id==='market'){t.travel('market',3);return}
    if(id==='tomatoEgg'||id==='friedRice'){
      chosen=id
      t.view('把鸡蛋打进碗里',touch('egg','敲开鸡蛋','🥚','egg-crack'),'',undefined,'egg')
      t.voice('eggCrack')
    }else if(id==='egg'){
      mix();t.voice('eggMix')
    }else if(id==='mix'){
      if(t.sound())tapNote('xylophone')
      if(++mixed===3)cook()
      else mix()
    }
  })
}
