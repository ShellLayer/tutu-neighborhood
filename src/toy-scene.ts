import type { Place } from './state'

// One painted backdrop per play theme, so every mini-game sits in a real place
// instead of a washed-out photograph of the room.
export type ToyTheme =
  | 'kitchen' | 'bathroom' | 'bedroom' | 'market' | 'shop' | 'school'
  | 'park' | 'forest' | 'ocean' | 'museum' | 'theater' | 'gallery'
  | 'stadium' | 'hospital' | 'sand' | 'rink' | 'home'

const roomThemes: Partial<Record<Place, ToyTheme[]>> = {
  home: ['home', 'bedroom', 'bathroom', 'kitchen', 'kitchen', 'bathroom', 'home'],
  school: ['school', 'school', 'bedroom', 'school', 'school', 'school', 'school'],
  grand: ['kitchen', 'kitchen', 'home', 'park'],
  mall: ['rink', 'shop', 'shop', 'shop'],
  market: ['market', 'shop', 'market', 'market'],
  kidspark: ['sand', 'park'],
  bisha: ['park', 'forest'],
  botanic: ['park', 'forest'],
  ersha: ['museum', 'gallery'],
}

const outingThemes: Partial<Record<Place, ToyTheme>> = {
  supermarket: 'shop', hospital: 'hospital', restaurant: 'kitchen',
  plaza: 'park', woods: 'forest', ocean: 'ocean', museum: 'museum',
  theater: 'theater', gallery: 'gallery', stadium: 'stadium',
}

export function toyTheme(place: Place, part: number, key = ''): ToyTheme {
  if (key === 'skateGame' || key === 'skate') return 'rink'
  if (key === 'sandCastle' || key === 'sandShells' || key === 'digFossil' && place === 'kidspark') return 'sand'
  if (key === 'growGreens' || key === 'gardenBugs' || key === 'waterFlowers' || key === 'arrangeFlowers' || key === 'pollinate' || key === 'butterflies' || key === 'lilyHop' || key === 'pondArt') return 'park'
  if (key === 'cacheNuts' || key === 'pineFind' || key === 'forestSong' || key === 'birdSong' || key === 'spotNest') return 'forest'
  if (key === 'reefSwim' || key === 'reefFind' || key === 'jellySong' || key === 'reefArt') return 'ocean'
  if (key === 'fossil' || key === 'pottery' || key === 'bronzeFind') return 'museum'
  if (key === 'orchestra' || key === 'concert' || key === 'puppetShow' || key === 'nightSky') return 'theater'
  if (key === 'landscape' || key === 'artHunt' || key === 'mixPaint' || key === 'paintGarden') return 'gallery'
  if (key === 'sprint' || key === 'shoot' || key === 'football' || key === 'trackMedal') return 'stadium'
  if (key === 'checkIn' || key === 'ticket' || key === 'findClinic' || key === 'heartbeat' || key === 'height' || key === 'doctorVisit' || key === 'eyeMatch' || key === 'clinicRest' || key === 'braveSticker') return 'hospital'
  const themed = roomThemes[place]
  if (themed && themed[part]) return themed[part]
  return outingThemes[place] ?? 'home'
}

export const toySceneURL = (theme: ToyTheme) =>
  import.meta.env.BASE_URL + 'toy-scenes/' + theme + '.webp'

// Postcards only need a small crop; the full 1170×658 painting stays for
// the game board. This keeps the first screen under the image budget.
export const toySceneThumbURL = (theme: ToyTheme) =>
  import.meta.env.BASE_URL + 'toy-scenes/thumbs/' + theme + '.webp'
