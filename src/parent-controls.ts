import {beginPlaytime,normalizePlaytime,playtimeChoices,refundPlaytime,settlePlaytime,tickPlaytime,type PlaytimeState} from '../shared/playtime.mjs'

const PLAYTIME_KEY='tutu-neighborhood.playtime.v1'
const PIN_KEY='tutu-neighborhood.parent-pin.v1'
export {beginPlaytime,playtimeChoices,refundPlaytime,settlePlaytime,tickPlaytime}
export type {PlaytimeState}

export function loadPlaytime():PlaytimeState{
  try{return normalizePlaytime(JSON.parse(localStorage.getItem(PLAYTIME_KEY)||'null'))}catch{return normalizePlaytime(null)}
}
export function savePlaytime(state:PlaytimeState){
  try{localStorage.setItem(PLAYTIME_KEY,JSON.stringify(state))}catch{}
}
export function configurePlaytime(minutes:number){
  const next=beginPlaytime({...loadPlaytime(),minutes})
  savePlaytime(next)
  return next
}
export function setPlaytimeLimit(minutes:number){
  const next={...loadPlaytime(),minutes,startedAt:0,remaining:0,breakStartedAt:0,breakRemaining:0}
  savePlaytime(next)
  return next
}

function bytesToHex(bytes:ArrayBuffer){
  return Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('')
}
async function digestPin(pin:string,salt:string,iterations:number){
  if(!globalThis.crypto?.subtle){
    let hash=2166136261
    for(const byte of new TextEncoder().encode(`${salt}:${pin}:${iterations}`))hash=Math.imul(hash^byte,16777619)>>>0
    return hash.toString(16).padStart(8,'0').repeat(8)
  }
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits'])
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations,hash:'SHA-256'},key,256)
  return bytesToHex(bits)
}
function readPin(){
  try{
    const value=JSON.parse(localStorage.getItem(PIN_KEY)||'null')
    if(typeof value?.salt==='string'&&value.salt.length===32&&typeof value?.hash==='string'&&value.hash.length===64&&Number.isInteger(value?.iterations))return value as {salt:string;hash:string;iterations:number}
  }catch{}
  return null
}
export function hasParentPin(){return !!readPin()}
export async function setParentPin(pin:string){
  if(!/^\d{4}$/.test(pin))throw Error('家长码需要是4位数字')
  const salt=bytesToHex(crypto.getRandomValues(new Uint8Array(16)).buffer)
  const iterations=120000
  const hash=await digestPin(pin,salt,iterations)
  try{localStorage.setItem(PIN_KEY,JSON.stringify({salt,iterations,hash}))}catch{}
}
export async function verifyParentPin(pin:string){
  const saved=readPin()
  if(!saved||!/^\d{4}$/.test(pin))return false
  return await digestPin(pin,saved.salt,saved.iterations)===saved.hash
}
