// The duel's rules and state, with no drawing and no browser in it: two Wardens, their life,
// embers, hands and four lanes each, and every effect a card can carry. Actions return a list of
// events ({ type, ... }) that the caller turns into motion and sound, so the world knows nothing
// about screens. A seeded random deals every shuffle, so a seed replays the same duel exactly.
import { CARD_BY_ID, deckList } from './cards.js';
import { START, TABLE } from './config.js';
import { chooseIntent } from './ai.js';

/** Event kinds the renderer and the sound board listen for. */
export const EVENT = {
  PLAY: 'play',
  CAST: 'cast',
  STRIKE: 'strike',
  DAMAGE: 'damage',
  HEAL: 'heal',
  DEATH: 'death',
  DRAW: 'draw',
  INTENT: 'intent',
  TURN: 'turn',
  OVER: 'over',
  LOG: 'log',
};

const SIDES = ['you', 'foe'];

function shuffle(list, random) {
  for (let index = list.length - 1; index > 0; index -= 1) {
    const pick = Math.floor(random() * (index + 1));
    const held = list[index];
    list[index] = list[pick];
    list[pick] = held;
  }
  return list;
}

/** A fresh copy of a card, ready for a hand or a lane. */
function makeCard(cardId, uid) {
  const def = CARD_BY_ID[cardId];
  return {
    uid,
    cardId,
    name: def.name,
    suit: def.suit,
    kind: def.kind,
    cost: def.cost,
    atk: def.atk,
    hp: def.hp,
    maxHp: def.hp,
    effect: def.effect,
    n: def.n,
    text: def.text,
    ward: def.effect === 'ward' ? def.n : 0,
    slip: def.effect === 'slip',
    ember: def.effect === 'ember' ? def.n : 0,
    regen: def.effect === 'regen' ? def.n : 0,
  };
}

/** The card facing `side`'s creature in `lane`, or null when the lane is empty. */
export function facing(state, side, lane) {
  const other = side === 'you' ? 'foe' : 'you';
  return state[other].board[lane];
}

/** Every creature on one side, with its lane, in lane order. */
export function creatures(state, side) {
  const out = [];
  state[side].board.forEach((creature, lane) => {
    if (creature !== null) out.push({ lane, creature });
  });
  return out;
}

