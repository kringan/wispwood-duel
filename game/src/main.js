// The session: boots the duel, runs the frame loop, turns clicks and keys into plays, and feeds
// the board's events to the light and the sound. The rules live in world.js; this file only
// decides what the person is looking at and what their input means on that screen.
import { SAVE_KEY, TABLE, TIMING } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createRenderer, SCREEN_LOSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { createInput } from './input.js';
import { createEffects } from './fx.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 7) || 7;
const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');

const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const effects = createEffects();

let screen = SCREEN_TITLE;
let selected = null;
let hoverHand = -1;
let banner = { text: '', life: 0 };
let foeTimer = 0;
let overTimer = -1;
let record = 0;
let clock = 0;

try {
  record = Number(window.localStorage.getItem(SAVE_KEY) ?? 0) || 0;
} catch {
  record = 0;
}

const laneWidth = (TABLE.laneWidth - TABLE.laneGap * (TABLE.lanes - 1)) / TABLE.lanes;

function lanePoint(side, lane) {
  return {
    x: TABLE.laneLeft + lane * (laneWidth + TABLE.laneGap) + laneWidth / 2,
    y: (side === 'foe' ? TABLE.foeRowY : TABLE.youRowY) + TABLE.laneHeight / 2,
  };
}

function facePoint(side) {
  return side === 'foe' ? { x: 76, y: 170 } : { x: 1204, y: 664 };
}

function announce(value) {
  statusLine.textContent = value;
}

/** Walk the board's events and make each one seen and heard. */
function handleEvents(events) {
  for (const event of events) {
    switch (event.type) {
      case 'strike': {
        const at = lanePoint(event.side, event.lane);
        effects.floater(at.x, at.y - 26, `-${event.amount}`, '#f08a7a');
        effects.burst(at.x, at.y, '#f0a08a', 8);
        effects.kick(5);
        effects.sound('hit');
        announce(`${event.side === 'you' ? 'Your' : 'The Warden’s'} creature takes ${event.amount}.`);
        break;
      }
      case 'damage': {
        const at = facePoint(event.side);
        effects.floater(at.x, at.y - 34, `-${event.amount}`, '#f08a7a');
        effects.burst(at.x, at.y, '#f08a7a', 12);
        effects.kick(9);
        effects.sound('hit');
        announce(`${event.side === 'you' ? 'You take' : 'The Hollow Warden takes'} ${event.amount} damage.`);
        break;
      }
      case 'heal': {
        const at = facePoint(event.side);
        effects.floater(at.x, at.y - 34, `+${event.amount}`, '#8fe3a5');
        effects.burst(at.x, at.y, '#8fe3a5', 8);
        effects.sound('heal');
        break;
      }
      case 'death': {
        const at = lanePoint(event.side, event.lane);
        effects.burst(at.x, at.y, '#9fe3b0', 16);
        effects.sound('death');
        break;
      }
      case 'play':
        effects.sound('play');
        break;
      case 'log':
        announce(event.text);
        break;
      case 'cast':
        effects.sound('cast');
        break;
      case 'draw':
        effects.sound('draw');
        break;
      case 'turn':
        effects.sound('turn');
        banner = { text: event.side === 'you' ? 'Your turn' : 'The Hollow Warden stirs', life: TIMING.banner };
        announce(event.side === 'you' ? 'Your turn.' : 'The Hollow Warden’s turn.');
        break;
      case 'over': {
        effects.flashOn();
        effects.kick(12);
        effects.sound(event.winner === 'you' ? 'win' : 'lose');
        overTimer = 0.9;
        announce(event.winner === 'you' ? 'You win the duel.' : 'The Hollow Warden wins the duel.');
        if (event.winner === 'you') {
          record += 1;
          try {
            window.localStorage.setItem(SAVE_KEY, String(record));
          } catch {
            // A browser that refuses storage still gets to play.
          }
        }
        break;
      }
      default:
        break;
    }
  }
}

function startDuel() {
  handleEvents(world.reset());
  screen = SCREEN_PLAY;
  selected = null;
  overTimer = -1;
  foeTimer = 0;
  effects.unlock();
}

function endTurn() {
  if (screen !== SCREEN_PLAY || world.state.phase !== 'play') return;
  handleEvents(world.endTurn());
  selected = null;
  foeTimer = 0;
}

