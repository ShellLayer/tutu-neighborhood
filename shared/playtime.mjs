export const playtimeChoices=[10,15,20,30,45,60,0]
export const BREAK_SECONDS=300
export const IDLE_PAUSE_SECONDS=300

export function normalizePlaytime(value,now=Date.now()){
  const minutes=playtimeChoices.includes(value?.minutes)?value.minutes:0
  const remaining=value?.remaining
  const validSession=minutes>0&&typeof value?.startedAt==='number'&&Number.isFinite(value.startedAt)&&value.startedAt>0&&value.startedAt<=now+60000&&
    typeof remaining==='number'&&Number.isFinite(remaining)&&remaining>=0&&remaining<=minutes*60
  const validBreak=typeof value?.breakStartedAt==='number'&&Number.isFinite(value.breakStartedAt)&&value.breakStartedAt>0&&value.breakStartedAt<=now+60000&&
    typeof value?.breakRemaining==='number'&&Number.isFinite(value.breakRemaining)&&value.breakRemaining>=0
  // The break runs on wall-clock time, so leaving the tab open or closing it
  // still lets the rest finish. It never starts the next round by itself.
  const breakRemaining=validBreak?Math.max(0,Math.min(BREAK_SECONDS,BREAK_SECONDS-(now-value.breakStartedAt)/1000)):0
  return {minutes,startedAt:validSession?value.startedAt:0,remaining:validSession?remaining:0,breakStartedAt:validBreak?value.breakStartedAt:0,breakRemaining}
}

export function beginPlaytime(state,now=Date.now()){
  return {...state,startedAt:state.minutes?now:0,remaining:state.minutes*60,breakStartedAt:0,breakRemaining:0}
}

export function tickPlaytime(state,seconds,now=Date.now()){
  if(state.breakStartedAt){
    const remaining=Math.max(0,BREAK_SECONDS-(now-state.breakStartedAt)/1000)
    if(Math.ceil(remaining)===Math.ceil(state.breakRemaining))return state
    return {...state,breakRemaining:remaining}
  }
  if(!Number.isFinite(seconds)||seconds<=0)return state
  if(!state.startedAt||!state.minutes)return state
  const remaining=Math.max(0,state.remaining-seconds)
  return remaining?{...state,remaining}:{...state,remaining:0,breakStartedAt:now,breakRemaining:300}
}

// Time that was counted while the child was already walking away is given
// back once the idle pause starts. A refund never exceeds the session limit
// and is ignored during the mandatory break, which runs on wall-clock time.
export function refundPlaytime(state,seconds){
  if(state.breakStartedAt||!state.startedAt||!state.minutes)return state
  const refund=Math.max(0,Math.min(Number(seconds)||0,state.minutes*60-state.remaining))
  return refund?{...state,remaining:state.remaining+refund}:state
}

// One guard tick: optionally refund the idle window, then advance either the
// play clock or the break clock. Keeping this pure makes the timing rules
// testable without waiting five real minutes.
export function settlePlaytime(state,{seconds=0,refund=0,now=Date.now()}={}){
  return tickPlaytime(refund>0?refundPlaytime(state,refund):state,seconds,now)
}

export function formatPlaytime(seconds){
  const safe=Math.max(0,Math.ceil(seconds))
  return String(Math.floor(safe/60)).padStart(2,'0')+':'+String(safe%60).padStart(2,'0')
}
