export const dailyPortrait = import.meta.env.BASE_URL + 'rooms/tutu-everyday.webp'

// The same standing figure and wardrobe items are used on both sides of the mirror.
export const dailyLook = {
  dress:-1, shoes:4, hair:4, makeup:0, headwear:0, mask:0, wings:0, accessory:0, scene:0
}
type Part = keyof typeof dailyLook
export type OutfitLook = Record<Part,number> & {colors?:Partial<Record<Part,number>>}
const parts = Object.keys(dailyLook) as Part[]

export function readLook(value:unknown):OutfitLook|null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string,unknown>
  const result = {...dailyLook} as OutfitLook
  for (const part of parts) {
    const n = raw[part]
    const min = part === 'dress' || part === 'shoes' ? -1 : 0
    if (typeof n !== 'number' || !Number.isInteger(n) || n < min || n > 999) return null
    result[part] = n
  }
  if (raw.colors && typeof raw.colors === 'object') {
    const colors = raw.colors as Record<string,unknown>
    result.colors = {}
    for (const part of parts) {
      const n = colors[part]
      if (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 99) result.colors[part] = n
    }
  }
  return result
}

export function isPortrait(value:unknown):value is string {
  return typeof value === 'string' && value.length <= 180000 &&
    /^data:image\/(?:webp|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
}
