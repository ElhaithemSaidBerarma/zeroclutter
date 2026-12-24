// Garden v2 (task 6.7): weeds around Zitouna = new photos since the last clean. Pure, for tests.

export const PHOTOS_PER_WEED = 10;
export const MAX_WEEDS = 6;

/** How many weeds to draw for this many new photos (first weed from the first photo). */
export const weedsFor = (newPhotos: number) =>
  newPhotos <= 0 ? 0 : Math.min(MAX_WEEDS, Math.ceil(newPhotos / PHOTOS_PER_WEED));

/** Where weed i sits on the circle's lower edge, as left/top in a box of `size` (degrees from 200 to 340). */
export function weedSpot(i: number, count: number, size: number, weed: number) {
  const angle = ((count === 1 ? 270 : 200 + (140 * i) / (count - 1)) * Math.PI) / 180;
  const r = size / 2;
  return { left: r + r * Math.cos(angle) - weed / 2, top: r - r * Math.sin(angle) - weed / 2 };
}
