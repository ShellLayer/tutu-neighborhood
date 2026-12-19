import { tapNote } from './music'
import { touch, card, object, saveCreation, craftPicture, mixColors, type TownTable } from './town-table'
import { tourGames, type TourKey } from './town-games'
import { cutout, tourURL } from './tour-art'
import { bindScrubSurface } from './tactile'
import { bindDragToTargets } from './gesture'
import { tileArt, toyArt } from './picnic-art'
import { type Item } from './state'
import { playWithBag } from './use-bag'

export function playTour(t:TownTable,key:TourKey,item?:Item){
  t.voice(`try-${key}`)
  switch(key){
    case 'pigeons':return pigeons(t)
    case 'shoot':case 'football':case 'sprint':return sports(t,key)
    case 'pollinate':case 'cacheNuts':return gather(t,key)
    case 'lilyHop':case 'reefSwim':return crossing(t,key)
    case 'landscape':case 'fossil':return jigsaw(t,key)
    case 'digFossil':return dig(t)
    case 'puppetShow':case 'concert':return concert(t,key)
    default:return playWithBag(t,key,item)
  }
}

const field=(cls:string,html:string)=>'<div class="outing '+cls+'">'+html+'</div>'
const sound=(t:TownTable,n:number)=>{if(t.sound())tapNote(['bell','xylophone','drum'][n%3])}
function later(t:TownTable,fn:()=>void,delay=650){
  const timer=window.setTimeout(fn,matchMedia('(prefers-reduced-motion:reduce)').matches?100:delay)
  t.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
}
function pigeons(t:TownTable){
  const feeds:number[]=[]
  let moving=false
  function square(flying=false,bye=false){
    const spots=Array.from({length:6},(_,i)=>touch('seed'+i,'在这里撒谷子',cutout('grain'),'seed '+(feeds.includes(i)?'fed':''),moving||feeds.includes(i))).join('')
    const birds=[0,1,2].map(i=>{
      const at=feeds[i],arrived=at!==undefined
      const x=arrived?19+at%3*31:20+i*30,y=arrived?39+Math.floor(at/3)*35:12
      const coming=flying&&i===feeds.length-1
      const art=bye||coming?'flying':i===1?'dove':'pigeon'
      return '<span class="flock '+(bye?'farewell':coming?'landing':arrived?'peck':'waiting')+'" style="left:'+x+'%;top:'+y+'%;--start:'+(20+i*30)+'%;--face:'+(x>50?-1:1)+'">'+cutout(art)+'</span>'
    }).join('')
    const grain=feeds.length<3&&!moving?touch('grain','拿谷子',cutout('grain'),'grain-source'):''
    return field('pigeon-yard','<div class="grain-spots">'+spots+'</div>'+birds+grain)
  }
  function dropSeed(at:number){
    if(moving||feeds.length===3||feeds.includes(at))return
    feeds.push(at);moving=true;show();sound(t,feeds.length)
    later(t,()=>{moving=false;show();if(t.sound())tapNote('coo')},740)
  }
  function show(){
    const ready=feeds.length===3&&!moving
    t.view(ready?'挥挥手，送鸽子回家':'把谷子拖到地上，撒给鸽子',square(moving),ready?card('fly',['🪽','挥挥手']):'',feeds.length,
      ready?'fly':'seed'+[4,2,3,0,1,5].find(i=>!feeds.includes(i)))
    if(!ready)bindDragToTargets({root:t.root,sourcesSelector:'.grain-source',targetsSelector:'.seed',
      signal:t.stepSignal(),foley:t.foley,onDrop:(_id,target)=>dropSeed(Number(target.slice(4)))})
  }
  show()
  t.listen(id=>{
    if(moving)return
    if(id==='fly'&&feeds.length===3){
      moving=true
      t.view('鸽子飞起来啦',square(false,true),'')
      later(t,()=>t.finish('喂饱了三只鸽子',field('flock-photo',cutout('pigeon')+cutout('dove')+cutout('flying')),'pigeonClose'),1100)
      return
    }
    if(/^seed[0-5]$/.test(id))dropSeed(Number(id.slice(-1)))
  })
}