/** Play the selected card into a lane, on a creature, or at a Warden's face. */
function tryPlay(lane, targetUid) {
  if (selected === null) return;
  const events = world.playCard('you', selected, lane, targetUid ?? null);
  if (events.length === 0) {
    effects.sound('click');
    selected = null;
    return;
  }
  handleEvents(events);
  selected = null;
}

function topHit(x, y) {
  for (let index = renderer.hits.length - 1; index >= 0; index -= 1) {
    const hit = renderer.hits[index];
    if (x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h) return hit;
  }
  return null;
}

function onClick(clientX, clientY) {
  const point = renderer.toField(clientX, clientY);
  const hit = topHit(point.x, point.y);
  if (screen === SCREEN_TITLE || screen === SCREEN_WIN || screen === SCREEN_LOSE) {
    startDuel();
    return;
  }
  if (hit === null) {
    selected = null;
    return;
  }
  if (hit.kind === 'mute') {
    effects.toggleMute();
    return;
  }
  if (hit.kind === 'hand') {
    selected = selected === hit.index ? null : hit.index;
    effects.sound('click');
    return;
  }
  if (hit.kind === 'end') {
    endTurn();
    return;
  }
  if (selected !== null && (hit.kind === 'lane' || hit.kind === 'creature' || hit.kind === 'face')) {
    tryPlay(hit.lane ?? 0, hit.uid ?? null);
    return;
  }
  selected = null;
}

function onKey(code) {
  if (code === 'KeyM') {
    effects.toggleMute();
    return;
  }
  if (screen === SCREEN_TITLE || screen === SCREEN_WIN || screen === SCREEN_LOSE) {
    if (code === 'Enter' || code === 'Space') startDuel();
    return;
  }
  if (code === 'Space' || code === 'Enter') {
    endTurn();
    return;
  }
  if (code === 'Escape') {
    selected = null;
    return;
  }
  const digit = /^Digit([1-7])$/.exec(code);
  if (digit) {
    const index = Number(digit[1]) - 1;
    if (index < world.state.you.hand.length) selected = selected === index ? null : index;
  }
}

const ui = { screen, hoverHand, selected, banner, mute: false, record, round: 1, life: 0, foeLife: 0, shake: 0, time: 0, fx: effects, roundLabel: '' };

function paint(dt, shotMode) {
  ui.screen = screen;
  ui.hoverHand = hoverHand;
  ui.selected = selected;
  ui.banner = banner;
  ui.mute = effects.muted;
  ui.record = record;
  ui.round = world.state.round;
  ui.life = world.state.you.life;
  ui.foeLife = world.state.foe.life;
  ui.shake = shotMode ? 0 : effects.shake;
  ui.time = shotMode ? 4.2 : clock;
  renderer.draw(world.state, ui, shotMode ? 0 : dt);
}

/** Advance the Hollow Warden one beat at a time, then let a finished duel breathe. */
function advance(dt) {
  if (world.state.phase === 'foe' && screen === SCREEN_PLAY) {
    foeTimer += dt;
    while (foeTimer >= TIMING.foeStep && world.state.phase === 'foe') {
      foeTimer -= TIMING.foeStep;
      handleEvents(world.foeAct());
    }
  }
  if (overTimer > 0) {
    overTimer -= dt;
    if (overTimer <= 0) screen = world.state.winner === 'you' ? SCREEN_WIN : SCREEN_LOSE;
  }
  if (banner.life > 0) banner.life -= dt;
}

function handleInput() {
  for (const click of input.takeClicks()) onClick(click.x, click.y);
  for (const code of input.takePressed()) onKey(code);
  const point = renderer.toField(input.pointer.x, input.pointer.y);
  hoverHand = -1;
  if (input.pointer.inside) {
    const hit = topHit(point.x, point.y);
    if (hit !== null && hit.kind === 'hand') hoverHand = hit.index;
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;
  handleInput();
  advance(dt);
  effects.update(dt);
  paint(dt, false);
  window.requestAnimationFrame(frame);
}

world.reset();
if (shot !== null) {
  // A screenshot scene: stage it once, paint two quiet frames, and tell the kit it is ready.
  const staged = stageShot(shot, world, [3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
  screen = staged.screen;
  banner = { text: '', life: 0 };
  let painted = 0;
  function shotFrame() {
    paint(0, true);
    painted += 1;
    if (painted >= 2) window.__shotReady = true;
    else window.requestAnimationFrame(shotFrame);
  }
  window.requestAnimationFrame(shotFrame);
} else {
  window.requestAnimationFrame(frame);
}
