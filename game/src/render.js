// Drawing only: the duel's state and the current screen in, pixels out. The 1280x720 playfield is
// scaled to fit the window and centred, the margin filled with the night colour. Every card, mask
// and glade shape is drawn from primitives here (no images, no fonts from the network), and each
// frame also records the rectangles the pointer can hit, so input needs no geometry of its own.
import { FIELD, FONT, PALETTE, SUITS, TABLE } from './config.js';
import { CARD_BY_ID } from './cards.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

const SUIT_ORDER = ['bloom', 'ember', 'dew', 'thorn'];

function roundRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

/** The shape of a suit, drawn at (x, y) with size s: a leaf, a flame, a droplet, a thorn claw. */
function drawSuit(context, suit, x, y, s, color) {
  context.save();
  context.translate(x, y);
  context.fillStyle = color ?? SUITS[suit].color;
  context.strokeStyle = context.fillStyle;
  context.lineWidth = Math.max(1.4, s * 0.12);
  context.beginPath();
  if (suit === 'bloom') {
    // A leaf: two arcs meeting at the tip, with a vein.
    context.moveTo(0, s * 0.55);
    context.quadraticCurveTo(s * 0.62, s * 0.18, 0, -s * 0.55);
    context.quadraticCurveTo(-s * 0.62, s * 0.18, 0, s * 0.55);
    context.closePath();
    context.fill();
    context.strokeStyle = 'rgba(0,0,0,0.35)';
    context.beginPath();
    context.moveTo(0, s * 0.42);
    context.lineTo(0, -s * 0.4);
    context.stroke();
  } else if (suit === 'ember') {
    // A flame: a teardrop with a curling waist.
    context.moveTo(0, s * 0.58);
    context.bezierCurveTo(-s * 0.5, s * 0.3, -s * 0.28, -s * 0.1, 0, -s * 0.58);
    context.bezierCurveTo(s * 0.1, -s * 0.2, s * 0.5, s * 0.02, s * 0.42, s * 0.3);
    context.bezierCurveTo(s * 0.36, s * 0.5, s * 0.16, s * 0.58, 0, s * 0.58);
    context.closePath();
    context.fill();
    context.fillStyle = 'rgba(255, 244, 220, 0.55)';
    context.beginPath();
    context.moveTo(0, s * 0.34);
    context.quadraticCurveTo(-s * 0.16, s * 0.1, 0, -s * 0.18);
    context.quadraticCurveTo(s * 0.2, s * 0.12, 0, s * 0.34);
    context.fill();
  } else if (suit === 'dew') {
    // A droplet: a round belly and a pointed crown.
    context.moveTo(0, -s * 0.58);
    context.bezierCurveTo(s * 0.42, -s * 0.1, s * 0.46, s * 0.24, s * 0.24, s * 0.44);
    context.bezierCurveTo(0, s * 0.66, -s * 0.24, s * 0.44, -s * 0.24, s * 0.44);
    context.bezierCurveTo(-s * 0.46, s * 0.24, -s * 0.42, -s * 0.1, 0, -s * 0.58);
    context.closePath();
    context.fill();
    context.fillStyle = 'rgba(255,255,255,0.5)';
    context.beginPath();
    context.ellipse(-s * 0.1, s * 0.12, s * 0.1, s * 0.16, -0.5, 0, Math.PI * 2);
    context.fill();
  } else {
    // A thorn: three hooked claws (drawn as the bramble's teeth).
    for (let index = -1; index <= 1; index += 1) {
      context.beginPath();
      context.moveTo(index * s * 0.3, s * 0.5);
      context.quadraticCurveTo(index * s * 0.4 + s * 0.1, 0, index * s * 0.26, -s * 0.5);
      context.quadraticCurveTo(index * s * 0.16, -s * 0.05, index * s * 0.12, s * 0.5);
      context.closePath();
      context.fill();
    }
  }
  context.restore();
}