function sports(t:TownTable,key:'shoot'|'football'|'sprint'){
  const running=key==='sprint',basket=key==='shoot'
  let round=0,target=Math.floor(Math.random()*3),flying=false,armed=!basket
  function show(){
    const lanes=[0,1,2].map(i=>{
      const lit=i===target
      const mark=running
        ? (lit?cutout('star'):'<span class="lane-cone" aria-hidden="true"></span>')
        : lit?cutout('star'):''
      return touch('goal'+i,lit?'星星':'再找一找',mark,'goal '+(lit?'lit':''),!armed||flying)
    }).join('')
    const ball=cutout(running?'shoe':basket?'basketball':'ball')
    const hero='<div class="game-ball '+(flying?'shooting':'')+'" style="--goal:'+(19+target*31)+'%">'+ball+'</div>'
    const hint=!armed?'拿起篮球':running?'跑向星星':'瞄准星星'
    t.view(hint,field('arena '+key,'<div class="goal-row">'+lanes+'</div>'+hero),!armed?card('ball',['🏀','拿起球']):'',round,!armed?'ball':'goal'+target)
    if(!armed)bindDragToTargets({root:t.root,sourcesSelector:'[data-town="ball"]',targetsSelector:'.goal.lit',
      signal:t.stepSignal(),foley:t.foley,onDrop:()=>{armed=true;shoot()}})
  }
  function shoot(){
    if(flying)return
    flying=true;show();sound(t,0)
    later(t,()=>{
      if(++round===3){t.finish(running?'跑到终点啦':'进了三个球',object('🏅','<span class="medal-stars">'+cutout('star').repeat(3)+'</span>'),'playDone');return}
      target=(target+1+Math.floor(Math.random()*2))%3
      flying=false;armed=!basket;show()
    })
  }
  t.listen(id=>{
    if(flying)return
    if(id==='ball'){armed=true;show();return}
    if(!armed||id!=='goal'+target){sound(t,2);return}
    shoot()
  })
  show()
}

function gather(t:TownTable,key:'cacheNuts'|'pollinate'){
  const bee=key==='pollinate'
  const icons=bee?['🌷','🌼','🌻']:['🌰','🌲','🌰']
  const picked:number[]=[]
  let holding=-1,goal=Math.floor(Math.random()*3)
  function scene(done=false){
    const tray=icons.map((icon,i)=>touch('pick'+i,bee?'采花蜜':'捡果子',tileArt(icon),'gather-item',done||picked.includes(i)||holding>=0)).join('')
    const nest=touch('put',bee?'送进蜂巢':'放进树洞',picked.map(i=>tileArt(icons[i])).join(''),'nest',holding<0||done)
    const request=holding<0&&bee&&!done?'<b class="wishes">'+tileArt(icons[goal])+'</b>':''
    return field('forage '+key,'<div class="collector">'+cutout(bee?'bee':'squirrel')+request+
      (holding>=0?'<b class="carrying">'+tileArt(icons[holding])+'</b>':'')+'</div>'+nest+'<div class="gather-row">'+tray+'</div>')
  }
  function show(){
    t.view(holding>=0?(bee?'把花蜜带回蜂巢':'把果子送回树洞'):bee?'找一样的花':'捡一颗果子',scene(),'',picked.length,
      holding>=0?'put':'pick'+(bee?goal:icons.findIndex((_,i)=>!picked.includes(i))))
    if(holding<0)bindDragToTargets({root:t.root,sourcesSelector:'.gather-item',targetsSelector:'.nest',
      signal:t.stepSignal(),foley:t.foley,onDrop:id=>{
        const i=Number(id.slice(-1))
        if(picked.includes(i)||bee&&goal!==i)return
        holding=i;put()
      }})
  }
  function put(){
    if(holding<0)return
    picked.push(holding);holding=-1;sound(t,0)
    if(picked.length===3){t.finish(bee?'采好花蜜啦':'松鼠存好了过冬的果子',scene(true),'playDone');return}
    goal=(goal+1)%3;show()
  }
  t.listen(id=>{
    if(holding<0&&/^pick[0-2]$/.test(id)){
      const i=Number(id.slice(-1))
      if(picked.includes(i)||bee&&goal!==i)return
      holding=i;show();sound(t,1);return
    }
    if(id==='put')put()
  })
  show()
}

