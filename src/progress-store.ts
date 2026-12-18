import { fresh, restore, storageKey, type Save } from './state'
import { mergeProgress } from '../shared/merge-progress.mjs'

type Slot = { generation:string; revision:number; played:boolean; save:Save }
type Change = (current:Slot)=>Slot
type Access = (change?:Change)=>Promise<Slot>
const databaseName='tutu-neighborhood.progress'
const signalKey=databaseName+'.changed'

function legacy():Slot {
  let raw:string|null=null
  try { raw=localStorage.getItem(storageKey) } catch { /* First visit without storage. */ }
  let meta
  try { meta=raw && JSON.parse(raw) } catch { /* restore handles older or invalid data. */ }
  return {generation:meta?.generation || 'first',revision:meta?.revision || 0,played:meta?.played ?? !!raw,save:restore(raw)}
}

async function database():Promise<Access> {
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    const request=indexedDB.open(databaseName,1)
    request.onupgradeneeded=()=>request.result.createObjectStore('game')
    request.onsuccess=()=>resolve(request.result)
    request.onerror=()=>reject(request.error)
  })
  db.onversionchange=()=>db.close()
  return change=>new Promise<Slot>((resolve,reject)=>{
    const tx=db.transaction('game',change?'readwrite':'readonly')
    const store=tx.objectStore('game'), request=store.get('slot')
    let next:Slot, error:unknown
    request.onsuccess=()=>{
      try{
        const current:Slot=request.result || legacy()
        // Pre-expansion IndexedDB slots already contain the original five pins and the child's artwork.
        if(current.save.life.schoolTrip===undefined||current.save.life.clinic===undefined||
          !current.save.maps.demo.supermarket || current.save.life.kitchens?.home?.friedRice===undefined ||
          !current.save.maps.demo.gallery || !current.save.maps.demo.kidspark || !current.save.life.kitchens || !current.save.life.crafts || !current.save.life.lunches ||
          !Array.isArray(current.save.life.iceCreams)||!Array.isArray(current.save.life.candies)||current.save.life.bag.lunchbox===undefined){
          current.save=restore(JSON.stringify(current.save))
        }
        next=change ? change(current) : current
        if(change)store.put(next,'slot')
      }catch(cause){error=cause;tx.abort()}
    }
    tx.oncomplete=()=>resolve(next)
    tx.onabort=()=>reject(error || tx.error || Error('无法写入存档'))
    tx.onerror=()=>{ /* onabort delivers the final error. */ }
  })
}

export async function openProgress(apply:(slot:Slot)=>void, warn:(message:string)=>void, canRefresh:()=>boolean) {
  let access:Access
  try{
    access=await database()
    await access(current=>current) // Import the old localStorage save once, inside a transaction.
  }catch{
    access=async change=>{
      if(!change)return legacy()
      if(!navigator.locks)throw Error('浏览器无法保存，这次的进度只在本页保留。')
      return navigator.locks.request(databaseName,()=>{
        const next=change(legacy())
        localStorage.setItem(storageKey,JSON.stringify({...next.save,generation:next.generation,revision:next.revision,played:next.played}))
        return next
      })
    }
  }
  const initial=await access()
  let baseline=structuredClone(initial.save), generation=initial.generation, revision=initial.revision
  let pending=0, dirty=false, external=false
  const channel=typeof BroadcastChannel==='function' ? new BroadcastChannel(databaseName) : null
  function announce(){
    channel?.postMessage('changed')
    if(!channel)try{localStorage.setItem(signalKey,String(Date.now())+Math.random())}catch{}
  }
  async function refresh(force=false){
    if(pending || dirty || !canRefresh() || (!external && !force))return
    external=false
    try{
      const slot=await access()
      if(pending || dirty || !canRefresh()){external=true;return}
      if(slot.generation===generation && slot.revision<=revision)return
      generation=slot.generation;revision=slot.revision;baseline=structuredClone(slot.save);apply(slot)
    }catch{external=true}
  }
  const changed=()=>{external=true;void refresh()}
  channel?.addEventListener('message',changed)
  window.addEventListener('storage',event=>{if(event.key===signalKey || event.key===storageKey)changed()})
  window.addEventListener('pageshow',changed)
  window.addEventListener('focus',changed)
  function save(value:Save){
    const desired=structuredClone(value), expected=generation
    pending++;dirty=true
    // Each interaction queues its transaction immediately, including the last
    // stroke before closing a tab. Only a successful write advances baseline.
    return access(current=>{
      if(current.generation!==expected)throw new RangeError('另一页已清空存档。')
      try{return {...current,revision:current.revision+1,played:true,save:mergeProgress(baseline,desired,current.save)}}
      catch(error){throw new RangeError(error instanceof Error?error.message:'另一页刚更新了存档。',{cause:error})}
    }).then(slot=>{
      baseline=desired
      if(--pending===0){
        dirty=false
        if(canRefresh()){
          baseline=structuredClone(slot.save);revision=slot.revision;apply(slot)
        }else external=true
      }
      announce();void refresh();return true
    },error=>{
      pending--
      if(error instanceof RangeError){
        warn(error.message)
        if(!pending){dirty=false;external=true;revision=-1;void refresh()}
      }else warn('浏览器未能保存，作品暂留在本页。请腾出空间后再试。')
      return false
    })
  }
  async function reset(){
    const freshGeneration=Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-')
    const slot=await access(()=>({generation:freshGeneration,revision:0,played:false,save:fresh()}))
    // Older tabs continue to see the generation marker on the locks fallback.
    try{if(!JSON.parse(localStorage.getItem(storageKey)||'null')?.generation)localStorage.removeItem(storageKey)}catch{}
    generation=slot.generation;revision=0;baseline=structuredClone(slot.save);dirty=false;apply(slot);announce()
  }
  return {initial,save,reset,refresh:()=>refresh()}
}
