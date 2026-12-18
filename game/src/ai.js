// The Hollow Warden's judgement: a small, readable heuristic that picks one card and one lane
// each turn. It never reads the player's hand, only the table, so its choices are things the
// player can see and answer: it hunts the lane where it can kill, it guards its low life, and it
// prefers to place creatures where they will survive.

/** A rough worth for a creature, by what it does when it lands and when it strikes. */
function creatureWorth(card, lane, state, side) {
  const other = side === 'you' ? 'foe' : 'you';
  const rival = state[other].board[lane];
  let worth = card.atk * 2.2 + card.hp * 1.4 + card.cost;
  if (card.ember) worth += 2;
  if (card.ward) worth += card.ward;
  if (card.slip) worth += 1.5;
  if (rival) {
    if (card.atk >= rival.hp) worth += 5; // it kills
    if (rival.atk >= card.hp) worth -= 2.5; // and dies doing it
    worth += 1; // it blocks a lane
  } else worth += 0.8; // an open lane: face damage starts next turn
  return worth;
}

/** The best card-and-lane the Warden can afford, or null when it will hold. */
export function chooseIntent(state) {
  const side = 'foe';
  const other = 'you';
  const player = state[side];
  const hand = player.hand;
  let best = null;
  let bestWorth = 1.2; // it holds rather than play something worthless
  for (let index = 0; index < hand.length; index += 1) {
    const card = hand[index];
    if (card.cost > player.embers) continue;
    if (card.kind === 'creature') {
      for (let lane = 0; lane < player.board.length; lane += 1) {
        if (player.board[lane] !== null) continue;
        const worth = creatureWorth(card, lane, state, side);
        if (worth > bestWorth) {
          bestWorth = worth;
          best = { cardId: card.cardId, lane, target: null };
        }
      }
      continue;
    }
    // Spells: each one wants the best moment it can find.
    let worth = 0;
    let lane = 0;
    let target = null;
    if (card.effect === 'heal' || card.effect === 'drip') {
      worth = player.life <= 10 ? card.n * 1.6 : card.n * 0.6;
      if (card.effect === 'drip') worth += 1.2;
    } else if (card.effect === 'bite') {
      for (let at = 0; at < state[other].board.length; at += 1) {
        const rival = state[other].board[at];
        if (rival === null) continue;
        const kills = rival.hp <= card.n;
        const hit = kills ? 5 + rival.atk + rival.hp : card.n * 0.9;
        if (hit > worth) {
          worth = hit;
          target = rival.uid;
          lane = at;
        }
      }
    } else if (card.effect === 'bloom') {
      for (let at = 0; at < state[other].board.length; at += 1) {
        const rival = state[other].board[at];
        if (rival === null) continue;
        const kills = rival.hp <= card.n ? 3 : 0.8;
        if (kills > worth) {
          worth = kills;
          lane = at;
        }
      }
    } else if (card.effect === 'grow') {
      let beefy = null;
      for (const row of state[side].board) if (row !== null && (beefy === null || row.atk > beefy.atk)) beefy = row;
      if (beefy !== null) {
        worth = 3.2;
        target = beefy.uid;
      }
    } else if (card.effect === 'flare') {
      const crowd = state[other].board.filter((row) => row !== null).length;
      worth = 2 + crowd;
    }
    if (worth > bestWorth) {
      bestWorth = worth;
      best = { cardId: card.cardId, lane, target };
    }
  }
  return best;
}

/** The player's own greedy line, used by the screenshot scenes to stage a real mid-game. */
export function choosePlayerMove(state) {
  const side = 'you';
  const other = 'foe';
  const hand = state[side].hand;
  let best = null;
  let bestWorth = 0;
  for (let index = 0; index < hand.length; index += 1) {
    const card = hand[index];
    if (card.cost > state[side].embers) continue;
    if (card.kind === 'creature') {
      for (let lane = 0; lane < state[side].board.length; lane += 1) {
        if (state[side].board[lane] !== null) continue;
        const worth = creatureWorth(card, lane, state, side) + 0.4;
        if (worth > bestWorth) {
          bestWorth = worth;
          best = { index, lane, target: null };
        }
      }
    } else if (card.effect === 'bite') {
      for (let lane = 0; lane < state[other].board.length; lane += 1) {
        const rival = state[other].board[lane];
        if (rival !== null && rival.hp <= card.n && 6 > bestWorth) {
          bestWorth = 6;
          best = { index, lane, target: rival.uid };
        }
      }
    } else if (card.effect === 'heal' || card.effect === 'drip') {
      const worth = state[side].life < 16 ? 2.5 : 0.5;
      if (worth > bestWorth) {
        bestWorth = worth;
        best = { index, lane: 0, target: null };
      }
    }
  }
  return best;
}