function crossing(t:TownTable,key:'reefSwim'|'lilyHop'){
  const sea=key==='reefSwim',visited:number[]=[]
  const spots=[[17,62],[35,25],[52,67],[70,32],[86,64]]
  let last=[6,37],from=last
  function draw(){
    const stops=spots.map(([x,y],i)=>'<div class="islet" style="left:'+x+'%;top:'+y+'%">'+touch('hop'+i,sea?'钻泡泡':'跳到荷叶',
      sea?(visited.includes(i)?cutout(i%2?'starfish':'clownfish'):''):cutout('lotus'),'floating '+(visited.includes(i)?'passed':''),visited.includes(i))+'</div>').join('')
    return field('crossing '+key,stops+'<button type="button" class="swim-guide" data-town="swim" aria-label="拖着小伙伴游过去" style="--from-x:'+from[0]+'%;--from-y:'+from[1]+'%;left:'+last[0]+'%;top:'+last[1]+'%">'+cutout(sea?'turtle':'frog')+'</button>')
  }
  function visit(n:number){
    if(visited.includes(n))return
    visited.push(n);from=last;last=spots[n];sound(t,n)
    if(visited.length===spots.length)t.finish(sea?'找齐了海底伙伴':'跳过了荷花池',draw(),'playDone')
    else show()
  }
  function show(){
    t.view(sea?'拖着海龟，穿过泡泡找朋友':'拖着小青蛙，跳到荷叶上',draw(),'',undefined,'hop'+spots.findIndex((_,i)=>!visited.includes(i)))
    bindDragToTargets({root:t.root,sourcesSelector:'[data-town="swim"]',targetsSelector:'button[data-town^="hop"]',
      signal:t.stepSignal(),foley:t.foley,onDrop:(_id,target)=>visit(Number(target.slice(3)))})
  }
  show()
  t.listen(id=>{
    if(!/^hop[0-4]$/.test(id))return
    visit(Number(id.slice(-1)))
  })
}

function jigsaw(t:TownTable,key:'fossil'|'landscape'){
  const picture=tourURL(key==='fossil'?'fossil':'painting')
  const fitted=new Set<number>()
  const order=[2,0,3,1]
  let picked=-1
  const fragment=(i:number)=>'<span class="fragment" style="background-image:url('+picture+');background-position:'+(i%2*100)+'% '+(Math.floor(i/2)*100)+'%"></span>'
  function board(){
    return '<div class="puzzle">'+[0,1,2,3].map(i=>touch('part'+i,'放回拼图',fragment(i),fitted.has(i)?'fits':'shadow-piece',fitted.has(i)||picked<0)).join('')+'</div>'
  }
  function show(){
    const tray=order.map(i=>touch('piece'+i,'拿起拼图',fragment(i),'pick-fragment '+(i===picked?'chosen':''),fitted.has(i))).join('')
    t.view(picked>=0?'放回一样的影子里':'挑一块拼图，拖到影子里',board(),tray,undefined,picked<0?'piece'+order.find(i=>!fitted.has(i)):'part'+picked)
    bindDragToTargets({root:t.root,sourcesSelector:'.pick-fragment',targetsSelector:'.puzzle button[data-town^="part"]',
      signal:t.stepSignal(),foley:t.foley,onDrop:(id,target)=>{
        const i=Number(id.slice(-1)),j=Number(target.slice(-1))
        if(i===j)fit(i)
      }})
  }
  function fit(i:number){
    if(fitted.has(i))return
    fitted.add(i);picked=-1;sound(t,i)
    if(fitted.size===4)t.finish(key==='fossil'?'拼好了一块化石':'拼好了一幅风景画',board(),'playDone')
    else show()
  }
  t.listen(id=>{
    const i=Number(id.slice(-1))
    if(fitted.has(i))return
    if(id==='piece'+i){picked=i;show();t.voice('puzzlePlace');return}
    if(id!=='part'+picked)return
    fit(i)
  })
  show()
}

