import { icon } from './art'
import { button, toy } from './kid-ui'
import { choices, extras, toyNames, type Round } from './pastimes'
import { stickerAt } from './stickers'

const oval=(x:number,y:number,rx:number,ry:number,fill:string)=>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`
const line=(d:string,color:string,width:number)=>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
const shape=(d:string,fill:string,edge='#987e65')=>`<path d="${d}" fill="${fill}" stroke="${edge}" stroke-width="2.1" stroke-linejoin="round"/>`
function buildPicture(round:Round):string {
  const {place,picks,targets}=round,step=picks.length
  switch(place){
    case 'school': {
      const staff=[0,1,2].map(i=>line(`M43 ${69+i*15}q111-22 221-3`,'#c5b797',1.6)).join('')
      const notes=picks.map((piece,i)=>stickerAt(piece,51+i*66,51-i%2*11,49)+line(`m${92+i*66} ${75-i%2*11}v-24l9 2`,'#819c8e',2.8)).join('')
      return staff+notes+stickerAt('drum',38,119,54,-6)+stickerAt('bell',125,120,52,8)+stickerAt('xylophone',200,110,67,-3)
    }
    case 'grand': {
      if(step===3) return oval(150,136,94,22,'#a9c5b7')+oval(150,132,87,17,'#f8e8c7')+stickerAt('fold',78,80,69,-6)+stickerAt('fold',146,79,69,8)+stickerAt('fold',114,94,71)
      const dough=oval(150,131,85,20,'#ccb290')+oval(150,123,86,22,'#f6ddb2')+oval(150,117,72,25,'#fff2cd')
      return step<2 ? dough+(step?stickerAt(picks[0],125,77,53):line('M123 114q26-8 53-1','#e7ca9f',2)) :
        oval(150,145,85,13,'#c0b497')+stickerAt('fold',88,47,123)
    }
    case 'mall':
      return oval(150,165,46,7,'#c5b1ae')+stickerAt('wafer',108,87,86)+
        picks.slice(0,2).map((piece,i)=>stickerAt(piece,111+i*3,75-i*28,80-i*3)).join('')+
        (step===3?stickerAt(picks[2],135,29,39,6):'')
    case 'market': {
      const target=targets[step]
      const card=target?`<g class="wish-fruit" role="img" aria-label="找${toyNames[target]}"><path d="M178 18h80q12 0 12 12v47q0 10-12 10h-46l-14 10 3-10h-23q-10 0-10-10V30q0-12 10-12Z" fill="#fffaf0" stroke="#c1bb99" stroke-width="2"/>${stickerAt(target,190,21,58)}</g>`:''
      const goods=picks.map((piece,i)=>stickerAt(piece,71+i*36,87-i%2*9,57,i*8-6)).join('')
      return oval(132,157,80,8,'#bfc2a4')+line('M74 117q9-88 97-7','#ac8861',7)+goods+
        shape('m66 119 125-1-12 32q-48 18-103-1Z','#deb07b')+line('M79 132q45 8 96-1m-88 11q39 6 79 0','#be9165',3)+card
    }
  }
}
const palette={school:['#f8e6bb','#efe0bc'],grand:['#e3e9d3','#ead5ba'],mall:['#f1dfe0','#ebcdbe'],market:['#dbe8cd','#e5d5aa']}
const outcome={school:'兔兔的歌',grand:'饺子出锅啦',mall:'做好啦',market:'装满啦'}
export function playTable(round:Round,melody:string[],hint=false) {
  const step=round.picks.length,done=step===3,{label}=extras[round.place],colors=palette[round.place]
  const smallButton=(action:string,symbol:string,label:string)=>button(action,icon(symbol,23),'table-tool',`aria-label="${label}" title="${label}"`)
  const drawing=`<svg viewBox="0 0 300 184" role="img" aria-label="${label}，已完成${step}步"><rect width="300" height="184" rx="15" fill="${colors[0]}"/><path d="M0 121q131-17 300-3v66H0Z" fill="${colors[1]}"/><g opacity=".34">${line('M13 161q55-5 78-1m117-8 71-2','#b19b80',1.1)}</g>${buildPicture(round)}</svg>`
  const listen=done&&round.place==='school'?button('round-song',icon('sound',23)+'听一听','table-cta','aria-label="听我的歌"'):''
  const actions=done?listen+button('round-restart',icon('replay',23)+'再玩','table-cta')+button('close',icon('check',23)+'好了','table-cta finish'):
    choices(round).map(key=>toy('round-pick',key,toyNames[key],`data-toy="${key}" aria-label="${toyNames[key]}"`)).join('')
  const music=round.place==='school'&&melody.length===3&&step===0?smallButton('round-song','sound','听我的歌'):''
  return `<div class="dialog-head"><h2>${done?outcome[round.place]:label}</h2><div class="table-tools">${music}${smallButton('round-hear','replay','再听一遍')}${smallButton('close','close','收起来')}</div></div>`+
    `<div class="play-table ${hint?'look-again':''}" data-pastime="${round.place}" data-step="${step}"><div class="table-picture">${drawing}</div>`+
    `<div class="beads" role="status" aria-live="polite" aria-label="完成了${step}步">${[0,1,2].map(i=>`<i class="${i<step?'filled':''}"></i>`).join('')}</div>`+
    `<div class="table-actions">${actions}</div></div>`
}
