import { dailyLook, dailyPortrait, isPortrait, readLook, type OutfitLook } from './portrait'

const legacyKey = 'tutu-neighborhood.outfit.1'
const outfitKey = 'tutu-neighborhood.outfit.2'
const handoffKey = 'tutu-neighborhood.departure.1'
const lookHandoffKey = 'tutu-neighborhood.departure-look.1'
type Outfit = {portrait:string; look:OutfitLook|null}

function restoreOutfit():Outfit|null {
  try {
    const saved = JSON.parse(localStorage.getItem(outfitKey) || 'null')
    if (isPortrait(saved?.portrait)) return {portrait:saved.portrait, look:readLook(saved.look)}
    const legacy = localStorage.getItem(legacyKey)
    if (isPortrait(legacy)) return {portrait:legacy, look:null}
  } catch { /* The wardrobe also works in memory. */ }
  return null
}
let worn = restoreOutfit()
let outfitSaved=true
export const outfitIsSaved=()=>outfitSaved
export const actorImage = () => worn?.portrait || dailyPortrait
export const currentLook = () => worn ? worn.look : dailyLook
export const hasOutfit = () => !!worn

export function changeBack() {
  worn = null
  try { localStorage.removeItem(outfitKey); localStorage.removeItem(legacyKey) } catch { /* In-memory play. */ }
}

export async function wearOutfit(value:unknown, look?:unknown, active=()=>true) {
  if (!isPortrait(value)) return false
  const image = new Image()
  image.src = value
  try { await image.decode() } catch { return false }
  if (!active() || image.naturalWidth > 420 || image.naturalHeight > 420) return false
  worn = {portrait:value, look:readLook(look)}
  try { localStorage.setItem(outfitKey,JSON.stringify(worn)); outfitSaved=true } catch { outfitSaved=false }
  if(outfitSaved)try{localStorage.removeItem(legacyKey)}catch{}
  return true
}

export async function takeDeparture() {
  const hash = location.hash
  if (hash !== '#tutu-dressed' && !hash.startsWith('#tutu-outfit=')) return false
  history.replaceState(history.state, '', location.pathname + location.search)
  let portrait:string|null = null, lookText:string|null = null
  try {
    if (hash === '#tutu-dressed') {
      portrait = sessionStorage.getItem(handoffKey)
      lookText = sessionStorage.getItem(lookHandoffKey)
      sessionStorage.removeItem(handoffKey)
      sessionStorage.removeItem(lookHandoffKey)
    } else {
      const [image,look] = hash.slice('#tutu-outfit='.length).split('&look=')
      portrait = decodeURIComponent(image)
      if (look) lookText = decodeURIComponent(look)
    }
  } catch { return false }
  let look:unknown
  try { if (lookText) look = JSON.parse(lookText) } catch { /* A portrait alone is a valid older outfit. */ }
  return wearOutfit(portrait,look)
}
