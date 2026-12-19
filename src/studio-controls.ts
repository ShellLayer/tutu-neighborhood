import type { Cue } from './voice'
import type { Memories, Place } from './state'

export type StudioActions={
  life:Memories; save:()=>Promise<boolean>; done:(cue:Cue,art:string)=>void; voice:(cue:Cue)=>void
  sound:()=>boolean; enableSound:()=>void
  travel?:(place:Place,part:number)=>void
}
export type Table=StudioActions & {
  body:HTMLElement; signal:AbortSignal
  clicks:(run:(key:string,button:HTMLButtonElement)=>void)=>void
}
export function saveCreation(t:Table, saved:()=>void){
  async function write(){
    t.body.inert=true
    const ok=await t.save()
    if(t.signal.aborted)return
    t.body.inert=false
    if(ok){saved();return}
    t.body.querySelectorAll('button').forEach(button=>{button.disabled=true})
    let retry=t.body.querySelector<HTMLButtonElement>('.save-again')
    if(!retry){
      retry=document.createElement('button');retry.className='studio-ok save-again'
      retry.textContent='再保存一次';retry.onclick=()=>void write();t.body.append(retry)
    }
    retry.disabled=false
  }
  void write()
}
export function control(key:string,name:string,art:string,attributes=''){
  return `<button type="button" data-studio="${key}" aria-label="${name}" ${attributes}>${art}</button>`
}
