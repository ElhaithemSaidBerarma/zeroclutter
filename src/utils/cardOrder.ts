// Card order setting (task 4.9, owner 2026-12-23). 'default' keeps each deck's own order (big videos
// and files biggest first, the rest newest first).
export type CardOrder = 'default' | 'newest' | 'oldest' | 'biggest' | 'random';
export const CARD_ORDERS: CardOrder[] = ['default', 'newest', 'oldest', 'biggest', 'random'];

/** Fisher-Yates on a copy: every order equally likely, the cached list is never changed. */
export function shuffle<T>(list: readonly T[], rand: () => number = Math.random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function orderItems<T extends { createdAt: number }>(
  list: readonly T[],
  order: CardOrder,
  size: (item: T) => number,
  rand: () => number = Math.random,
): T[] {
  switch (order) {
    case 'newest':
      return [...list].sort((a, b) => b.createdAt - a.createdAt);
    case 'oldest':
      return [...list].sort((a, b) => a.createdAt - b.createdAt);
    case 'biggest':
      return [...list].sort((a, b) => size(b) - size(a));
    case 'random':
      return shuffle(list, rand);
    default:
      return [...list];
  }
}
