import { walkingFigures } from './room-scale'

const outfitKey = 'tutu-neighborhood.outfit.1'
const handoffKey = 'tutu-neighborhood.departure.1'
const defaultActor = import.meta.env.BASE_URL + 'rooms/tutu.webp'

function isPortrait(value:unknown):value is string {
  return typeof value === 'string' && value.length <= 180000 &&
    /^data:image\/(?:webp|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
}

let worn = ''
try {
  const previous = localStorage.getItem(outfitKey)
  if (isPortrait(previous)) worn = previous
} catch { /* A private browsing session can still wear an outfit. */ }

export const actorImage = () => worn || defaultActor
export const hasOutfit = () => Boolean(worn)
export const actorFigure = () => worn ? walkingFigures.princess : walkingFigures.tutu

export function changeBack() {
  worn = ''
  try { localStorage.removeItem(outfitKey) } catch { /* In-memory play. */ }
}

export async function wearOutfit(value:unknown) {
  if (!isPortrait(value)) return false
  const portrait = new Image()
  portrait.src = value
  try { await portrait.decode() } catch { return false }
  if (portrait.naturalWidth > 420 || portrait.naturalHeight > 420) return false
  worn = value
  try { localStorage.setItem(outfitKey, worn) } catch { /* Keep it for this visit. */ }
  return true
}

export async function takeDeparture() {
  const hash = location.hash
  if (hash !== '#tutu-dressed' && !hash.startsWith('#tutu-outfit=')) return false
  history.replaceState(history.state, '', location.pathname + location.search)
  let portrait:string|null
  try {
    if (hash === '#tutu-dressed') {
      portrait = sessionStorage.getItem(handoffKey)
      sessionStorage.removeItem(handoffKey)
    } else portrait = decodeURIComponent(hash.slice('#tutu-outfit='.length))
  } catch { return false }
  return wearOutfit(portrait)
}
