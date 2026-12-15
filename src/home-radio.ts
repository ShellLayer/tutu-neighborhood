export const records=[
  {id:'morning',name:'小鸟早安',color:'#edb965',symbol:'sun'},
  {id:'rain',name:'雨点跳舞',color:'#80b3ac',symbol:'rain'},
  {id:'night',name:'月亮摇篮',color:'#ab96bd',symbol:'moon'},
] as const
const player=new Audio()
player.preload='none'
const baseVolume=.36
const duckedVolume=.1
player.volume=baseVolume
let current=0,currentId:string=records[0].id,revision=0,ducked=false,fadeFrame=0
function targetVolume(){return ducked?duckedVolume:baseVolume}
function cancelFade(){
  if(!fadeFrame)return
  cancelAnimationFrame(fadeFrame)
  fadeFrame=0
}
function applyVolume(instant=false){
  cancelFade()
  const goal=targetVolume()
  if(instant||document.hidden||player.paused||typeof requestAnimationFrame!=='function'){
    player.volume=goal
    return
  }
  const startVolume=player.volume
  if(Math.abs(startVolume-goal)<.005){player.volume=goal;return}
  const startTime=performance.now()
  const duration=ducked?120:220
  const step=(now:number)=>{
    const progress=Math.min(1,(now-startTime)/duration)
    player.volume=startVolume+(goal-startVolume)*progress
    if(progress<1)fadeFrame=requestAnimationFrame(step)
    else fadeFrame=0
  }
  fadeFrame=requestAnimationFrame(step)
}
export const radio={
  player,
  selected:()=>current,
  currentId:()=>currentId,
  setDucked(next:boolean){
    if(ducked===next)return
    ducked=next
    applyVolume()
  },
  async play(index=current){
    const request=++revision
    if(current!==index||!player.getAttribute('src')){
      player.src=import.meta.env.BASE_URL+'music/'+records[index].id+'.mp3'
      current=index
      currentId=records[index].id
    }
    if(player.ended)player.currentTime=0
    applyVolume(true)
    try{await player.play();return true}catch{return request!==revision}
  },
  async playSource(id:string,url:string){
    const request=++revision
    const builtInIndex=records.findIndex(r=>r.id===id)
    if(builtInIndex>=0)current=builtInIndex
    if(currentId!==id||player.getAttribute('src')!==url){
      player.src=url
      currentId=id
    }
    if(player.ended)player.currentTime=0
    applyVolume(true)
    try{await player.play();return true}catch{return request!==revision}
  },
  pause(){revision++;cancelFade();player.pause()},
  stop(){this.pause();if(player.readyState)player.currentTime=0}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)radio.pause()})
window.addEventListener('pagehide',()=>radio.stop())
