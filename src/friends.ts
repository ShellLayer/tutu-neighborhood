import { tutuPortrait } from './art'
import { cutout } from './tour-art'
import { card, touch, shuffle, saveCreation, craftMaterial, craftPicture, type TownTable } from './town-table'
import { bindDragToTargets } from './gesture'
import { bindSlideCurtain } from './tactile'
import { tapNote } from './music'
import { shopArt } from './shop-art'

const classmates=['friendBlue','friendGold','friendGreen']
const studentNames=['乐乐','朵朵','小宇']
const cheer=()=>'<div class="friends-cheer">'+tutuPortrait()+classmates.map(cutout).join('')+'</div>'

export function playWithFriends(t:TownTable,key:'passBall'|'hideSeek'|'shareToys'){
  if(key==='passBall')return passBall(t)
  if(key==='hideSeek')return hideSeek(t)
  shareToys(t)
}

function passBall(t:TownTable){
  const turns=shuffle([0,1,2])
  let round=0,catching=false
  function show(){
    const friend=turns[round]
    const players=classmates.map((person,i)=>{
  const request=i===friend&&!catching?'<b class="hand-up">'+shopArt('waveHand')+'</b>':''
      return touch('pass'+i,'传给'+studentNames[i],cutout(person)+request,'playmate',catching)
    }).join('')
    const ball=touch('catch',catching?'接住皮球':'把球传给举手的朋友',cutout('playBall'),'rolling-ball '+(catching?'coming-back from-'+friend:''))
    t.view(catching?'快接住皮球':'把球拖给举手的朋友','<div class="ball-circle"><div>'+players+'</div>'+ball+'</div>','',round,catching?'catch':'pass'+friend)
    bindDragToTargets({root:t.root,sourcesSelector:'[data-town="catch"]',targetsSelector:catching?'.playmate':'.playmate',
      signal:t.stepSignal(),foley:t.foley,onDrop:(_id,hot)=>{
        if(catching)catchBall()
        else passTo(Number(hot.slice(4)))
      }})
  }
  function passTo(i:number){
    if(catching||i!==turns[round]){t.voice('rollCall');return}
    catching=true
    if(t.sound())tapNote('drum')
    t.voice('ballBack');show()
  }
  function catchBall(){
    if(!catching)return
    catching=false
    if(t.sound())tapNote('bell')
    if(++round===3)t.finish('和大家传了三轮球',cheer(),'playTogether')
    else show()
  }
  show()
  t.listen(id=>{
    if(!catching){
      if(id==='catch')return
      passTo(Number(id.slice(4)))
      return
    }
    if(id==='catch')catchBall()
  })
}

function hideSeek(t:TownTable){
  const spots=shuffle([0,1,2,-1,-1,-1]),found=new Set<number>(),empty=new Set<number>()
  const hiding=['woods','slide','home','school','botanic','woods']
  function show(){
    const buttons=spots.map((i,index)=>{
      const person=i===-1?'':cutout(classmates[i])
      const open=found.has(index)||empty.has(index)
  return touch('look'+index,open?'找过啦':'拉开看看',person+(open&&i===-1?shopArt('leaf'):'')+'<b>'+cutout(hiding[index])+'</b>'+
        (open?'':'<b class="peek-cover" aria-hidden="true"></b>'),'hiding-place',open)
    }).join('')
    const next=spots.findIndex((n,index)=>n!==-1&&!found.has(index))
    t.view('把叶子拨开，找一找露出小脑袋的朋友','<div class="peek-game">'+buttons+'</div>','',found.size,'look'+next)
    for(const button of t.stage.querySelectorAll<HTMLButtonElement>('.hiding-place:not(:disabled)')){
      const cover=button.querySelector<HTMLElement>('.peek-cover')
      if(!cover)continue
      bindSlideCurtain({handle:button,curtain:cover,signal:t.stepSignal(),foley:t.foley,
        onComplete:()=>look(Number(button.dataset.town!.slice(4)))})
    }
  }
  function look(pos:number){
    if(found.has(pos)||empty.has(pos))return
    if(spots[pos]===-1){empty.add(pos);show();return}
    found.add(pos);if(t.sound())tapNote('bell')
    if(found.size===3){t.finish('小伙伴都找到了',cheer(),'playTogether');return}
    t.voice('findAgain');show()
  }
  show()
  t.listen(id=>{
    if(!/^look[0-5]$/.test(id))return
    look(Number(id.slice(-1)))
  })
}