function dig(t:TownTable){
  const treasure=['fossil','pot','bronze'][Math.floor(Math.random()*3)]
  let ready=false
  const cleared=new Set<number>()
  function surface(){
    const sand=Array.from({length:9},(_,i)=>touch('dust'+i,'扫开沙子',i%3===0?'·':'','dust '+(cleared.has(i)?'clean':''),!ready||cleared.has(i))).join('')
    return '<div class="dig-site">'+cutout(treasure)+'<div>'+sand+'</div></div>'
  }
  function sweep(id:string){
    if(!ready||!/^dust[0-8]$/.test(id))return
    const idx=Number(id.slice(-1))
    if(cleared.has(idx))return
    cleared.add(idx);t.foley('brush');sound(t,1)
    const btn=t.stage.querySelector<HTMLButtonElement>('button[data-town="'+id+'"]')
    if(btn){btn.disabled=true;btn.classList.add('clean');btn.removeAttribute('data-suggest')}
    if(cleared.size===9){
      t.finish('发现了'+({fossil:'化石',pot:'陶罐',bronze:'铜鼎'}[treasure]??'宝贝'),surface(),'playDone')
      return
    }
    const next=[4,1,7,2,3,5,6,0,8].find(i=>!cleared.has(i))
    if(next!==undefined)t.stage.querySelector('button[data-town="dust'+next+'"]')?.setAttribute('data-suggest','')
  }
  function show(){
    t.view(ready?'按住小刷子，来回扫开沙子':'拿起小刷子',surface(),ready?'':card('brush',['🖌️','刷一刷']),undefined,ready?'dust'+[4,1,7,2,3,5,6,0,8].find(i=>!cleared.has(i)):'brush')
    if(!ready)return
    const site=t.stage.querySelector<HTMLElement>('.dig-site')
    if(site)bindScrubSurface({
      surface:site,
      targetSelector:'button[data-town^="dust"]',
      toolHtml:cutout('brush'),
      burstKind:'sand',
      foleyKind:'brush',
      signal:t.stepSignal(),
      foley:t.foley,
      onHit:id=>sweep(id),
    })
  }
  show()
  t.listen(id=>{
    if(id==='brush'){ready=true;t.foley('wood');t.voice('wipeDust');show();return}
    sweep(id)
  })
}

export function colors(t:TownTable){
  t.voice('try-mixPaint')
  const paints=['#f06555','#ffd54c','#539dda']
  const stamps=new Map<number,number>()
  let picks:number[]=[],mixed:number|undefined
  function show(){
    const palette=paints.map((color,i)=>touch('color'+i,['红','黄','蓝'][i]+'色','<span style="--paint:'+color+'"></span>','swatch',picks.includes(i)||picks.length===2||mixed!==undefined)).join('')
    const paint=touch('mix','搅一搅',picks.map(i=>'<i style="--paint:'+paints[i]+'"></i>').join(''),'paint-pot',picks.length!==2)
    const sheet=Array.from({length:6},(_,i)=>{
      const ink=stamps.get(i)
      return touch('stamp'+i,'印一朵花','<span class="stamp-flower" style="--ink:'+(ink===undefined?'#d7cdb9':mixColors[ink])+'"></span>','flower-stamp',mixed===undefined)
    }).join('')
    const stage=field('paint-studio','<div class="paint-sheet">'+sheet+'</div>'+(mixed!==undefined?'<button type="button" class="mixed" data-town="mixed" aria-label="把调好的颜色拖到画纸上" style="background:'+mixColors[mixed]+'"></button>':paint))
    const hint=mixed!==undefined?'把颜色拖到画纸上':picks.length===2?'把两种颜色拖进颜料罐':'选两种颜色，拖进颜料罐'
    t.view(hint,stage,palette+(stamps.size?card('doneArt',['📒','收好画']):''),undefined,mixed!==undefined?'stamp'+(stamps.size%6):picks.length===2?'mix':'color'+(picks[0]===0?1:0))
    if(mixed===undefined)bindDragToTargets({root:t.root,sourcesSelector:'.swatch',targetsSelector:'.paint-pot',
      signal:t.stepSignal(),foley:t.foley,onDrop:id=>pickColor(Number(id.slice(5)))})
    else bindDragToTargets({root:t.root,sourcesSelector:'.mixed',targetsSelector:'.flower-stamp',
      signal:t.stepSignal(),foley:t.foley,onDrop:(_id,target)=>stamp(Number(target.slice(5)))})
  }
  function pickColor(i:number){
    if(picks.length>=2||mixed!==undefined)return
    picks.push(i);sound(t,1);show()
  }
  function stamp(i:number){
    if(mixed===undefined)return
    stamps.set(i,mixed);mixed=undefined;sound(t,1);show()
  }
  t.listen(id=>{
    if(id==='doneArt'&&stamps.size){
      t.finish('调色画放进作品盒啦',craftPicture('mixPaint',[...stamps.values()],[...stamps.keys()]),'playDone',()=>saveCreation(t,'mixPaint',stamps))
      return
    }
    if(id==='mix'&&picks.length===2){mixed=picks[0]+picks[1]-1;picks=[]}
    else if(/^color[0-2]$/.test(id))pickColor(Number(id.slice(-1)))
    else if(/^stamp[0-5]$/.test(id))stamp(Number(id.slice(-1)))
    else return
    sound(t,1);show()
  })
  show()
}

