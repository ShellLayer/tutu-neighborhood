export const playtimeChoices=[10,15,20,30,45,60,0]

export function normalizePlaytime(value,now=Date.now()){
  const minutes=playtimeChoices.includes(value?.minutes)?value.minutes:0
  const remaining=value?.remaining
  const validSession=minutes>0&&typeof value?.startedAt==='number'&&Number.isFinite(value.startedAt)&&value.startedAt>0&&value.startedAt<=now+60000&&
    typeof remaining==='number'&&Number.isFinite(remaining)&&remaining>=0&&remaining<=minutes*60
  const breakRemaining=value?.breakRemaining
  const validBreak=typeof value?.breakStartedAt==='number'&&Number.isFinite(value.breakStartedAt)&&value.breakStartedAt>0&&value.breakStartedAt<=now+60000&&
    typeof breakRemaining==='number'&&Number.isFinite(breakRemaining)&&breakRemaining>=0&&breakRemaining<=1800
  return {minutes,startedAt:validSession?value.startedAt:0,remaining:validSession?remaining:0,breakStartedAt:validBreak?value.breakStartedAt:0,breakRemaining:validBreak?breakRemaining:0}
}

export function beginPlaytime(state,now=Date.now()){
  return {...state,startedAt:state.minutes?now:0,remaining:state.minutes*60,breakStartedAt:0,breakRemaining:0}
}

export function tickPlaytime(state,seconds,now=Date.now()){
  if(!Number.isFinite(seconds)||seconds<=0)return state
  if(state.breakStartedAt){
    const remaining=Math.max(0,state.breakRemaining-seconds)
    return remaining?{...state,breakRemaining:remaining}:beginPlaytime(state,now)
  }
  if(!state.startedAt||!state.minutes)return state
  const remaining=Math.max(0,state.remaining-seconds)
  return remaining?{...state,remaining}:{...state,remaining:0,breakStartedAt:now,breakRemaining:300}
}

export function formatPlaytime(seconds){
  const safe=Math.max(0,Math.ceil(seconds))
  return String(Math.floor(safe/60)).padStart(2,'0')+':'+String(safe%60).padStart(2,'0')
}
