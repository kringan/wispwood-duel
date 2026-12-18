// The screenshot scenes behind ?shot=start|play|win|lose. Each one plays the real rules forward
// from a fresh duel with a simple autopilot on both sides, so a frame is what a short game really
// looks like, and the same seed always stages the same frame. Nothing here fakes a board: the win
// and loss screens are reached by actually finishing a duel, a seed being tried until its duel
// ends the wanted way.
import { SCREEN_LOSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { choosePlayerMove } from './ai.js';
import { createRandom } from './random.js';

const MAX_ROUNDS = 26;

/** The hurried player: the first card it can afford, into the first lane that will take it. */
function hurriedMove(state) {
  const hand = state.you.hand;
  for (let index = 0; index < hand.length; index += 1) {
    const card = hand[index];
    if (card.cost > state.you.embers) continue;
    if (card.kind === 'creature') {
      const lane = state.you.board.findIndex((slot) => slot === null);
      if (lane !== -1) return { index, lane, target: null };
    } else {
      return { index, lane: 0, target: null };
    }
  }
  return null;
}

/** Play one full duel forward with a policy for the player, returning the world it leaves behind. */
function autoplay(world, hurried, stopRound = MAX_ROUNDS) {
  world.reset();
  let guard = 0;
  while (world.state.phase !== 'over' && world.state.round <= stopRound && guard < 800) {
    guard += 1;
    for (let plays = 0; plays < 8 && world.state.phase === 'play'; plays += 1) {
      const move = hurried ? hurriedMove(world.state) : choosePlayerMove(world.state);
      if (move === null || world.playCard('you', move.index, move.lane, move.target).length === 0) break;
    }
    if (world.state.phase !== 'play') break;
    world.endTurn();
    while (world.state.phase === 'foe') world.foeAct();
  }
  return world;
}

/** The world and screen for one named scene; any other name is the title. */
export function stageShot(name, world, seeds) {
  if (name !== 'play' && name !== 'win' && name !== 'lose') {
    world.reset();
    return { screen: SCREEN_TITLE, round: 1, life: world.state.you.life, foeLife: world.state.foe.life };
  }
  let staged = null;
  for (const seed of seeds) {
    // A fresh generator per seed: the world keeps its own deal, so a seed is replayed exactly.
    world.reseed?.(createRandom(seed));
    const played = autoplay(world, name === 'lose', name === 'play' ? 6 : MAX_ROUNDS);
    const state = played.state;
    if (name === 'play' && state.round >= 5 && state.phase !== 'over') {
      staged = { screen: SCREEN_PLAY };
      break;
    }
    if (name === 'win' && state.winner === 'you') {
      staged = { screen: SCREEN_WIN };
      break;
    }
    if (name === 'lose' && state.winner === 'foe') {
      staged = { screen: SCREEN_LOSE };
      break;
    }
  }
  if (staged === null) staged = { screen: SCREEN_PLAY };
  const state = world.state;
  return { screen: staged.screen, round: state.round, life: state.you.life, foeLife: state.foe.life };
}
