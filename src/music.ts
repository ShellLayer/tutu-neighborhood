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
    const drum=instrument==='drum', bell=instrument==='bell'
    const hz=drum?196:bell?784:523.25, length=drum?0.19:bell?0.43:0.31
    const oscillator=context.createOscillator(), gain=context.createGain()
    oscillator.type=bell?'sine':'triangle'
    oscillator.frequency.setValueAtTime(hz,start)
    if(drum) oscillator.frequency.exponentialRampToValueAtTime(88,start+length)
    gain.gain.setValueAtTime(.0001,start)
    gain.gain.exponentialRampToValueAtTime(.13,start+.012)
    gain.gain.exponentialRampToValueAtTime(.0001,start+length)
    oscillator.connect(gain); gain.connect(context.destination)
    oscillator.onended=()=>{oscillator.disconnect();gain.disconnect()}
    oscillator.start(start); oscillator.stop(start+length+.02)
  } catch { return }
}
export function playSong(notes:string[],delay=0) {
  stopSong()
  notes.forEach((name,i)=>timers.push(window.setTimeout(()=>tapNote(name),delay+i*430)))
}