function concert(t:TownTable,key:'concert'|'puppetShow'){
  const puppets=key==='puppetShow',tune:string[]=[],performers:number[]=[]
  const notes=['drum','piano','violin']
  const cast=puppets?[toyArt('bear'),toyArt('bunny'),toyArt('panda')]:['drum','piano','violin'].map(cutout)
  let selected=-1
  let playing=false
  function show(beat=-1){
    const actors=cast.map((art,i)=>touch('role'+i,puppets?['小熊','兔子','熊猫'][i]:['鼓','钢琴','小提琴'][i],art,i===selected?'chosen':'')).join('')
    const stage=puppets?[0,1,2].map(n=>touch('stage'+n,'在这里表演',performers[n]===undefined?'＋':cast[performers[n]],'performer',selected<0)).join(''):actors
    const score=tune.map((note,i)=>'<i class="'+(i===beat?'sounding':'')+'">'+cast[notes.indexOf(note)]+'</i>').join('')
    const controls=(puppets?actors:'')+(tune.length>=3?card('replay',['🔊','听一听'],playing)+card('finish',['✓','演完啦'],playing):'')
    const hint=puppets?(selected<0?'选一位小演员，拖到舞台上':'点舞台，让它跳起来'):'选乐器，拖到舞台上'
    t.view(hint,field('the-show','<div class="score" data-drop="score">'+score+'</div><div class="on-stage" data-drop="stage">'+stage+'</div>'),controls,undefined,tune.length>=3?'replay':selected<0?'role'+tune.length:'stage'+tune.length)
    if(puppets)bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .touch-piece',targetsSelector:'.performer',
      signal:t.stepSignal(),foley:t.foley,onDrop:(id,target)=>{selected=Number(id.slice(4));place(Number(target.slice(5)))}})
    else bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .touch-piece',targetsSelector:'[data-drop="score"]',
      signal:t.stepSignal(),foley:t.foley,onDrop:id=>perform(Number(id.slice(4)))})
  }
  function place(n:number){
    if(selected<0)return
    const actor=selected;selected=-1;performers[n]=actor;perform(actor)
  }
  function perform(n:number){
    if(tune.length===8)tune.shift()
    tune.push(notes[n])
    if(t.sound())tapNote(notes[n])
    show(tune.length-1)
    if(tune.length===3)t.voice('playConcert')
  }
  function replay(index:number){
    playing=index<tune.length
    if(!playing){show();return}
    show(index)
    if(t.sound())tapNote(tune[index])
    const timer=window.setTimeout(()=>replay(index+1),430)
    t.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
  }
  t.listen(id=>{
    if(playing)return
    if(id==='replay'){replay(0);return}
    if(id==='finish'&&tune.length>=3){
      t.finish(puppets?'木偶演出结束啦':'编好了一首新曲子',object(tourGames[key].icon,'<span class="note-badge">'+cutout('musicNote')+'</span>'),'playDone')
      return
    }
    const i=Number(id.slice(-1))
    if(/^role[0-2]$/.test(id)){
      if(puppets){selected=i;show()}else perform(i)
    }else if(/^stage[0-2]$/.test(id)&&selected>=0){
      place(i)
    }
  })
  show()
}