/** A little original silhouette for each card, chosen by its id: the art inside a card's frame. */
function drawMotif(context, card, x, y, s) {
  context.save();
  context.translate(x, y);
  context.strokeStyle = 'rgba(42, 36, 24, 0.85)';
  context.fillStyle = 'rgba(42, 36, 24, 0.16)';
  context.lineWidth = Math.max(1.2, s * 0.04);
  context.lineCap = 'round';
  const shape = card.motif ?? card.cardId ?? card.id ?? '';
  if (shape.startsWith('glimmer')) {
    context.beginPath();
    context.ellipse(-s * 0.18, 0, s * 0.24, s * 0.3, -0.5, 0, Math.PI * 2);
    context.ellipse(s * 0.18, 0, s * 0.24, s * 0.3, 0.5, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(0, -s * 0.22);
    context.lineTo(0, s * 0.26);
    context.stroke();
  } else if (shape.startsWith('bramble') || shape.startsWith('thornback')) {
    // A small boar-cub: a snout, an ear, and a curl of bramble.
    context.beginPath();
    context.ellipse(0, 0, s * 0.3, s * 0.2, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(-s * 0.18, -s * 0.14, s * 0.1, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(s * 0.26, -s * 0.08);
    context.quadraticCurveTo(s * 0.46, -s * 0.3, s * 0.4, -s * 0.02);
    context.stroke();
  } else if (shape.startsWith('ember-fox') || shape.startsWith('ember-imp')) {
    // A fox: two pointed ears and a narrow mask.
    context.beginPath();
    context.moveTo(-s * 0.3, -s * 0.05);
    context.lineTo(-s * 0.34, -s * 0.32);
    context.lineTo(-s * 0.08, -s * 0.16);
    context.lineTo(s * 0.08, -s * 0.16);
    context.lineTo(s * 0.34, -s * 0.32);
    context.lineTo(s * 0.3, -s * 0.05);
    context.quadraticCurveTo(0, s * 0.34, -s * 0.3, -s * 0.05);
    context.closePath();
    context.fill();
    context.stroke();
    context.beginPath();
    context.moveTo(-s * 0.1, 0);
    context.lineTo(s * 0.1, 0);
    context.stroke();
  } else if (shape.startsWith('dew-toad') || shape.startsWith('mossback')) {
    context.beginPath();
    context.ellipse(0, s * 0.05, s * 0.34, s * 0.18, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(-s * 0.12, -s * 0.1, s * 0.05, 0, Math.PI * 2);
    context.arc(s * 0.12, -s * 0.1, s * 0.05, 0, Math.PI * 2);
    context.fill();
  } else if (shape.startsWith('bloom-stag') || shape.startsWith('ancient-treant')) {
    context.beginPath();
    context.moveTo(0, s * 0.32);
    context.lineTo(0, -s * 0.1);
    context.stroke();
    for (const way of [-1, 1]) {
      context.beginPath();
      context.moveTo(0, -s * 0.06);
      context.quadraticCurveTo(way * s * 0.24, -s * 0.1, way * s * 0.3, -s * 0.3);
      context.moveTo(way * s * 0.14, -s * 0.09);
      context.lineTo(way * s * 0.18, -s * 0.24);
      context.stroke();
    }
  } else if (shape.startsWith('hollow-hare')) {
    context.beginPath();
    context.ellipse(0, s * 0.12, s * 0.2, s * 0.14, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.ellipse(-s * 0.08, -s * 0.12, s * 0.06, s * 0.18, -0.2, 0, Math.PI * 2);
    context.ellipse(s * 0.08, -s * 0.12, s * 0.06, s * 0.18, 0.2, 0, Math.PI * 2);
    context.fill();
  } else if (shape.startsWith('lantern-wisp')) {
    context.beginPath();
    context.arc(0, 0, s * 0.16, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(0, 0, s * 0.3, 0.4, 2.2);
    context.stroke();
  } else if (shape.startsWith('moonlit-owl')) {
    context.beginPath();
    context.arc(-s * 0.12, -s * 0.04, s * 0.1, 0, Math.PI * 2);
    context.arc(s * 0.12, -s * 0.04, s * 0.1, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(-s * 0.12, -s * 0.04, s * 0.03, 0, Math.PI * 2);
    context.arc(s * 0.12, -s * 0.04, s * 0.03, 0, Math.PI * 2);
    context.fillStyle = 'rgba(255,255,255,0.8)';
    context.fill();
  } else {
    // Spells: a ringed rune holding the suit's shape.
    context.beginPath();
    context.arc(0, 0, s * 0.3, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.arc(0, 0, s * 0.36, 0.4, 2.4);
    context.stroke();
    drawSuit(context, card.suit, 0, 0, s * 0.34);
  }
  context.restore();
}

/** The Warden's mask: a lantern-bearing fox for you, an antlered hollow for the foe. */
function drawMask(context, side, x, y, r) {
  context.save();
  context.translate(x, y);
  const rim = context.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
  rim.addColorStop(0, side === 'you' ? '#3a2f1e' : '#1c2a24');
  rim.addColorStop(1, '#0a1010');
  context.fillStyle = rim;
  context.beginPath();
  context.arc(0, 0, r, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = side === 'you' ? PALETTE.gold : PALETTE.hollow;
  context.lineWidth = 2;
  context.stroke();
  context.fillStyle = side === 'you' ? '#d8b878' : '#7d9488';
  if (side === 'you') {
    // A fox mask with a little lantern.
    context.beginPath();
    context.moveTo(-r * 0.5, -r * 0.1);
    context.lineTo(-r * 0.45, -r * 0.55);
    context.lineTo(-r * 0.12, -r * 0.28);
    context.lineTo(r * 0.12, -r * 0.28);
    context.lineTo(r * 0.45, -r * 0.55);
    context.lineTo(r * 0.5, -r * 0.1);
    context.quadraticCurveTo(0, r * 0.68, -r * 0.5, -r * 0.1);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.ember;
    context.beginPath();
    context.arc(-r * 0.16, -r * 0.02, r * 0.06, 0, Math.PI * 2);
    context.arc(r * 0.16, -r * 0.02, r * 0.06, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#f2c96a';
    context.beginPath();
    context.arc(r * 0.42, r * 0.5, r * 0.2, 0, Math.PI * 2);
    context.fill();
  } else {
    // A hollow mask: a white stump with antlers and dark eye pits.
    context.beginPath();
    context.ellipse(0, r * 0.1, r * 0.36, r * 0.46, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#7d9488';
    context.lineWidth = r * 0.06;
    for (const way of [-1, 1]) {
      context.beginPath();
      context.moveTo(way * r * 0.22, -r * 0.3);
      context.quadraticCurveTo(way * r * 0.5, -r * 0.6, way * r * 0.6, -r * 0.85);
      context.moveTo(way * r * 0.36, -r * 0.45);
      context.lineTo(way * r * 0.5, -r * 0.5);
      context.stroke();
    }
    context.fillStyle = '#0a1010';
    context.beginPath();
    context.ellipse(-r * 0.13, r * 0.04, r * 0.07, r * 0.11, 0, 0, Math.PI * 2);
    context.ellipse(r * 0.13, r * 0.04, r * 0.07, r * 0.11, 0, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

/** A big life gem: a faceted heart with the number cut into it. */
function drawLife(context, x, y, r, life) {
  context.save();
  context.translate(x, y);
  context.fillStyle = PALETTE.lifeBack;
  context.beginPath();
  context.arc(0, 0, r, 0, Math.PI * 2);
  context.fill();
  const glow = context.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r);
  glow.addColorStop(0, '#f28a8a');
  glow.addColorStop(0.7, PALETTE.life);
  glow.addColorStop(1, '#8e2b33');
  context.fillStyle = glow;
  context.beginPath();
  context.arc(0, 0, r * 0.86, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = 'rgba(255, 220, 210, 0.5)';
  context.lineWidth = 1.5;
  context.beginPath();
  context.arc(0, 0, r * 0.86, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = '#fff3ea';
  context.font = `700 ${Math.round(r * 1.05)}px ${FONT.display}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(String(life), 0, 1);
  context.restore();
}

/** One ember pip: a filled flame while the ember is left, a dark coal once spent. */
function drawPip(context, x, y, s, lit) {
  context.save();
  context.translate(x, y);
  context.fillStyle = lit ? PALETTE.emberPip : PALETTE.emberPipEmpty;
  context.beginPath();
  context.moveTo(0, s * 0.5);
  context.bezierCurveTo(-s * 0.5, s * 0.2, -s * 0.25, -s * 0.2, 0, -s * 0.5);
  context.bezierCurveTo(s * 0.25, -s * 0.2, s * 0.5, s * 0.2, 0, s * 0.5);
  context.fill();
  context.restore();
}

function truncate(context, textValue, maxWidth) {
  if (context.measureText(textValue).width <= maxWidth) return textValue;
  let cut = textValue;
  while (cut.length > 1 && context.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut}…`;
}

/** A card face: parchment, a cost gem, the name, the motif, and its numbers or its text. */
function drawCard(context, x, y, width, height, card, opts = {}) {
  const suit = SUITS[card.suit];
  context.save();
  context.shadowColor = PALETTE.shadow;
  context.shadowBlur = opts.glow ? 22 : 8;
  if (opts.glow) {
    context.shadowColor = suit.color;
    context.shadowBlur = 26;
  }
  roundRect(context, x, y, width, height, width * 0.08);
  const paper = context.createLinearGradient(x, y, x, y + height);
  paper.addColorStop(0, opts.back ? '#16302c' : '#f6efd7');
  paper.addColorStop(1, opts.back ? '#0c1a1a' : PALETTE.parchmentShade);
  context.fillStyle = paper;
  context.fill();
  context.shadowBlur = 0;
  context.lineWidth = Math.max(1.5, width * 0.014);
  context.strokeStyle = opts.back ? '#2c4a44' : suit.color;
  context.stroke();
  context.restore();
  if (opts.back) {
    // The card back: a spiral wisp over a ring of leaves.
    context.save();
    context.translate(x + width / 2, y + height / 2);
    context.strokeStyle = 'rgba(160, 220, 190, 0.55)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(0, 0, Math.min(width, height) * 0.3, 0, Math.PI * 2);
    context.stroke();
    context.rotate(opts.spin ?? 0.4);
    drawSuit(context, 'bloom', 0, 0, Math.min(width, height) * 0.22);
    context.restore();
    return;
  }
  const pad = width * 0.07;
  const gem = width * 0.105;
  const gemX = x + pad * 0.4 + gem;
  context.save();
  context.textBaseline = 'middle';
  // The name, set after the cost gem so the two never sit on top of each other.
  context.fillStyle = PALETTE.ink;
  context.font = `700 ${Math.max(9, Math.round(width * 0.082))}px ${FONT.display}`;
  context.textAlign = 'left';
  const nameY = y + height * 0.145;
  const nameX = gemX + gem + 4;
  context.fillText(truncate(context, card.name, x + width - pad - width * 0.08 - nameX), nameX, nameY);
  // The cost gem, top-left.
  context.fillStyle = suit.color;
  context.beginPath();
  context.arc(gemX, nameY, gem, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = 'rgba(255,255,255,0.65)';
  context.lineWidth = 1.2;
  context.stroke();
  context.fillStyle = '#10140f';
  context.font = `700 ${Math.round(gem * 1.25)}px ${FONT.display}`;
  context.textAlign = 'center';
  context.fillText(String(card.cost), gemX, nameY + 1);
  // The art window.
  const artX = x + pad;
  const artY = y + height * 0.235;
  const artW = width - pad * 2;
  const artH = height * (opts.tall ? 0.34 : 0.36);
  roundRect(context, artX, artY, artW, artH, width * 0.04);
  const wash = context.createLinearGradient(artX, artY, artX, artY + artH);
  wash.addColorStop(0, 'rgba(255,255,255,0.5)');
  wash.addColorStop(1, `${suit.color}22`);
  context.fillStyle = wash;
  context.fill();
  context.strokeStyle = 'rgba(42,36,24,0.2)';
  context.lineWidth = 1;
  context.stroke();
  drawMotif(context, card, artX + artW / 2, artY + artH / 2, Math.min(artW, artH) * 0.9);
  // The suit, top-right of the art.
  drawSuit(context, card.suit, x + width - pad - width * 0.05, nameY, width * 0.06);
  // Numbers for a creature, a line of text for a spell.
  if (card.kind === 'creature') {
    const by = y + height - height * 0.115;
    const blade = width * 0.1;
    context.fillStyle = '#5a3a20';
    context.beginPath();
    context.moveTo(x + pad + blade * 0.5, by - blade * 0.55);
    context.lineTo(x + pad + blade * 0.9, by);
    context.lineTo(x + pad + blade * 0.5, by + blade * 0.55);
    context.lineTo(x + pad + blade * 0.1, by);
    context.closePath();
    context.fill();
    context.fillStyle = '#f6efd7';
    context.font = `700 ${Math.round(width * 0.1)}px ${FONT.display}`;
    context.textAlign = 'center';
    context.fillText(String(card.atk), x + pad + blade * 0.5, by + 1);
    const hx = x + width - pad - blade * 0.5;
    context.fillStyle = PALETTE.life;
    context.beginPath();
    context.moveTo(hx, by + blade * 0.45);
    context.bezierCurveTo(hx - blade * 0.7, by - blade * 0.1, hx - blade * 0.3, by - blade * 0.6, hx, by - blade * 0.2);
    context.bezierCurveTo(hx + blade * 0.3, by - blade * 0.6, hx + blade * 0.7, by - blade * 0.1, hx, by + blade * 0.45);
    context.fill();
    context.fillStyle = '#fff1ea';
    context.font = `700 ${Math.round(width * 0.1)}px ${FONT.display}`;
    context.fillText(String(card.hp), hx, by + 1);
  } else {
    context.fillStyle = PALETTE.inkSoft;
    context.font = `${Math.max(8, Math.round(width * 0.075))}px ${FONT.body}`;
    context.textAlign = 'left';
    const words = card.text.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const next = line === '' ? word : `${line} ${word}`;
      if (context.measureText(next).width > width - pad * 2 && line !== '') {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line !== '') lines.push(line);
    const shown = lines.slice(0, opts.tall ? 3 : 2);
    shown.forEach((textLine, index) => {
      context.fillText(truncate(context, textLine, width - pad * 2), x + pad, y + height * 0.68 + index * width * 0.085);
    });
  }
  context.restore();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const hits = [];
  let clock = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** A pointer position on the page, in the playfield's own 1280x720 coordinates. */
  function toField(clientX, clientY) {
    const ratio = window.devicePixelRatio || 1;
    return { x: (clientX * ratio - view.x) / view.scale, y: (clientY * ratio - view.y) / view.scale };
  }

  function text(value, x, y, size, color, align = 'left', font = FONT.body, weight = 400) {
    context.font = `${weight} ${size}px ${font}`;
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawSky(time) {
    const sky = context.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.6, PALETTE.skyBottom);
    sky.addColorStop(1, '#0a1518');
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // The moon, with a soft halo and a few drifting clouds.
    const mx = 1010;
    const my = 116;
    const halo = context.createRadialGradient(mx, my, 20, mx, my, 190);
    halo.addColorStop(0, PALETTE.moonGlow);
    halo.addColorStop(1, 'rgba(242, 234, 208, 0)');
    context.fillStyle = halo;
    context.beginPath();
    context.arc(mx, my, 190, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(mx, my, 62, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(190, 180, 150, 0.35)';
    context.beginPath();
    context.arc(mx - 18, my - 12, 10, 0, Math.PI * 2);
    context.arc(mx + 20, my + 14, 7, 0, Math.PI * 2);
    context.arc(mx + 8, my - 24, 5, 0, Math.PI * 2);
    context.fill();
    // Far hills and two ranks of trees, dark against the sky.
    context.fillStyle = PALETTE.treeFar;
    context.beginPath();
    context.moveTo(0, 330);
    for (let x = 0; x <= FIELD.width; x += 40) context.quadraticCurveTo(x + 20, 300 + Math.sin(x * 0.01) * 26, x + 40, 330);
    context.lineTo(FIELD.width, FIELD.height);
    context.lineTo(0, FIELD.height);
    context.fill();
    for (const [rank, color, base, step] of [[0, PALETTE.treeNear, 372, 96], [1, '#050d10', 402, 64]]) {
      context.fillStyle = color;
      for (let x = -20; x < FIELD.width + 60; x += step) {
        const height = 120 + ((x * 37 + rank * 13) % 90);
        context.beginPath();
        context.moveTo(x - 34, base + 60);
        context.quadraticCurveTo(x, base - height, x + 34, base + 60);
        context.closePath();
        context.fill();
      }
    }
    // Fireflies: a seeded scatter that bobs with the clock.
    for (let index = 0; index < 26; index += 1) {
      const seed = Math.sin(index * 127.1) * 43758.5453;
      const fx = ((seed - Math.floor(seed)) * FIELD.width + Math.sin(time * 0.3 + index) * 18) % FIELD.width;
      const fy = 120 + ((Math.sin(index * 311.7) * 43758.5453) % 1 + 1) % 1 * 380 + Math.cos(time * 0.24 + index * 2) * 14;
      const glow = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(time * 1.4 + index * 1.7));
      context.fillStyle = `rgba(214, 240, 170, ${0.5 * glow})`;
      context.beginPath();
      context.arc(fx, fy, 2.4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = `rgba(214, 240, 170, ${0.12 * glow})`;
      context.beginPath();
      context.arc(fx, fy, 8, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawGlade() {
    // The table: an ellipse of moss with a rune ring and a carved centre line.
    const cx = FIELD.width / 2;
    const cy = 352;
    const rim = context.createRadialGradient(cx, cy, 120, cx, cy, 520);
    rim.addColorStop(0, 'rgba(30, 62, 58, 0.9)');
    rim.addColorStop(0.7, 'rgba(16, 38, 38, 0.85)');
    rim.addColorStop(1, 'rgba(8, 20, 22, 0)');
    context.fillStyle = rim;
    context.beginPath();
    context.ellipse(cx, cy, 560, 300, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.rune;
    context.lineWidth = 1.5;
    context.beginPath();
    context.ellipse(cx, cy, 520, 268, 0, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.ellipse(cx, cy, 470, 236, 0, 0, Math.PI * 2);
    context.stroke();
    // Runes: short ticks around the ring, each a little glyph.
    for (let index = 0; index < 36; index += 1) {
      const angle = (index / 36) * Math.PI * 2;
      const rx = Math.cos(angle);
      const ry = Math.sin(angle);
      const x = cx + rx * 495;
      const y = cy + ry * 252;
      context.save();
      context.translate(x, y);
      context.rotate(angle + Math.PI / 2);
      context.strokeStyle = `rgba(150, 220, 190, ${index % 3 === 0 ? 0.3 : 0.14})`;
      context.beginPath();
      context.moveTo(0, -5);
      context.lineTo(0, 5);
      if (index % 3 === 0) {
        context.moveTo(-4, 0);
        context.lineTo(4, 0);
      }
      context.stroke();
      context.restore();
    }
    // The middle seam between the two rows.
    const seam = context.createLinearGradient(300, 0, 980, 0);
    seam.addColorStop(0, 'rgba(180, 230, 200, 0)');
    seam.addColorStop(0.5, 'rgba(180, 230, 200, 0.22)');
    seam.addColorStop(1, 'rgba(180, 230, 200, 0)');
    context.fillStyle = seam;
    context.fillRect(300, 360, 680, 2);
  }

  function slotRect(lane, side) {
    const width = (TABLE.laneWidth - TABLE.laneGap * (TABLE.lanes - 1)) / TABLE.lanes;
    const x = TABLE.laneLeft + lane * (width + TABLE.laneGap);
    const y = side === 'foe' ? TABLE.foeRowY : TABLE.youRowY;
    return { x, y, w: width, h: TABLE.laneHeight };
  }

  function drawSlot(lane, side, creature, ui) {
    const rect = slotRect(lane, side);
    context.save();
    roundRect(context, rect.x, rect.y, rect.w, rect.h, 10);
    context.fillStyle = creature === null ? 'rgba(10, 24, 24, 0.35)' : 'rgba(10, 24, 24, 0.15)';
    context.fill();
    context.strokeStyle = 'rgba(150, 220, 190, 0.14)';
    context.lineWidth = 1;
    context.stroke();
    if (creature !== null) {
      const cw = rect.w - 6;
      const ch = rect.h - 8;
      drawCard(context, rect.x + 3, rect.y + 4, cw, ch, creature, { tall: false });
    }
    hits.push({ kind: 'lane', lane, side, ...rect });
    if (creature !== null) hits.push({ kind: 'creature', lane, side, uid: creature.uid, ...rect });
    context.restore();
  }

  function handRect(index, count, ui) {
    const width = 138;
    const height = 104;
    const gap = 10;
    const maxSpan = 1120;
    const step = count > 1 ? Math.min(width + gap, (maxSpan - width) / (count - 1)) : 0;
    const total = width + step * (count - 1);
    const x = (FIELD.width - total) / 2 + index * step;
    const lift = ui.hoverHand === index || ui.selected === index ? 26 : 0;
    return { x, y: 596 - lift, w: width, h: height };
  }

  function drawHand(state, ui) {
    const hand = state.you.hand;
    for (let index = 0; index < hand.length; index += 1) {
      const rect = handRect(index, hand.length, ui);
      const card = hand[index];
      const playable = card.cost <= state.you.embers;
      drawCard(context, rect.x, rect.y, rect.w, rect.h, card, { glow: ui.selected === index, tall: true });
      if (!playable) {
        context.save();
        roundRect(context, rect.x, rect.y, rect.w, rect.h, 10);
        context.fillStyle = 'rgba(6, 10, 10, 0.45)';
        context.fill();
        context.restore();
      }
      hits.push({ kind: 'hand', index, ...rect });
    }
  }

  function drawFoeHand(state) {
    const count = state.foe.hand.length;
    for (let index = 0; index < count; index += 1) {
      const width = 52;
      const height = 40;
      const step = 30;
      const total = width + step * (count - 1);
      const x = FIELD.width / 2 - total / 2 + index * step;
      const y = 26 + Math.abs(index - (count - 1) / 2) * 4;
      drawCard(context, x, y, width, height, { suit: 'bloom', name: '', cost: 0, kind: 'back' }, { back: true, spin: index });
    }
  }

  function drawIntent(state, ui) {
    const y = 168;
    if (state.intent === null) {
      text('The Hollow Warden broods…', FIELD.width / 2, y, 16, PALETTE.muted, 'center', FONT.display, 400);
      return;
    }
    const card = CARD_BY_ID[state.intent.cardId];
    if (!card) return;
    context.save();
    roundRect(context, FIELD.width / 2 - 230, y - 24, 460, 34, 17);
    context.fillStyle = 'rgba(8, 18, 20, 0.72)';
    context.fill();
    context.strokeStyle = 'rgba(170, 210, 190, 0.25)';
    context.stroke();
    drawSuit(context, card.suit, FIELD.width / 2 - 206, y - 7, 11);
    text(`The Hollow Warden readies ${card.name}`, FIELD.width / 2 + 14, y - 1, 15, PALETTE.text, 'center', FONT.display, 400);
    context.restore();
    hits.push({ kind: 'intent', x: FIELD.width / 2 - 230, y: y - 24, w: 460, h: 34 });
  }

  function drawHud(state, ui) {
    drawMask(context, 'foe', 76, 74, 44);
    text('The Hollow Warden', 132, 62, 20, PALETTE.text, 'left', FONT.display, 700);
    text('of the hollow glade', 132, 84, 13, PALETTE.muted, 'left', FONT.display, 400);
    drawLife(context, 76, 170, 30, state.foe.life);
    hits.push({ kind: 'face', side: 'foe', x: 40, y: 130, w: 74, h: 74 });
    text(`deck ${state.foe.deck.length}`, 40, 214, 12, PALETTE.muted);

    drawMask(context, 'you', 1204, 566, 40);
    text('You', 1204, 626, 18, PALETTE.text, 'center', FONT.display, 700);
    drawLife(context, 1204, 664, 26, state.you.life);
    hits.push({ kind: 'face', side: 'you', x: 1172, y: 634, w: 64, h: 64 });

    // Embers and the end-turn button.
    const bx = 1097;
    const by = 452;
    for (let index = 0; index < state.you.emberCap; index += 1) {
      drawPip(context, bx + 18 + index * 19, by + 40, 16, index < state.you.embers);
    }
    text(`${state.you.embers} / ${state.you.emberCap} embers`, bx + 18, by + 66, 12, PALETTE.muted, 'left');
    const endX = bx - 18;
    const endY = by - 10;
    roundRect(context, endX, endY, 164, 44, 22);
    const active = state.phase === 'play' && state.turn === 'you';
    const fill = context.createLinearGradient(endX, endY, endX, endY + 44);
    fill.addColorStop(0, active ? '#3f6b52' : '#243029');
    fill.addColorStop(1, active ? '#24402f' : '#151d18');
    context.fillStyle = fill;
    context.fill();
    context.strokeStyle = active ? 'rgba(200, 240, 190, 0.5)' : 'rgba(120, 150, 130, 0.25)';
    context.lineWidth = 1.5;
    context.stroke();
    text('End Turn', endX + 82, endY + 28, 18, active ? '#eaf5df' : '#6b7a6e', 'center', FONT.display, 700);
    hits.push({ kind: 'end', x: endX, y: endY, w: 164, h: 44 });

    // The ticker of what just happened, on the low left.
    const lines = state.log.slice(-3);
    lines.forEach((line, index) => {
      text(line, 22, 560 + index * 20, 13, index === lines.length - 1 ? PALETTE.text : PALETTE.muted, 'left', FONT.display);
    });
    text(`round ${state.round}  ·  your deck ${state.you.deck.length}`, 22, 540, 12, PALETTE.muted);
  }

  function drawBanner(ui) {
    if (!ui.banner || ui.banner.life <= 0) return;
    const fade = Math.min(1, ui.banner.life / 0.3);
    context.save();
    context.globalAlpha = fade;
    text(ui.banner.text, FIELD.width / 2, 380, 34, PALETTE.gold, 'center', FONT.display, 700);
    context.restore();
  }

  function drawTitle(ui) {
    const over = context.createLinearGradient(0, 0, 0, FIELD.height);
    over.addColorStop(0, 'rgba(4, 10, 12, 0.55)');
    over.addColorStop(1, 'rgba(4, 10, 12, 0.82)');
    context.fillStyle = over;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.save();
    context.shadowColor = 'rgba(232, 193, 90, 0.65)';
    context.shadowBlur = 30;
    text('Wispwood Duel', FIELD.width / 2, 250, 84, PALETTE.gold, 'center', FONT.display, 700);
    context.restore();
    text('a card duel in the hollow glade', FIELD.width / 2, 300, 24, PALETTE.text, 'center', FONT.display, 400);
    // Three cards fanned under the title, drawn from the book.
    const show = ['bloom-stag', 'emberlash', 'moonlit-owl'];
    show.forEach((id, index) => {
      const card = CARD_BY_ID[id];
      context.save();
      context.translate(FIELD.width / 2 + (index - 1) * 150, 470);
      context.rotate((index - 1) * 0.16);
      drawCard(context, -70, -100, 150, 210, card, { tall: true });
      context.restore();
    });
    text('Press Enter, or click, to begin', FIELD.width / 2, 640, 22, PALETTE.text, 'center', FONT.display, 400);
    text('1-7 pick a card  ·  click a lane to play it  ·  Space ends your turn  ·  M mutes', FIELD.width / 2, 676, 13, PALETTE.muted, 'center');
    if (ui.record > 0) text(`duels won: ${ui.record}`, FIELD.width / 2, 700, 13, PALETTE.gold, 'center');
    hits.push({ kind: 'start', x: 0, y: 0, w: FIELD.width, h: FIELD.height });
    hits.push({ kind: 'mute', x: FIELD.width - 64, y: 24, w: 40, h: 32 });
    text(ui.mute ? 'sound off' : 'sound on', FIELD.width - 24, 48, 12, PALETTE.muted, 'right');
  }

  function drawOver(ui) {
    context.fillStyle = 'rgba(3, 8, 10, 0.66)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const win = ui.screen === SCREEN_WIN;
    context.save();
    context.shadowColor = win ? 'rgba(232, 193, 90, 0.6)' : 'rgba(160, 90, 90, 0.5)';
    context.shadowBlur = 26;
    text(win ? 'The Warden yields' : 'Your lantern gutters', FIELD.width / 2, 300, 64, win ? PALETTE.gold : '#d08a7a', 'center', FONT.display, 700);
    context.restore();
    text(win ? 'The hollow glade falls quiet, and the wisps bow your way.' : 'The Hollow Warden gathers your last light. Try again.', FIELD.width / 2, 352, 20, PALETTE.text, 'center', FONT.display, 400);
    text(`rounds ${ui.round}  ·  your life ${ui.life}  ·  foe life ${ui.foeLife}`, FIELD.width / 2, 408, 16, PALETTE.muted, 'center');
    text('Press Enter, or click, to duel again', FIELD.width / 2, 480, 22, PALETTE.text, 'center', FONT.display, 400);
    hits.push({ kind: 'start', x: 0, y: 0, w: FIELD.width, h: FIELD.height });
  }

  /**
   * Paint one frame. `ui` carries what only the session knows: the screen, the hovered and
   * selected cards, a banner, the record and whether sound is on.
   */
  function draw(state, ui, dt = 0) {
    clock += dt;
    hits.length = 0;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.night;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.textBaseline = 'alphabetic';
    drawSky(ui.time ?? clock);
    drawGlade();
    if (ui.shake > 0) {
      context.save();
      context.translate(Math.sin(clock * 90) * ui.shake, Math.cos(clock * 70) * ui.shake);
    }
    if (ui.screen === SCREEN_TITLE) {
      if (ui.shake > 0) context.restore();
      drawTitle(ui);
      return;
    }
    drawFoeHand(state);
    drawIntent(state, ui);
    for (let lane = 0; lane < TABLE.lanes; lane += 1) drawSlot(lane, 'foe', state.foe.board[lane], ui);
    for (let lane = 0; lane < TABLE.lanes; lane += 1) drawSlot(lane, 'you', state.you.board[lane], ui);
    drawHand(state, ui);
    if (ui.shake > 0) context.restore();
    if (ui.fx) ui.fx.draw(context);
    drawHud(state, ui);
    drawBanner(ui);
    if (ui.screen === SCREEN_WIN || ui.screen === SCREEN_LOSE) drawOver(ui);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize, toField, hits };
}
