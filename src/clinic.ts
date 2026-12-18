import { tutuPortrait } from './art'
import { toySceneURL } from './toy-scene'
import { playSong, stopSong, tapNote } from './music'
import type { ClinicCard } from './state'
import { card, shuffle, touch, type NextStop, type TownTable } from './town-table'
import { cutout } from './tour-art'
import type { OutingGame } from './town-games'
import { bindDragToTargets } from './gesture'

const doctor:NextStop={place:'hospital',part:2,play:'doctorVisit',tile:['🩺','见医生']}
const lounge:NextStop={place:'hospital',part:3,play:'clinicRest',tile:['🛋️','去休息']}
const medal:NextStop={place:'hospital',part:3,play:'braveSticker',tile:['🏅','做奖章']}
const signs=['heartStamp','cloudStamp','starStamp']
const reasons={tissue:'打喷嚏',tummy:'肚子不舒服',paw:'小擦伤'}
const nameOf=(patient:ClinicCard['patient'])=>patient==='bear'?'小熊':'兔兔'
const portrait=(patient:ClinicCard['patient'])=>patient==='bear'?cutout('teddy'):tutuPortrait()
const row=(content:string)=>'<div class="clinic-row">'+content+'</div>'

function choosePatient(t:TownTable,next:(visit:ClinicCard)=>void){
  const choices=touch('tutu','兔兔',tutuPortrait(),'clinic-pick')+touch('bear','小熊',cutout('teddy'),'clinic-pick')
  t.view('今天谁来看医生？',row(choices),'',undefined,'tutu')
  t.voice('try-checkIn')
  t.listen(patient=>{
    if(patient!=='tutu'&&patient!=='bear')return
    const signs=Object.entries(reasons).map(([reason,name])=>touch(reason,name,cutout(reason))).join('')
    t.view('哪里不舒服？',row(portrait(patient)+cutout('nurse')),signs,undefined,'tissue')
    t.voice('visitReason')
    t.listen(reason=>{
      if(reason!=='tissue'&&reason!=='paw'&&reason!=='tummy')return
      next({patient,reason,badge:Math.floor(Math.random()*3),stage:'waiting'})
    })
  })
}

function checkIn(t:TownTable){
  choosePatient(t,visit=>{
    const sign=signs[visit.badge]
    const ticket='<div class="care-book">'+cutout('patientBook')+cutout(sign)+'</div>'
    const handOver=touch('book','领看病卡',ticket,'clinic-pick')
    t.view('向护士领一张看病卡',row('<span class="clinic-nurse" data-drop="nurse">'+cutout('nurse')+'</span>'+handOver),'',undefined,'book')
    t.voice('visitBook')
    bindDragToTargets({root:t.root,sourcesSelector:'[data-town="book"]',targetsSelector:'[data-drop="nurse"]',
      signal:t.stepSignal(),foley:t.foley,onDrop:()=>takeBook()})
    let taken=false
    function takeBook(){
      if(taken)return
      taken=true
      const queue=shuffle(signs).map(mark=>touch(mark,'和卡片配对',cutout(mark))).join('')
      t.view('找和看病卡一样的图案',row(portrait(visit.patient)+ticket),queue,undefined,sign)
      t.voice('visitWait')
      t.listen(mark=>{
        if(mark!==sign){t.voice('visitWrong');return}
        if(t.sound())tapNote('bell')
        t.finish('轮到'+nameOf(visit.patient)+'看医生了',row(cutout('doctor')+ticket),'visitDoor',()=>{
          t.life.clinic=visit
          return true
        },doctor)
      })
    }
    t.listen(id=>{if(id==='book')takeBook()})
  })
}

function examine(t:TownTable,visit:ClinicCard){
  t.backdrop(toySceneURL('hospital'))
  const patient=portrait(visit.patient)
  const person='<div class="patient-picture" data-drop="patient">'+patient+'<b>'+cutout(visit.reason)+'</b></div>'
  const atDesk=(tools:string)=>'<div class="clinic-row doctor-desk">'+tools+'</div>'
  const desk=atDesk(touch('greet','和医生说话',cutout('handHold'),'teacher-wave')+person)
  let step=0,beats=0
  function show(){
    if(step===0){
      t.view('告诉医生，'+reasons[visit.reason],desk,'',undefined,'greet')
      t.voice('patientGreet')
    }else if(step===1){
      t.view('把体温计递给医生',atDesk(person),touch('temp','递体温计',cutout('thermometer')),undefined,'temp')
      t.voice('patientTemp')
    }else if(step===2){
      t.view('把听诊器递给医生',atDesk(person+cutout('thermometer')),
        touch('listen','递听诊器',cutout('clinicScope')),undefined,'listen')
      t.voice('patientListen')
    }else if(step===3){
      const heart=touch('pulse','跟心跳点一下',cutout('pulse'),'clinic-pick heart-beat')
      t.view('扑通，扑通',atDesk(patient+heart+cutout('clinicScope')),'',beats,'pulse')
    }else{
      const gift=visit.reason==='paw'?'bandage':visit.reason==='tummy'?'tummy':'tissue'
      const offers=touch('comfort','爱心小礼物',cutout(gift))+touch('toy','抱抱小熊',cutout('teddy'))
      t.view('挑个安慰小礼物，拖给'+nameOf(visit.patient),atDesk(patient),offers,undefined,'comfort')
      t.voice('clinicComfort')
      bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .touch-piece',targetsSelector:'[data-drop="patient"]',
        signal:t.stepSignal(),foley:t.foley,onDrop:id=>finishVisit(id)})
    }
    if(step===1)bindDragToTargets({root:t.root,sourcesSelector:'[data-town="temp"]',targetsSelector:'[data-drop="patient"]',
      signal:t.stepSignal(),foley:t.foley,onDrop:()=>{step=2;show()}})
    if(step===2)bindDragToTargets({root:t.root,sourcesSelector:'[data-town="listen"]',targetsSelector:'[data-drop="patient"]',
      signal:t.stepSignal(),foley:t.foley,onDrop:()=>{step=3;t.voice('beatTap');if(t.sound())tapNote('drum');show()}})
  }
  function finishVisit(action:string){
    const gift=action==='toy'?'teddy':visit.reason==='paw'?'bandage':visit.reason
    t.finish('陪'+nameOf(visit.patient)+'看完医生啦',atDesk(patient+cutout(gift)),'visitFinished',()=>{
      t.life.clinic={...visit,stage:'rest'}
      return true
    },lounge)
  }
  show()
  t.listen(action=>{
    if(action==='pulse'&&step===3){
      if(t.sound())tapNote('drum')
      if(++beats===3)step++
      show()
      return
    }
    if(step===4&&(action==='comfort'||action==='toy')){finishVisit(action);return}
    if(action!==['greet','temp','listen'][step])return
    step++
    if(step===3){
      t.voice('beatTap')
      if(t.sound())tapNote('drum')
    }
    show()
  })
}

