// The sigil book: every card of Wispwood Duel with its cost, its numbers and the one effect it
// carries. A card is plain data, so the world can copy one into a hand or a lane and the renderer
// can draw any of them from the same fields. Effects are named, never functions: the world owns
// the code that runs them (world.js), so a card stays a small record that a screenshot can show.

/** The four suits, each a colour and a shape (render.js draws the shape). */
export const SUIT_LIST = ['bloom', 'ember', 'dew', 'thorn'];

/**
 * what each effect does, in the card's own words (the short line the card face shows):
 *  draw  - draw that many cards
 *  heal  - restore that much life to its caster
 *  bite  - deal that much damage to one enemy creature
 *  bolt  - deal that much damage to the foe Warden
 *  grow  - give one friendly creature +atk/+hp
 *  bloom - deal that much damage to every enemy creature in one lane
 *  spark - gains 1 extra attack for each other card of its suit played this turn
 *  ember - at the start of its owner's turn, gain that many embers
 *  regen - at the start of its owner's turn, restore that much life
 *  ward  - takes that much less damage from every strike
 *  slip  - ignores the creature facing it and strikes the Warden
 */
export const CARDS = [
  // ---- creatures ----
  { id: 'glimmer-moth', name: 'Glimmer Moth', suit: 'dew', kind: 'creature', cost: 1, atk: 1, hp: 2, effect: 'draw', n: 1, text: 'Flutter: draw a card.' },
  { id: 'bramble-cub', name: 'Bramble Cub', suit: 'thorn', kind: 'creature', cost: 1, atk: 2, hp: 1, effect: null, n: 0, text: 'Small, sharp, and always hungry.' },
  { id: 'ember-fox', name: 'Ember Fox', suit: 'ember', kind: 'creature', cost: 2, atk: 2, hp: 2, effect: 'spark', n: 1, text: 'Kindled: +1 attack for each other Ember card played this turn.' },
  { id: 'dew-toad', name: 'Dew Toad', suit: 'dew', kind: 'creature', cost: 2, atk: 1, hp: 4, effect: 'regen', n: 1, text: 'Sip: restore 1 life at the start of your turn.' },
  { id: 'bloom-stag', name: 'Bloom Stag', suit: 'bloom', kind: 'creature', cost: 3, atk: 3, hp: 3, effect: 'heal', n: 2, text: 'Antlers of green: restore 2 life.' },
  { id: 'hollow-hare', name: 'Hollow Hare', suit: 'thorn', kind: 'creature', cost: 2, atk: 3, hp: 1, effect: 'slip', n: 0, text: 'Slips past the creature facing it.' },
  { id: 'lantern-wisp', name: 'Lantern Wisp', suit: 'bloom', kind: 'creature', cost: 1, atk: 0, hp: 3, effect: 'ember', n: 1, text: 'Glow: gain 1 ember at the start of your turn.' },
  { id: 'thornback-boar', name: 'Thornback Boar', suit: 'thorn', kind: 'creature', cost: 3, atk: 4, hp: 2, effect: null, n: 0, text: 'It charges whatever stands in its lane.' },
  { id: 'moonlit-owl', name: 'Moonlit Owl', suit: 'dew', kind: 'creature', cost: 3, atk: 2, hp: 4, effect: 'bite', n: 2, text: 'Screech: deal 2 damage to the creature facing it.' },
  { id: 'mossback-turtle', name: 'Mossback Turtle', suit: 'dew', kind: 'creature', cost: 3, atk: 2, hp: 5, effect: 'ward', n: 1, text: 'Shell: takes 1 less damage.' },
  { id: 'ancient-treant', name: 'Ancient Treant', suit: 'bloom', kind: 'creature', cost: 5, atk: 5, hp: 6, effect: null, n: 0, text: 'It has stood here since before the moon.' },
  { id: 'ember-imp', name: 'Ember Imp', suit: 'ember', kind: 'creature', cost: 2, atk: 3, hp: 1, effect: 'bolt', n: 1, text: 'Mischief: deal 1 damage to the foe Warden.' },
  // ---- spells ----
  { id: 'sunfleck', name: 'Sunfleck', suit: 'bloom', kind: 'spell', cost: 1, atk: 0, hp: 0, effect: 'heal', n: 4, text: 'Restore 4 life.' },
  { id: 'emberlash', name: 'Emberlash', suit: 'ember', kind: 'spell', cost: 1, atk: 0, hp: 0, effect: 'bite', n: 3, text: 'Deal 3 damage to a creature.' },
  { id: 'dewdrop', name: 'Dewdrop', suit: 'dew', kind: 'spell', cost: 1, atk: 0, hp: 0, effect: 'drip', n: 2, text: 'Restore 2 life and draw a card.' },
  { id: 'bramble-snare', name: 'Bramble Snare', suit: 'thorn', kind: 'spell', cost: 2, atk: 0, hp: 0, effect: 'bloom', n: 2, text: 'Deal 2 damage to every enemy creature in one lane.' },
  { id: 'wild-growth', name: 'Wild Growth', suit: 'bloom', kind: 'spell', cost: 2, atk: 0, hp: 0, effect: 'grow', n: 2, text: 'Give a friendly creature +2/+2.' },
  { id: 'foxfire', name: 'Foxfire', suit: 'ember', kind: 'spell', cost: 2, atk: 0, hp: 0, effect: 'flare', n: 2, text: 'Deal 2 damage to the foe Warden and 1 to each foe creature.' },
];

export const CARD_BY_ID = {};
for (const card of CARDS) CARD_BY_ID[card.id] = card;

/** Two copies of every card make one 36-card deck; the world deals from it. */
export function deckList() {
  const list = [];
  for (const card of CARDS) for (let copy = 0; copy < 2; copy += 1) list.push(card.id);
  return list;
}
