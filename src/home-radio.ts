export const records=[
  {id:'morning',name:'小鸟早安',color:'#edb965',symbol:'sun'},
  {id:'rain',name:'雨点跳舞',color:'#80b3ac',symbol:'rain'},
  {id:'night',name:'月亮摇篮',color:'#ab96bd',symbol:'moon'},
] as const
const player=new Audio()
player.preload='none'
player.volume=.36
let current=0,revision=0
export const radio={
  player,
  selected:()=>current,
  async play(index=current){
    const request=++revision
    if(current!==index||!player.getAttribute('src')){
      player.src=import.meta.env.BASE_URL+'music/'+records[index].id+'.wav'
      current=index
    }
    if(player.ended)player.currentTime=0
    try{await player.play();return true}catch{return request!==revision}
  },
  pause(){revision++;player.pause()},
  stop(){this.pause();if(player.readyState)player.currentTime=0}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)radio.pause()})
window.addEventListener('pagehide',()=>radio.stop())
