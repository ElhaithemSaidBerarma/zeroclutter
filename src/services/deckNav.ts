// Where tapping a deck goes (Decks screen and Home). Pro decks that are built open for Pro users.
import { router } from 'expo-router';

import type { DeckDef } from './decks';

export const openSwipeDeck = (deckId: string) => router.push({ pathname: '/swipe/[deckId]', params: { deckId } });

/** `pro` comes from useIsPro(), so a deck unlocks on screen the moment Pro is turned on. */
export function deckPress(deck: DeckDef, pro: boolean): (() => void) | undefined {
  if (deck.kind === 'soon') return undefined;
  if (deck.kind === 'pro') {
    if (!deck.ready || !pro) return () => router.push('/paywall');
    if (deck.id === 'duplicates') return () => router.push('/duplicates');
    return () => openSwipeDeck(deck.id);
  }
  return () => openSwipeDeck(deck.id);
}

/** A Pro deck the user can open right now (shows counts instead of "soon"). */
export const deckOpen = (deck: DeckDef, pro: boolean) =>
  deck.kind !== 'soon' && (deck.kind !== 'pro' || (!!deck.ready && pro));
