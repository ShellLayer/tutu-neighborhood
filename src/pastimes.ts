import type { FamilyPlace as Place, Point } from './state'
import type { Cue } from './voice'

export type Pastime = 'blocks' | 'band' | 'dumplings' | 'sundae' | 'fruitBasket'
type ActivitySpot = {
  key: Pastime
  label: string
  point: Point
  bounds: [number, number, number, number]
  done: Cue
}
export const extras: Record<Place, ActivitySpot> = {
  home: { key:'blocks', label:'搭积木', point:[452,338], bounds:[382,208,129,104], done:'towerDone' },
  school: { key:'band', label:'小乐队', point:[454,333], bounds:[399,200,113,112], done:'songDone' },
  grand: { key:'dumplings', label:'包饺子', point:[151,428], bounds:[54,337,146,86], done:'dumplingDone' },
  mall: { key:'sundae', label:'做冰淇淋', point:[448,323], bounds:[381,181,124,132], done:'coneDone' },
  market: { key:'fruitBasket', label:'挑水果', point:[457,397], bounds:[385,303,135,87], done:'fruitDone' },
}
export const blockPieces = ['cube','arch','roof','dome']
export const instruments = ['drum','bell','xylophone']
const fruit = ['apple','pear','orange']
export const toyNames:Record<string,string> = {
  cube:'方块', arch:'拱门', roof:'尖屋顶', dome:'圆屋顶', drum:'小鼓', bell:'铃铛', xylophone:'木琴',
  greens:'青菜', corn:'玉米', fold:'捏一捏', steam:'蒸一蒸', berryScoop:'草莓球', vanillaScoop:'香草球',
  mintScoop:'薄荷球', berry:'草莓', cherry:'樱桃', apple:'苹果', pear:'梨', orange:'橘子',
}
export type Round = { place:Exclude<Place,'home'>; picks:string[]; targets:string[] }
export function newRound(place:Round['place']):Round {
  const targets = place==='market' ? [...fruit] : []
  for (let index=targets.length-1;index>0;index--) {
    const other=Math.floor(Math.random()*(index+1))
    const swap=targets[index]
    targets[index]=targets[other]
    targets[other]=swap
  }
  return {place,picks:[],targets}
}
export function choices(round:Round):string[] {
  const step=round.picks.length
  if (step>=3) return []
  switch (round.place) {
    case 'school': return instruments
    case 'grand': return [['greens','corn'],['fold'],['steam']][step]
    case 'mall': return step===2 ? ['berry','cherry'] : ['berryScoop','vanillaScoop','mintScoop']
    case 'market': return fruit
  }
}
export function cueFor(round:Round):Cue {
  const step=round.picks.length, activity=extras[round.place]
  if (step===3) return activity.done
  if (round.place==='grand') return (['dumplings','foldDough','steamDough'] as const)[step]
  if (round.place==='mall'&&step===2) return 'addFruit'
  if (round.place==='market') return ({apple:'findApple',pear:'findPear',orange:'findOrange'} as const)[round.targets[step] as 'apple'|'pear'|'orange']
  return activity.key
}
export function chooseToy(round:Round,toy:string):'miss'|'next'|'done'|'ignore' {
  if (!choices(round).includes(toy)) return 'ignore'
  if (round.place==='market' && round.targets[round.picks.length]!==toy) return 'miss'
  round.picks.push(toy)
  return round.picks.length===3 ? 'done' : 'next'
}
