import type { Cue } from './voice'
import type { Memories } from './state'

export type StudioActions={
  life:Memories; save:()=>void; done:(cue:Cue,art:string)=>void; voice:(cue:Cue)=>void
  sound:()=>boolean; enableSound:()=>void
}
export type Table=StudioActions & {
  body:HTMLElement; signal:AbortSignal
  clicks:(run:(key:string,button:HTMLButtonElement)=>void)=>void
}
export function control(key:string,name:string,art:string,attributes=''){
  return `<button type="button" data-studio="${key}" aria-label="${name}" ${attributes}>${art}</button>`
}
