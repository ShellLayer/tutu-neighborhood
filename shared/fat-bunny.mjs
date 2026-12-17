export const fatBunnyTools=['computer','oven','stationery','printer3d','skateRack']
export const fatBunnyStaff=['bearChef','catLibrarian','monkeyMaker','dogCoach']
const itemKinds=new Set(['written','bought',undefined])

function safeCount(value){
  return typeof value==='number'&&Number.isFinite(value)&&value>=0?Math.min(100000000,Math.floor(value)):0
}

function validItem(item){
  return !!item&&typeof item.id==='string'&&item.id.length>0&&item.id.length<=100&&
    typeof item.title==='string'&&item.title.length>0&&item.title.length<=100&&
    typeof item.icon==='string'&&item.icon.length<=30&&typeof item.color==='string'&&item.color.length<=40&&
    typeof item.when==='number'&&Number.isFinite(item.when)&&item.when>=0&&
    typeof item.price==='number'&&Number.isInteger(item.price)&&item.price>=0&&item.price<=10000&&
    itemKinds.has(item.kind)
}

export function normalizeFatBunnyState(value,base,jobIds){
  const parsed=value&&typeof value==='object'&&!Array.isArray(value)?value:{}
  const flags=(group,keys)=>Object.fromEntries(keys.map(key=>[key,group?.[key]===true]))
  const items=list=>Array.isArray(list)?list.filter(validItem).slice(-24):[]
  const shift=parsed.activeShift
  const now=Date.now()
  const activeShift=shift&&typeof shift==='object'&&typeof shift.jobId==='string'&&jobIds.has(shift.jobId)&&
    typeof shift.jobName==='string'&&shift.jobName.length>0&&shift.jobName.length<=40&&
    typeof shift.jobIcon==='string'&&shift.jobIcon.length<=30&&
    typeof shift.startedAt==='number'&&Number.isFinite(shift.startedAt)&&shift.startedAt>0&&shift.startedAt<=now+60000&&
    typeof shift.durationSec==='number'&&Number.isFinite(shift.durationSec)&&shift.durationSec>=1&&shift.durationSec<=3600&&
    typeof shift.reward==='number'&&Number.isInteger(shift.reward)&&shift.reward>=0&&shift.reward<=10000&&
    typeof shift.minutes==='number'&&Number.isInteger(shift.minutes)&&shift.minutes>=1&&shift.minutes<=60
      ?{jobId:shift.jobId,jobName:shift.jobName,jobIcon:shift.jobIcon,startedAt:shift.startedAt,durationSec:shift.durationSec,reward:shift.reward,minutes:shift.minutes,
        ...(['distance','water','toilet','walk','stretch'].includes(shift.breakId)?{breakId:shift.breakId}:{})}
      :null
  return {
    ...base,
    coins:parsed.coins===undefined?base.coins:safeCount(parsed.coins),
    totalEarned:parsed.totalEarned===undefined?base.totalEarned:safeCount(parsed.totalEarned),
    restCount:safeCount(parsed.restCount),
    restMinutes:safeCount(parsed.restMinutes),
    tools:flags(parsed.tools,fatBunnyTools),
    staff:flags(parsed.staff,fatBunnyStaff),
    games:items(parsed.games),
    cakes:items(parsed.cakes),
    books:items(parsed.books),
    toys:items(parsed.toys),
    skateServed:safeCount(parsed.skateServed),
    activeShift,
  }
}