function matches(t:TownTable){
  const icons=['appleStamp','duck','bus','playBall','teddy','sunStamp']
  const targets=shuffle(icons).slice(0,3)
  let round=0
  function show(){
    const target=targets[round]
    const choices=shuffle([target,...shuffle(icons.filter(id=>id!==target)).slice(0,2)])
    const sample='<div class="vision-board round-'+round+'" data-drop="sample">'+cutout(target)+'</div>'
    const options=choices.map(id=>touch(id,'看图找一找',cutout(id))).join('')
    t.view('把一样的图案拖到上面',row(cutout('nurse')+sample),options,round,target)
    bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .touch-piece',targetsSelector:'[data-drop="sample"]',
      signal:t.stepSignal(),foley:t.foley,onDrop:id=>pick(id)})
  }
  function pick(id:string){
    if(id!==targets[round]){t.voice('eyeAgain');return}
    if(t.sound())tapNote('bell')
    if(++round===3)t.finish('三张图都找对了',row(targets.map(cutout).join('')),'eyeDone',undefined,medal)
    else show()
  }
  show();t.voice('try-eyeMatch')
  t.listen(pick)
}

function rest(t:TownTable){
  const visit=t.life.clinic
  const child=portrait(visit?.patient??'tutu')
  let pillow='',toy=''
  const together=()=>row(cutout('mother')+'<div class="rest-patient" data-drop="patient">'+cutout(pillow)+child+'</div>'+(toy?cutout(toy):''))
  t.view('选一个小枕头',row(child+cutout('mother')),touch('moonPillow','月亮枕头',cutout('moonPillow'))+
    touch('napPillow','云朵枕头',cutout('napPillow')),undefined,'moonPillow')
  t.voice('try-clinicRest')
  t.signal.addEventListener('abort',stopSong,{once:true})
  bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .touch-piece',targetsSelector:'[data-drop="patient"]',
    signal:t.stepSignal(),foley:t.foley,onDrop:id=>choose(id)})
  function choose(id:string){
    if(!pillow&&(id==='moonPillow'||id==='napPillow')){
      pillow=id
      t.view('选一个喜欢的玩具，拖给'+(t.life.clinic?.patient==='bear'?'小熊':'兔兔'),together(),touch('bunny','抱兔子',cutout('bunny'))+touch('panda','抱熊猫',cutout('panda')),undefined,'bunny')
      t.voice('restPillow')
      bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .touch-piece',targetsSelector:'[data-drop="patient"]',
        signal:t.stepSignal(),foley:t.foley,onDrop:next=>choose(next)})
    }else if(pillow&&!toy&&(id==='bunny'||id==='panda')){
      toy=id
      t.view('和家人听一支小曲',together(),touch('music','听音乐',cutout('vinyl')),undefined,'music')
      t.voice('comfortPlay')
    }else if(toy&&id==='music'){
      if(t.sound())playSong(['piano','xylophone','piano','bell'])
      t.view('看看书，喝口水',together(),touch('book','看绘本',cutout('book'))+touch('water','喝口水',cutout('waterCup')),undefined,'book')
      t.voice('restBook')
    }else if(toy&&(id==='book'||id==='water')){
      stopSong()
      t.finish('和家人休息好啦',row(child+cutout(id==='water'?'waterCup':'book')+cutout('courage')),'makeBrave',()=>{
        if(visit?.stage==='rest')t.life.clinic=null
        return true
      },medal)
    }
  }
  t.listen(choose)
}

export function visitClinic(t:TownTable,key:Extract<OutingGame,'checkIn'|'doctorVisit'|'eyeMatch'|'clinicRest'>){
  const visit=t.life.clinic
  if(key==='eyeMatch')return matches(t)
  if(key==='clinicRest')return rest(t)
  if(key==='doctorVisit'){
    if(visit?.stage==='waiting')examine(t,visit)
    else choosePatient(t,card=>examine(t,card))
    return
  }
  if(!visit){checkIn(t);return}
  const dest=visit.stage==='waiting'?doctor:lounge
  t.view('上次的看病卡还在',row(portrait(visit.patient)+cutout('patientBook')),card('resume',dest.tile)+card('new',['↶','重新选']),undefined,'resume')
  t.voice('clinicContinue')
  t.listen(id=>{
    if(id==='new')checkIn(t)
    if(id==='resume')t.travel(dest.place,dest.part,dest.play)
  })
}
