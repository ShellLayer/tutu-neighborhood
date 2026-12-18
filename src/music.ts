import { connectAudio } from './audio-space'

let context:AudioContext|undefined
const timers:number[]=[]
export function stopSong() {
  for (const timer of timers) clearTimeout(timer)
  timers.length=0
}
export function tapNote(instrument:string) {
  try {
    context ||= new AudioContext()
    if (context.state==='suspended') void context.resume().catch(()=>{})
    const start=context.currentTime
    if(instrument==='coo'||instrument==='chirp'||instrument==='trill'){
      const pitch=instrument==='coo'?360:instrument==='chirp'?1240:1770
      for(let i=0;i<(instrument==='trill'?3:2);i++){
        const at=start+i*.14,osc=context.createOscillator(),gain=context.createGain()
        osc.frequency.setValueAtTime(pitch,at)
        osc.frequency.exponentialRampToValueAtTime(pitch*(instrument==='coo'?.78:1.38),at+.115)
        gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.08,at+.025)
        gain.gain.exponentialRampToValueAtTime(.0001,at+.135)
        osc.connect(gain);connectAudio(context,gain);osc.start(at);osc.stop(at+.14)
      }
      return
    }
    const drum=instrument==='drum', bell=instrument==='bell'
    const hz=drum?196:bell?784:instrument==='piano'?392:instrument==='violin'?659.25:523.25, length=drum?0.19:bell?0.43:0.31
    const oscillator=context.createOscillator(), gain=context.createGain()
    oscillator.type=bell||instrument==='piano'?'sine':'triangle'
    oscillator.frequency.setValueAtTime(hz,start)
    if(drum) oscillator.frequency.exponentialRampToValueAtTime(88,start+length)
    gain.gain.setValueAtTime(.0001,start)
    gain.gain.exponentialRampToValueAtTime(.13,start+(instrument==='violin'?.09:.012))
    gain.gain.exponentialRampToValueAtTime(.0001,start+length)
    oscillator.connect(gain); connectAudio(context,gain)
    oscillator.onended=()=>{oscillator.disconnect();gain.disconnect()}
    oscillator.start(start); oscillator.stop(start+length+.02)
  } catch { return }
}
export function playSong(notes:string[],delay=0) {
  stopSong()
  notes.forEach((name,i)=>timers.push(window.setTimeout(()=>tapNote(name),delay+i*430)))
}
