import { cutout } from './tour-art'

// Every icon the shop, rest and parent-settings screens show as a picture.
// Values are transparent watercolour cards in public/tour/.
const shopSymbols: Record<string, string> = {
  computer: 'computer', cake: 'cake', book: 'book', printer3d: 'printer3d', skate: 'skate',
  bear: 'bear', cat: 'cat', monkey: 'monkey', dog: 'dog',
  train: 'train', boat: 'boat', balloon: 'balloon', wheat: 'wheat', radio: 'radio',
  sunCloud: 'sunCloud', sun: 'sun', rainbow: 'rainbow', moon: 'moon',
  star: 'star', violin: 'violin', dino: 'dino', tree: 'tree', waterCup: 'waterCup',
  toilet: 'toilet', walk: 'walk', stretch: 'stretch',
  parcel: 'parcel', railTrack: 'railTrack', envelope: 'envelope', cloud: 'cloud',
  apple: 'apple', pear: 'pear', orangeFruit: 'orangeFruit', wind: 'wind', ear: 'ear', musicNote: 'musicNote',
  duck: 'duck', teddy: 'teddy', bunny: 'bunny', bluebird: 'bluebird', whale: 'whale',
  helmet: 'helmet', car: 'car', rocket: 'rocket', gamepad: 'gamepad', cakeSlice: 'cakeSlice',
  strawberry: 'strawberry', candle: 'candle', starrySky: 'starrySky', run: 'run',
  diamond: 'diamond', castle: 'castle', wave: 'wave', basket: 'basket', conch: 'conch',
  starfish: 'starfish', jam: 'jam', honey: 'honey', redDrum: 'redDrum', bell: 'bell',
  butterfly: 'butterfly', goldfish: 'goldfish', watering: 'watering', sunflower: 'sunflower',
  raincoat: 'raincoat', scarf: 'scarf', cart: 'cart', jar: 'jar', lantern: 'lantern',
  mirrorIcon: 'mirrorIcon', bubbles: 'bubbles', telescope: 'telescope', wagon: 'wagon',
  foot: 'foot', heart: 'heart', leaf: 'leaf', handHold: 'handHold', backpack: 'backpack',
  waveHand: 'waveHand',
  patientBook: 'patientBook', coin: 'coin', ice: 'ice', lollipop: 'lollipop', noodles: 'noodles',
  dumpling: 'dumpling', dinner: 'dinner', tomato: 'tomato', cabbage: 'cabbage', slide: 'slide',
  milk: 'waterCup', giftBox: 'giftBox', camera: 'camera', palette: 'palette', painting: 'painting',
  brush: 'brush', blocks: 'blocks', chick: 'chick', panda: 'panda', dogCoach: 'dog',
  paw: 'paw', gear: 'gear', medal: 'medal',
}

export const shopArt = (name: string, cls = '') => {
  const art = Object.hasOwn(shopSymbols, name) ? shopSymbols[name] : ''
  const klass = 'shop-art' + (cls ? ' ' + cls : '')
  return art
    ? `<span class="${klass}">${cutout(art)}</span>`
    : `<span class="${klass}">${name}</span>`
}
