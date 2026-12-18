// Every size, colour and tuning number of Wispwood Duel in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Where each side's things sit on the table. Four lanes run down the middle of the glade. */
export const TABLE = {
  lanes: 4,
  laneTop: 214,
  laneHeight: 118,
  laneGap: 8,
  laneLeft: 336,
  laneWidth: 608,
  foeRowY: 214,
  youRowY: 392,
  handY: 612,
  handCardWidth: 132,
  handCardHeight: 96,
  handGap: 10,
};

export const START = {
  life: 20,
  hand: 4,
  deck: 24,
  embers: 1,
  emberCap: 6,
  drawPerTurn: 1,
  handLimit: 7,
};

/** A turn count from which the ember pool grows: one more ember every other round, up to the cap. */
export const EMBER_GROWTH = { every: 2, upTo: 6 };

export const PALETTE = {
  night: '#070d12',
  skyTop: '#0b1620',
  skyBottom: '#122430',
  moon: '#f2ead0',
  moonGlow: 'rgba(242, 234, 208, 0.16)',
  treeFar: '#0d1a22',
  treeNear: '#08131a',
  glade: '#13262a',
  gladeRim: '#1d3a3a',
  rune: 'rgba(150, 220, 190, 0.20)',
  parchment: '#efe6c8',
  parchmentShade: '#d9cba4',
  ink: '#2a2418',
  inkSoft: '#5a5138',
  gold: '#e8c15a',
  goldDim: '#8a7130',
  bloom: '#7bd88f',
  ember: '#f2874a',
  dew: '#66b8e8',
  thorn: '#b07ad8',
  life: '#e25d5d',
  lifeBack: '#3a1b1f',
  emberPip: '#f2a13c',
  emberPipEmpty: '#2a2f33',
  warden: '#d8c7a0',
  hollow: '#8aa39b',
  text: '#eef1e6',
  muted: '#93a29a',
  panel: 'rgba(8, 16, 18, 0.86)',
  panelEdge: 'rgba(170, 210, 190, 0.25)',
  good: '#8fe3a5',
  bad: '#f08a7a',
  shadow: 'rgba(0, 0, 0, 0.45)',
};

/** Suit colours and the little shape each draws: read by colour and shape, never by text alone. */
export const SUITS = {
  bloom: { name: 'Bloom', color: PALETTE.bloom },
  ember: { name: 'Ember', color: PALETTE.ember },
  dew: { name: 'Dew', color: PALETTE.dew },
  thorn: { name: 'Thorn', color: PALETTE.thorn },
};

export const FONT = {
  display: 'Georgia, "Times New Roman", serif',
  body: 'system-ui, -apple-system, "Segoe UI", sans-serif',
};

/** How long the little pieces of the duel take, in seconds. */
export const TIMING = {
  foeStep: 0.46,
  flyIn: 0.32,
  strike: 0.28,
  death: 0.45,
  floater: 1.1,
  banner: 0.9,
  intentFlip: 0.35,
};

export const SAVE_KEY = 'wispwood-duel.record';
