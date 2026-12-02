// Heights are art-direction estimates. Read top and floor Y at the same
// depth in the 900 × 500 room artwork, then project a child standing there.
export type HeightReference = { floorY:number; topY:number; heightCm:number }

const childHeightCm = 98
const cameraEyeHeightCm = 138

export function childHeightAt(reference:HeightReference, floorY:number) {
  const referencePixels = reference.floorY - reference.topY
  const besideFurniture = referencePixels * childHeightCm / reference.heightCm
  return besideFurniture + (floorY - reference.floorY) * childHeightCm / cameraEyeHeightCm
}

// Use the body landmarks even when a hat or parasol extends beyond the head.
// The wardrobe's 724-unit standing portrait has its sole at 683. Both old and
// new saved outfits use this same frame, including its transparent margins.
export const walkingFigures = {
  tutu: {crown:2/420, sole:1, feet:[[-.13,-.035],[.10,0]]},
  princess: {crown:42/724, sole:683/724, feet:[[-.036,0],[.036,0]]}
} as const

export function spriteHeight(bodyHeight:number, figure:{crown:number;sole:number}) {
  return bodyHeight / (figure.sole - figure.crown)
}
