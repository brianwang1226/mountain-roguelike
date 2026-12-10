// Every tuning number, colour and piece of fixed text in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on the
// screen size. All of the game's numbers live here so a balance change is one edit.

export const VIEW = { width: 1280, height: 720 };

/** The map: 3x3 regions of 20x13, split by 1-tile walls, inside a 1-tile border. */
export const MAP = { cols: 64, rows: 43, regionW: 20, regionH: 13, tile: 13, x0: 8, y0: 8 };

/** The side panel: everything the judge must read at a glance lives here. */
export const PANEL = { x: 852, width: 420, y: 8 };

export const PLAYER = { hp: 10, damage: 1, edgeDamage: 2, rations: 2, rationHeal: 4 };

/** Cold: turns spent in the snow region without the cloak before 1 HP is lost. */
export const COLD_TURNS = 6;
/** Dark: how far the adventurer sees in the dark region without the lantern (Chebyshev). */
export const DARK_RADIUS = 4;
/** Water: stepping into a stream costs this many turns (the foe moves twice). */
export const WATER_COST = 2;

export const ENEMY = {
  wolf: { hp: 2, damage: 1, chase: 7, glyph: 'w', name: 'Wolf', color: '#e5534b' },
  bat: { hp: 1, damage: 1, chase: 5, glyph: 'b', name: 'Bat', color: '#c586e0' },
  warden: { hp: 3, damage: 2, chase: 6, glyph: 'W', name: 'Stone Warden', color: '#ff8c42' },
  beast: { hp: 6, damage: 2, chase: 9, glyph: 'B', name: 'The Beast', color: '#ff3b30' },
};

export const GEAR = {
  lantern: { glyph: 'L', name: 'Lantern', note: 'lights the Dark Hollow' },
  rope: { glyph: 'R', name: 'Rope', note: 'crosses the chasm' },
  cloak: { glyph: 'C', name: 'Warm Cloak', note: 'keeps out the mountain cold' },
  torch: { glyph: 'F', name: 'Torch', note: 'burns the bramble ring' },
  edge: { glyph: 'E', name: 'Iron Edge', note: 'your blade strikes for 2' },
  ration: { glyph: 'r', name: 'Rations', note: 'press E to eat, +4 HP' },
};

export const QUESTS = {
  relic: { name: 'Recover the Relic', verb: 'Take the Sunken Relic', glyph: '\u2666' },
  curse: { name: 'Break the Curse', verb: 'Chant at the Hollow Shrine', glyph: '\u2229' },
  beast: { name: 'Drive Out the Beast', verb: 'Slay the Beast in its den', glyph: 'B' },
};

export const REGION_NAMES = [
  'Trailhead Meadow', 'Pinewood', 'The Stream',
  'Goat Crags', 'The Dark Hollow', 'Snowfield',
  'Old Ruins', 'The Chasm', 'The High Den',
];

export const PALETTE = {
  backdrop: '#0d0f14',
  panel: '#161a22',
  panelLine: '#2a3040',
  text: '#e8ecf2',
  muted: '#9aa3b2',
  dim: '#6b7484',
  gold: '#ffd75e',
  floor: '#454c59',
  grass: '#4a7c59',
  rock: '#9aa0ab',
  water: '#3d7ea6',
  snow: '#cfe3f5',
  chasm: '#232833',
  tree: '#3f7a4e',
  player: '#ffd75e',
  shrine: '#7fd4ff',
  relic: '#ffd75e',
  signpost: '#9fd3a8',
  trailhead: '#9fd3a8',
  bramble: '#5d8a4a',
  danger: '#ff6b5e',
  ok: '#7fd4a8',
};

export const FONT_MAP = '13px "Courier New", ui-monospace, monospace';
export const FONT_PANEL = '15px system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_TITLE = 'bold 44px system-ui, sans-serif';

/** The three live shots' seeds: one seed for every scene, so the run is one story. */
export const SHOT_SEED = 7;