function shareToys(t:TownTable){
  const {bear,bunnyPlush,pandaPlush}=t.life.bag
  const toys=[['teddy',bear],['bunny',bunnyPlush],['panda',pandaPlush]] as const
  const names=['小熊','小兔','熊猫']
  let toy='',handed=false
  const turns:number[]=[]
  function show(){
    const players=classmates.map((person,i)=>{
      const selected=turns.includes(i)
      const holding=handed&&i===turns.at(-1)
  const signal=holding?'<b class="took-toy">'+cutout(toy)+'</b>':selected?'<b class="happy-friend">'+shopArt('heart')+'</b>':''
      return touch('friend'+i,'借给'+studentNames[i],cutout(person)+signal,'playmate',handed||selected)
    }).join('')
    const center='<div class="share-circle">'+players+'</div>'
    const tray=handed?touch('return','把玩具传回来',cutout(toy),'return-toy'):touch('share','把娃娃递给朋友',cutout(toy),'share-toy-drag')
    if(!handed&&turns.length===3){t.finish('大家轮流玩了娃娃',center,'playTogether');return}
    t.view(handed?'点娃娃，传回来':'把娃娃拖给一位朋友',center,'<div class="sharing-toy">'+tray+'</div>',turns.length,handed?'return':'friend'+classmates.findIndex((_,i)=>!turns.includes(i)))
    if(!handed)bindDragToTargets({root:t.root,sourcesSelector:'.share-toy-drag',targetsSelector:'.playmate',
      signal:t.stepSignal(),foley:t.foley,onDrop:(_id,hot)=>{
        if(!/^friend[0-2]$/.test(hot))return
        const i=Number(hot.slice(6))
        if(turns.includes(i))return
        turns.push(i);handed=true
        if(t.sound())tapNote('piano')
        show()
      }})
  }
  const choices=toys.map(([image,owned],i)=>touch('pick'+i,(owned?'书包里的':'教室的')+names[i],cutout(image)+
  (owned?'<b>'+shopArt('backpack')+'</b>':''),'friend-choice')).join('')
  t.view('选一个娃娃和大家分享',cheer(),choices,undefined,'pick'+Math.max(0,toys.findIndex(([,n])=>!!n)))
  t.voice('friendPick')
  t.listen(id=>{
    if(!toy&&/^pick[0-2]$/.test(id)){toy=toys[Number(id.slice(-1))][0];show();return}
    if(!toy)return
    if(!handed&&/^friend[0-2]$/.test(id)){
      const i=Number(id.slice(-1))
      if(turns.includes(i))return
      turns.push(i);handed=true
      if(t.sound())tapNote('piano')
    }else if(handed&&id==='return'){
      handed=false
      if(turns.length<3)t.voice('friendAgain')
    }else return
    show()
  })
}

export function classBlocks(t:TownTable){
  const pieces=new Map<number,number>()
  let chosen=0
  const blocks=['方块','拱门','屋顶']
  const picture=()=>craftPicture('togetherBlocks',[...pieces.values()],[...pieces.keys()])
  function target(col:number){return pieces.has(col+3)?col:col+3}
  function render(){
    const full=pieces.size===6
    const blocksOffered=blocks.map((name,i)=>touch('block'+i,'接过'+name,craftMaterial('togetherBlocks',i),chosen===i?'chosen':'',full)).join('')
    const helper='<div class="block-friend">'+cutout(classmates[pieces.size%3])+'<b>'+craftMaterial('togetherBlocks',chosen)+'</b></div>'
    const sites=[0,1,2].map(col=>touch('place'+col,'放到这里','＋','build-slot '+(pieces.has(col+3)?'upper':'lower'),pieces.has(col))).join('')
    const stage='<div class="friends-build">'+helper+'<div class="class-board">'+picture()+sites+'</div></div>'
  const controls=blocksOffered+card('undo',['↶','退一步'],!pieces.size)+card('save',['📒','收好'],pieces.size<3)
    t.view(full?'放进作品盒吧':'接过积木，选一个位置',stage,controls,undefined,full?'save':'place'+[0,1,2].find(i=>!pieces.has(i+3)||pieces.size>=3&&!pieces.has(i)))
    bindDragToTargets({root:t.root,sourcesSelector:'[data-town^="block"]',targetsSelector:'.build-slot',
      signal:t.stepSignal(),foley:t.foley,onDrop:(id,target)=>{chosen=Number(id.slice(5));place(Number(target.slice(5)))}})
  }
  function place(col:number){
    const slot=target(col)
    if(pieces.has(slot))return
    pieces.set(slot,chosen)
    if(t.sound())tapNote('xylophone')
    chosen=pieces.size<3?1:2
    render()
  }
  t.voice('try-togetherBlocks');render()
  t.listen(id=>{
    if(id==='save'&&pieces.size>=3){
      t.finish('和朋友们一起搭好了',picture(),'friendFinish',()=>saveCreation(t,'togetherBlocks',pieces))
      return
    }
    if(id==='undo'&&pieces.size)pieces.delete([...pieces.keys()].at(-1)!)
    if(/^block[0-2]$/.test(id)){chosen=Number(id.slice(-1));t.voice('friendBuild')}
    if(/^place[0-2]$/.test(id)){
      place(Number(id.slice(-1)))
      return
    }
    render()
  })
}