export function createWorld(random) {
  let nextUid = 1;
  const state = {
    random,
    round: 1,
    turn: 'you',
    phase: 'play',
    winner: null,
    intent: null,
    foeStep: 0,
    playedThisTurn: { you: {}, foe: {} },
    log: [],
    you: newSide(),
    foe: newSide(),
  };

  function newSide() {
    return {
      life: START.life,
      embers: 0,
      emberCap: START.embers,
      hand: [],
      deck: [],
      board: new Array(TABLE.lanes).fill(null),
      fatigue: 0,
    };
  }

  function say(text) {
    state.log.push(text);
    if (state.log.length > 6) state.log.shift();
    return { type: EVENT.LOG, text };
  }

  function draw(side, events) {
    const player = state[side];
    if (player.hand.length >= START.handLimit) return;
    if (player.deck.length === 0) {
      player.fatigue += 1;
      damageFace(side, player.fatigue, events);
      return;
    }
    const card = makeCard(player.deck.pop(), nextUid++);
    player.hand.push(card);
    events.push({ type: EVENT.DRAW, side, cardId: card.cardId });
  }

  function damageFace(side, amount, events) {
    const player = state[side];
    player.life = Math.max(0, player.life - amount);
    events.push({ type: EVENT.DAMAGE, side, amount, face: true });
    if (player.life === 0) finish(side === 'you' ? 'foe' : 'you', events);
  }

  function healFace(side, amount, events) {
    const player = state[side];
    const before = player.life;
    player.life = Math.min(START.life, player.life + amount);
    if (player.life !== before) events.push({ type: EVENT.HEAL, side, amount: player.life - before });
  }

  function hurtCreature(side, lane, creature, amount, events) {
    const taken = Math.max(0, amount - creature.ward);
    creature.hp -= taken;
    events.push({ type: EVENT.STRIKE, side, lane, amount: taken, cardId: creature.cardId });
    if (creature.hp <= 0) {
      state[side].board[lane] = null;
      events.push({ type: EVENT.DEATH, side, lane, cardId: creature.cardId });
    }
  }

  function finish(winner, events) {
    state.phase = 'over';
    state.winner = winner;
    events.push({ type: EVENT.OVER, winner });
    events.push(say(winner === 'you' ? 'The Hollow Warden yields.' : 'Your lantern gutters out.'));
  }

  function emberCapForRound() {
    return Math.min(START.emberCap, START.embers + Math.floor((state.round - 1) / 2));
  }

  function startTurn(side, events) {
    state.turn = side;
    state.phase = side === 'you' ? 'play' : 'foe';
    state.playedThisTurn[side] = {};
    const player = state[side];
    player.emberCap = emberCapForRound();
    player.embers = player.emberCap;
    for (const { creature } of creatures(state, side)) {
      if (creature.ember) player.embers = Math.min(START.emberCap + 2, player.embers + creature.ember);
      if (creature.regen) healFace(side, creature.regen, events);
    }
    draw(side, events);
    events.push({ type: EVENT.TURN, side });
    events.push(say(side === 'you' ? `Round ${state.round}: your turn.` : 'The Hollow Warden stirs.'));
    if (side === 'foe') {
      state.intent = chooseIntent(state);
      if (state.intent !== null) events.push({ type: EVENT.INTENT, ...state.intent });
    }
  }

  function spend(side, card) {
    state[side].embers -= card.cost;
    state.playedThisTurn[side][card.suit] = (state.playedThisTurn[side][card.suit] ?? 0) + 1;
  }

  function putCreature(side, lane, card, events) {
    const board = state[side].board;
    if (board[lane] !== null) return false;
    if (card.effect === 'spark') {
      const embersPlayed = state.playedThisTurn[side].ember ?? 0;
      card.atk += embersPlayed;
    }
    board[lane] = card;
    events.push({ type: EVENT.PLAY, side, lane, cardId: card.cardId });
    events.push(say(`${side === 'you' ? 'You play' : 'The Hollow Warden plays'} ${card.name} in lane ${lane + 1}.`));
    // A creature's first breath: what its card text promises when it arrives.
    if (card.effect === 'draw') draw(side, events);
    else if (card.effect === 'heal') healFace(side, card.n, events);
    else if (card.effect === 'bolt') damageFace(side === 'you' ? 'foe' : 'you', card.n, events);
    else if (card.effect === 'bite') {
      const target = facing(state, side, lane);
      if (target !== null) hurtCreature(side === 'you' ? 'foe' : 'you', lane, target, card.n, events);
    }
    return true;
  }

  function castSpell(side, card, lane, targetUid, events) {
    const other = side === 'you' ? 'foe' : 'you';
    events.push({ type: EVENT.CAST, side, cardId: card.cardId });
    events.push(say(`${side === 'you' ? 'You cast' : 'The Hollow Warden casts'} ${card.name}.`));
    if (card.effect === 'heal') healFace(side, card.n, events);
    else if (card.effect === 'drip') {
      healFace(side, card.n, events);
      draw(side, events);
    } else if (card.effect === 'bite') {
      for (const { lane: at, creature } of creatures(state, other)) {
        if (creature.uid === targetUid) {
          hurtCreature(other, at, creature, card.n, events);
          break;
        }
      }
    } else if (card.effect === 'bloom') {
      const victim = state[other].board[lane];
      if (victim !== null) hurtCreature(other, lane, victim, card.n, events);
    } else if (card.effect === 'grow') {
      for (const { creature } of creatures(state, side)) {
        if (creature.uid === targetUid) {
          creature.atk += card.n;
          creature.hp += card.n;
          creature.maxHp += card.n;
        }
      }
    } else if (card.effect === 'flare') {
      damageFace(other, card.n, events);
      for (const { lane: at, creature } of creatures(state, other)) {
        if (state.phase === 'over') break;
        hurtCreature(other, at, creature, 1, events);
      }
    }
  }

  /** Whether the card at `handIndex` can be played now, and what it still needs. */
  function canPlay(side, handIndex) {
    if (state.phase === 'over' || state.turn !== side) return { ok: false };
    const card = state[side].hand[handIndex];
    if (!card || card.cost > state[side].embers) return { ok: false };
    if (card.kind === 'creature') {
      return state[side].board.some((slot) => slot === null) ? { ok: true, card } : { ok: false };
    }
    return { ok: true, card };
  }

  /** Play the card at `handIndex`; `lane` and `targetUid` say where it goes. */
  function playCard(side, handIndex, lane = 0, targetUid = null) {
    const check = canPlay(side, handIndex);
    if (!check.ok) return [];
    const card = state[side].hand[handIndex];
    const events = [];
    if (card.kind === 'creature') {
      if (!putCreature(side, lane, card, events)) return [];
    } else {
      castSpell(side, card, lane, targetUid, events);
    }
    spend(side, card);
    state[side].hand.splice(handIndex, 1);
    return events;
  }

  function strikeLane(side, lane, events) {
    const creature = state[side].board[lane];
    if (!creature) return;
    const other = side === 'you' ? 'foe' : 'you';
    const defender = creature.slip ? null : state[other].board[lane];
    if (defender !== null && defender !== undefined) {
      hurtCreature(other, lane, defender, creature.atk, events);
    } else if (state.phase !== 'over') {
      damageFace(other, creature.atk, events);
    }
  }

  function endTurn() {
    if (state.phase !== 'play') return [];
    const events = [];
    for (let lane = 0; lane < TABLE.lanes && state.phase !== 'over'; lane += 1) strikeLane('you', lane, events);
    if (state.phase !== 'over') {
      state.foeStep = 0;
      startTurn('foe', events);
    }
    return events;
  }

  /**
   * One beat of the Hollow Warden's turn: 0 plays its readied card, 1..lanes strike, then the
   * next round begins. The caller runs it on a timer so the player can watch each blow land.
   */
  function foeAct() {
    const events = [];
    if (state.phase !== 'foe') return events;
    if (state.foeStep === 0) {
      let played = false;
      if (state.intent !== null) {
        const index = state.foe.hand.findIndex((card) => card.cardId === state.intent.cardId);
        if (index !== -1) {
          const before = state.foe.hand.length;
          events.push(...playCard('foe', index, state.intent.lane, state.intent.target ?? null));
          played = state.foe.hand.length < before;
        }
      }
      if (!played) events.push(say('The Hollow Warden broods.'));
      state.intent = null;
    } else if (state.foeStep <= TABLE.lanes) {
      strikeLane('foe', state.foeStep - 1, events);
    } else {
      state.round += 1;
      startTurn('you', events);
    }
    state.foeStep += 1;
    return events;
  }

  /** Set everything back to a fresh duel and open the first turn. */
  function reset() {
    state.round = 1;
    state.winner = null;
    state.intent = null;
    state.foeStep = 0;
    state.log = [];
    state.playedThisTurn = { you: {}, foe: {} };
    for (const side of SIDES) {
      const seed = newSide();
      Object.assign(state[side], seed);
      state[side].deck = shuffle(deckList(), state.random);
      for (let index = 0; index < START.hand; index += 1) state[side].hand.push(makeCard(state[side].deck.pop(), nextUid++));
    }
    const events = [];
    state.turn = 'you';
    state.phase = 'play';
    // The first turn skips the draw: both hands are already dealt.
    state.you.emberCap = START.embers;
    state.you.embers = START.embers;
    events.push(say('Round 1: your turn.'));
    events.push({ type: EVENT.TURN, side: 'you' });
    return events;
  }

  return {
    state,
    reset,
    /** Swap the generator a staged scene deals from; the next reset shuffles with it. */
    reseed(random) {
      state.random = random;
    },
    playCard,
    canPlay,
    endTurn,
    foeAct,
    creatures: (side) => creatures(state, side),
  };
}
