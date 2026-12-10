// The game's rules and state, with no drawing and no browser in it: the seeded mountain pass of
// nine connected regions, the quest, the gear that gates danger, the foes with their telegraphed
// intents, and the pass that changes behind you. A turn is one player action, then the foes act.
//
// The one idea the whole game hangs on: no foe ever hits you without warning. Each foe ends its
// turn by declaring what it will do next turn (lunge, bite, slam, rear up), so an ordinary
// encounter is a choice — step aside, strike first, or spend the turn eating — with exact costs
// shown in the panel. Bats are the exception and the game says so: they strike without warning.

import { COLD_TURNS, DARK_RADIUS, ENEMY, GEAR, MAP, PLAYER, QUESTS, REGION_NAMES, WATER_COST } from './config.js';
import { createRandom, int, pick, shuffled } from './random.js';

const WALL = '#';
const FLOOR = '.';
const GRASS = ',';
const SNOW = '\u00b7';
const WATER = '~';
const TREE = 'T';
const CHASM = '\u2248';
const BRAMBLE = '\u2663';
const SHRINE = '\u2229';
const RELIC = '\u2666';
const SIGNPOST = '\u2020';
const TRAILHEAD = '\u25b2';

/** Region number (1-9) for a tile. */
export function regionAt(x, y) {
  const col = x < 21 ? 0 : x < 42 ? 1 : 2;
  const row = y < 14 ? 0 : y < 28 ? 1 : 2;
  return row * 3 + col + 1;
}

/** The inner rectangle of a region: [x0, y0, width, height]. */
export function regionRect(n) {
  const col = (n - 1) % 3;
  const row = Math.floor((n - 1) / 3);
  return [1 + col * 21, 1 + row * 14, MAP.regionW, MAP.regionH];
}

function isFloorChar(ch) {
  return ch === FLOOR || ch === GRASS || ch === SNOW;
}

export function createWorld(seed) {
  const random = createRandom(seed);
  const tiles = [];
  for (let y = 0; y < MAP.rows; y += 1) tiles.push(new Array(MAP.cols).fill(FLOOR));

  // Border rock.
  for (let x = 0; x < MAP.cols; x += 1) { tiles[0][x] = WALL; tiles[MAP.rows - 1][x] = WALL; }
  for (let y = 0; y < MAP.rows; y += 1) { tiles[y][0] = WALL; tiles[y][MAP.cols - 1] = WALL; }

  // The walls between regions, with one gate in each shared wall.
  const gates = [];
  const wallCols = [21, 42];
  const wallRows = [14, 28];
  for (const wx of wallCols) {
    for (let y = 1; y < MAP.rows - 1; y += 1) tiles[y][wx] = WALL;
  }
  for (const wy of wallRows) {
    for (let x = 1; x < MAP.cols - 1; x += 1) tiles[wy][x] = WALL;
  }
  // Vertical gates: a gate in each wall column for each region row.
  for (const wx of wallCols) {
    const colIndex = wx === 21 ? 0 : 1;
    for (let row = 0; row < 3; row += 1) {
      const gy = 2 + row * 14 + int(random, 11);
      tiles[gy][wx] = FLOOR;
      gates.push({ x: wx, y: gy, a: row * 3 + colIndex + 1, b: row * 3 + colIndex + 2, wall: 'v' });
    }
  }
  // Horizontal gates: a gate in each wall row for each region column.
  for (const wy of wallRows) {
    const rowIndex = wy === 14 ? 0 : 1;
    for (let col = 0; col < 3; col += 1) {
      const gx = 2 + col * 21 + int(random, 18);
      tiles[wy][gx] = FLOOR;
      gates.push({ x: gx, y: wy, a: rowIndex * 3 + col + 1, b: rowIndex * 3 + col + 4, wall: 'h' });
    }
  }

  // Themes: region 1 is always the trailhead meadow. The chasm and the snowfield sit in the
  // far half (regions 5-9); the dark hollow anywhere else.
  const far = shuffled(random, [5, 6, 7, 8, 9]);
  const chasmRegion = far[0];
  const snowRegion = far[1];
  const rest = shuffled(random, [2, 3, 4, far[2], far[3], far[4]]);
  const themes = { 1: 'meadow' };
  themes[chasmRegion] = 'chasm';
  themes[snowRegion] = 'snow';
  const themePool = ['dark', 'pines', 'stream', 'ruins', 'meadow', 'pines'];
  for (let i = 0; i < rest.length; i += 1) themes[rest[i]] = themePool[i];

  // The quest: the seed picks one of three, and the quest picks its region, so the clue the
  // signpost gives is always true and always names the gear the road needs.
  const questKey = pick(random, ['relic', 'curse', 'beast']);
  let questRegion;
  let denRegion = 0;
  if (questKey === 'relic') questRegion = chasmRegion;
  else if (questKey === 'curse') questRegion = snowRegion;
  else {
    denRegion = far[2] === chasmRegion || far[2] === snowRegion ? far[3] : far[2];
    questRegion = denRegion;
  }
  const quest = QUESTS[questKey];

  // Paint each region's floor and scatter.
  for (let n = 1; n <= 9; n += 1) {
    const [x0, y0, w, h] = regionRect(n);
    const theme = themes[n];
    for (let y = y0; y < y0 + h; y += 1) {
      for (let x = x0; x < x0 + w; x += 1) {
        if (tiles[y][x] !== FLOOR) continue;
        if (theme === 'meadow') tiles[y][x] = GRASS;
        else if (theme === 'snow') tiles[y][x] = SNOW;
      }
    }
    const boulders = theme === 'ruins' ? 12 : 7;
    for (let i = 0; i < boulders; i += 1) {
      const x = x0 + 1 + int(random, w - 2);
      const y = y0 + 1 + int(random, h - 2);
      if (isFloorChar(tiles[y][x])) tiles[y][x] = WALL;
    }
    if (theme === 'pines') {
      for (let i = 0; i < 8; i += 1) {
        const x = x0 + 1 + int(random, w - 2);
        const y = y0 + 1 + int(random, h - 2);
        if (isFloorChar(tiles[y][x])) tiles[y][x] = TREE;
      }
    }
    if (theme === 'stream') {
      const sy = y0 + 5 + int(random, 3);
      for (let x = x0 + 1; x < x0 + w - 1; x += 1) {
        if (isFloorChar(tiles[sy][x])) tiles[sy][x] = WATER;
        if (isFloorChar(tiles[sy + 1][x])) tiles[sy + 1][x] = WATER;
      }
    }
  }

  // The chasm: a full-height band splitting its region, with a ledge beyond it holding the
  // Iron Edge and rations. Only rope crosses it.
  const [cx0, cy0] = regionRect(chasmRegion);
  const chasmX = cx0 + 10;
  for (let y = cy0 + 1; y < cy0 + MAP.regionH - 1; y += 1) {
    tiles[y][chasmX] = CHASM;
    tiles[y][chasmX + 1] = CHASM;
  }

  // The den: a ring of bramble around the beast's ground. Only a torch burns through.
  if (questKey === 'beast') {
    const [dx0, dy0] = regionRect(denRegion);
    const dcx = dx0 + 10;
    const dcy = dy0 + 6;
    for (let x = dcx - 3; x <= dcx + 3; x += 1) {
      for (let y = dcy - 3; y <= dcy + 3; y += 1) {
        const edge = x === dcx - 3 || x === dcx + 3 || y === dcy - 3 || y === dcy + 3;
        if (edge && tiles[y][x] !== WALL) tiles[y][x] = BRAMBLE;
      }
    }
  }

  // Trailhead and signpost in region 1.
  const [tx0, ty0] = regionRect(1);
  const trailhead = { x: tx0 + 2, y: ty0 + 6 };
  tiles[trailhead.y][trailhead.x] = TRAILHEAD;
  const signpost = { x: tx0 + 5, y: ty0 + 6 };
  tiles[signpost.y][signpost.x] = SIGNPOST;

  // The quest's ground: the relic on the chasm ledge, the shrine in the snowfield, the beast
  // in its den.
  let questTile = null;
  if (questKey === 'relic') {
    const rx = chasmX + 4 + int(random, 3);
    const ry = cy0 + 3 + int(random, 7);
    tiles[ry][rx] = RELIC;
    questTile = { x: rx, y: ry };
  } else if (questKey === 'curse') {
    const [sx0, sy0] = regionRect(snowRegion);
    const sx = sx0 + 10;
    const sy = sy0 + 6;
    tiles[sy][sx] = SHRINE;
    questTile = { x: sx, y: sy };
  }

  const darkRegion = Number(Object.keys(themes).find((n) => themes[n] === 'dark'));

  const clueText = questKey === 'relic'
    ? `The Sunken Relic rests in Region ${questRegion} (${REGION_NAMES[questRegion - 1]}), on a ledge past the chasm. Rope crosses it.`
    : questKey === 'curse'
      ? `The Hollow Shrine stands in Region ${questRegion} (${REGION_NAMES[questRegion - 1]}). The cold there bites — a warm cloak keeps you standing.`
      : `The Beast dens in Region ${questRegion} (${REGION_NAMES[questRegion - 1]}). Brambles ring its den — a torch burns them.`;

  // Gear: each piece somewhere you can reach without it, so the pass never soft-locks.
  const items = [];
  function randomFloorTile(region, avoidChasmSide) {
    const [x0, y0, w, h] = regionRect(region);
    for (let tries = 0; tries < 60; tries += 1) {
      const x = x0 + 1 + int(random, w - 2);
      const y = y0 + 1 + int(random, h - 2);
      if (!isFloorChar(tiles[y][x])) continue;
      if (avoidChasmSide && region === chasmRegion && x > chasmX) continue;
      if (items.some((it) => it.x === x && it.y === y)) continue;
      return { x, y };
    }
    return { x: x0 + 2, y: y0 + 2 };
  }
  function placeGear(kind, regions) {
    const region = pick(random, regions);
    const at = randomFloorTile(region, true);
    items.push({ kind, x: at.x, y: at.y });
  }
  placeGear('lantern', [2, 3, 4]);
  placeGear('rope', [2, 3, 4, 5]);
  placeGear('cloak', [2, 3, 4, 5, 6]);
  if (questKey === 'beast') placeGear('torch', [2, 3, 4, 5, 6].filter((n) => n !== denRegion));
  else placeGear('torch', [2, 3, 4, 5, 6]);
  const edgeAt = randomFloorTile(chasmRegion, false);
  // The edge sits on the ledge, past the chasm: force it to the far side.
  let ex = chasmX + 3 + int(random, 4);
  let ey = cy0 + 2 + int(random, 9);
  if (!isFloorChar(tiles[ey][ex])) { ex = edgeAt.x; ey = edgeAt.y; }
  items.push({ kind: 'edge', x: ex, y: ey });
  placeGear('ration', [2, 3, 4, 5, 6, 7, 8, 9]);
  placeGear('ration', [2, 3, 4, 5, 6, 7, 8, 9]);
  const rationAt = randomFloorTile(chasmRegion, false);
  if (rationAt.x > chasmX) items.push({ kind: 'ration', x: rationAt.x, y: rationAt.y });

  // Foes: a couple per region, more in the far half; the beast in its den.
  const enemies = [];
  function spawnEnemy(kind, region) {
    const at = randomFloorTile(region, true);
    if (Math.abs(at.x - trailhead.x) + Math.abs(at.y - trailhead.y) < 4) return;
    enemies.push({ kind, x: at.x, y: at.y, hp: ENEMY[kind].hp, intent: 'wander', slow: false });
  }
  for (let n = 2; n <= 9; n += 1) {
    const count = 2;
    for (let i = 0; i < count; i += 1) {
      const kind = pick(random, ['wolf', 'wolf', 'bat', 'warden']);
      spawnEnemy(kind, n);
    }
  }
  spawnEnemy('bat', 1);
  if (questKey === 'beast') {
    const [dx0, dy0] = regionRect(denRegion);
    enemies.push({ kind: 'beast', x: dx0 + 10, y: dy0 + 6, hp: ENEMY.beast.hp, intent: 'wander', slow: false, roars: 0 });
  }

  const state = {
    seed,
    questKey,
    quest: quest.name,
    questVerb: quest.verb,
    questRegion,
    questTile,
    clueText,
    clueRead: false,
    darkRegion,
    snowRegion,
    chasmRegion,
    denRegion,
    tiles,
    gates,
    player: {
      x: trailhead.x, y: trailhead.y, hp: PLAYER.hp, maxHp: PLAYER.hp,
      rations: PLAYER.rations, gear: [], edge: false,
    },
    enemies,
    items,
    log: [
      `Seed ${seed} — ${quest.name}.`,
      'An old signpost stands by the trailhead. Read it.',
    ],
    turn: 0,
    kills: 0,
    visited: new Set([1]),
    changed: false,
    objectiveDone: false,
    over: false,
    won: false,
    cause: '',
    cold: 0,
  };

  function tileAt(x, y) {
    if (x < 0 || y < 0 || x >= MAP.cols || y >= MAP.rows) return WALL;
    return tiles[y][x];
  }

  function enemyAt(x, y) {
    return enemies.find((e) => e.x === x && e.y === y) ?? null;
  }

  function itemAt(x, y) {
    return items.find((it) => it.x === x && it.y === y) ?? null;
  }

  function hasGear(kind) {
    return state.player.gear.includes(kind);
  }

  let lastLog = '';
  let lastCount = 0;
  function log(message) {
    // The same line twice running reads as a stutter, so it folds: "… (x3)".
    if (message === lastLog) {
      lastCount += 1;
      state.log[state.log.length - 1] = `${message} (x${lastCount})`;
      return;
    }
    lastLog = message;
    lastCount = 1;
    state.log.push(message);
    if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
  }

  function passableFor(x, y, who) {
    const ch = tileAt(x, y);
    if (ch === WALL || ch === TREE) return false;
    if (ch === CHASM && who === 'player' && !hasGear('rope')) return false;
    if (ch === CHASM && who !== 'player') return false;
    if (ch === BRAMBLE && who === 'player' && !hasGear('torch')) return false;
    if (ch === BRAMBLE && who !== 'player') return false;
    return true;
  }

  /** Breadth-first next step from (sx,sy) toward (tx,ty); null when already there or stuck. */
  function nextStep(sx, sy, tx, ty, who) {
    if (sx === tx && sy === ty) return null;
    const prev = new Map();
    const key = (x, y) => y * MAP.cols + x;
    const queue = [[sx, sy]];
    prev.set(key(sx, sy), null);
    // Foes block each other (no stacking), but the player walks through a foe: stepping onto
    // one is an attack, so a wandering wolf must never become a wall in the player's path.
    const occupied = who === 'enemy' ? new Set(enemies.map((e) => key(e.x, e.y))) : new Set();
    occupied.delete(key(sx, sy));
    while (queue.length > 0) {
      const [cx, cy] = queue.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx;
        const ny = cy + dy;
        const k = key(nx, ny);
        if (prev.has(k)) continue;
        const isTarget = nx === tx && ny === ty;
        if (!isTarget && occupied.has(k)) continue;
        if (!isTarget && !passableFor(nx, ny, who)) continue;
        if (isTarget && who !== 'player' && !passableFor(nx, ny, who)) continue;
        prev.set(k, [cx, cy]);
        if (isTarget) {
          let step = [nx, ny];
          let p = prev.get(key(nx, ny));
          while (p && !(p[0] === sx && p[1] === sy)) {
            step = p;
            p = prev.get(key(p[0], p[1]));
          }
          return step;
        }
        queue.push([nx, ny]);
      }
    }
    return null;
  }

  function dist(a, b) {
    return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  }

  /**
   * Combat distance is Manhattan, not Chebyshev: every move in the game is four-way, so a
   * foe diagonally beside you is out of reach — it must step to your side to strike, and you
   * step to its side to strike it. A diagonal step is a real dodge, which is what makes the
   * telegraphed blows escapable.
   */
  function combatDist(a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  }

  function intentText(e) {
    if (e.intent === 'attack') return `${ENEMY[e.kind].name} bares its teeth — it bites (${ENEMY[e.kind].damage} dmg) next turn unless you move or kill it.`;
    if (e.intent === 'lunge') return `${ENEMY[e.kind].name} crouches — it lunges 2 tiles toward you next turn. Give it no room to land beside you.`;
    if (e.intent === 'slam') return `${ENEMY[e.kind].name} raises its hammer — it slams your tile for ${ENEMY[e.kind].damage} dmg next turn. Move.`;
    if (e.intent === 'rear') return `The Beast rears up — it slams for 3 dmg next turn. Get out of reach.`;
    if (e.intent === 'winded') return `The Beast is winded — strike now, it cannot answer.`;
    if (e.intent === 'chase') return `${ENEMY[e.kind].name} is hunting you.`;
    return `${ENEMY[e.kind].name} wanders.`;
  }

  /** What a foe declares for its next turn, from where it stands now. */
  function declareIntent(e) {
    const d = combatDist(e, state.player);
    if (e.kind === 'bat') { e.intent = 'wander'; return; }
    if (e.kind === 'warden') {
      e.intent = d <= 1 ? 'slam' : 'chase';
      return;
    }
    if (e.kind === 'beast') {
      e.roars = (e.roars ?? 0) + 1;
      e.intent = d <= 1 ? (e.roars % 3 === 0 ? 'rear' : 'attack') : 'chase';
      return;
    }
    // Wolf.
    if (d <= 1) e.intent = 'attack';
    else if (d <= 2) e.intent = 'lunge';
    else if (d <= ENEMY.wolf.chase) e.intent = 'chase';
    else e.intent = 'wander';
  }

  function hurtPlayer(dmg, source) {
    state.player.hp -= dmg;
    log(`${source} hits you (-${dmg} HP).`);
    if (state.player.hp <= 0) {
      state.player.hp = 0;
      state.over = true;
      state.won = false;
      state.cause = `Slain by ${source} on turn ${state.turn}, in Region ${regionAt(state.player.x, state.player.y)}.`;
      log('You fall. The mountain keeps you.');
    }
  }

  /** One foe's turn: carry out what it declared last turn, then declare its next move. */
  function enemyAct(e) {
    if (state.over) return;
    const p = state.player;
    if (e.intent === 'attack' || e.intent === 'slam' || e.intent === 'rear') {
      const dmg = e.intent === 'rear' ? 3 : ENEMY[e.kind].damage;
      if (combatDist(e, p) <= 1) hurtPlayer(dmg, ENEMY[e.kind].name);
      else log(`${ENEMY[e.kind].name} strikes where you stood — and misses.`);
      // The Beast is winded after a heavy blow: it spends its next turn recovering, which is
      // when you strike it. Anything smaller recovers at once and declares again.
      if (e.kind === 'beast') e.intent = 'winded';
      else declareIntent(e);
      return;
    }
    if (e.intent === 'winded') {
      // A recovery turn: the Beast stands and breathes, and declares its next move after.
      declareIntent(e);
      return;
    }
    if (e.intent === 'lunge') {
      // A lunge closes distance fast but does not bite: it ends beside you and declares its
      // bite for next turn, which you can still step away from. A lunge that bit the same
      // turn would be undodgeable — the player moves one tile, the wolf two.
      for (let i = 0; i < 2; i += 1) {
        const step = nextStep(e.x, e.y, p.x, p.y, 'enemy');
        if (!step) break;
        if (combatDist({ x: step[0], y: step[1] }, p) <= 0) break;
        e.x = step[0];
        e.y = step[1];
        if (combatDist(e, p) <= 1) break;
      }
      declareIntent(e);
      return;
    }
    // Move: chase the player, wander, or (bats) strike without warning. A fighting foe that
    // starts its turn beside you does not wander off: it declares its attack instead, so the
    // player always sees the blow coming.
    if (e.kind !== 'bat' && combatDist(e, p) <= 1) {
      declareIntent(e);
      return;
    }
    if (e.kind === 'warden') {
      e.slow = !e.slow;
      if (e.slow) { declareIntent(e); return; }
    }
    if (e.kind === 'bat' && combatDist(e, p) <= 1) {
      if (random() < 0.5) hurtPlayer(ENEMY[e.kind].damage, ENEMY[e.kind].name);
      else log('A bat snaps at you — and misses.');
      declareIntent(e);
      return;
    }
    const d = combatDist(e, p);
    let step = null;
    if (d <= ENEMY[e.kind].chase) step = nextStep(e.x, e.y, p.x, p.y, 'enemy');
    if (!step) {
      const dirs = shuffled(random, [[1, 0], [-1, 0], [0, 1], [0, -1]]);
      for (const [dx, dy] of dirs) {
        if (passableFor(e.x + dx, e.y + dy, 'enemy') && !enemyAt(e.x + dx, e.y + dy)) {
          step = [e.x + dx, e.y + dy];
          break;
        }
      }
    }
    if (step) { e.x = step[0]; e.y = step[1]; }
    declareIntent(e);
  }

  function enemyPhase(count) {
    for (let i = 0; i < count && !state.over; i += 1) {
      for (const e of [...enemies]) enemyAct(e);
    }
  }

  function checkObjective() {
    if (state.objectiveDone) return;
    const p = state.player;
    if (questKey === 'relic' && questTile && p.x === questTile.x && p.y === questTile.y) {
      state.objectiveDone = true;
      log('You lift the Sunken Relic. It is warm as a coal. The quest is done — head home.');
    } else if (questKey === 'curse' && questTile && p.x === questTile.x && p.y === questTile.y) {
      state.objectiveDone = true;
      log('You chant the old words at the Hollow Shrine. The curse lifts like morning fog.');
    }
    if (state.objectiveDone) changePass();
  }

  function checkWin() {
    const p = state.player;
    if (state.objectiveDone && p.x === trailhead.x && p.y === trailhead.y) {
      state.over = true;
      state.won = true;
      state.cause = `Quest complete in ${state.turn} turns, ${state.kills} foes slain, ${state.visited.size} of 9 regions seen.`;
      const homeLine = questKey === 'relic'
        ? 'You step onto the trailhead, relic in hand. The mountain lets you go.'
        : questKey === 'curse'
          ? 'You step onto the trailhead, the curse lifted. The mountain lets you go.'
          : 'You step onto the trailhead, the Beast driven out. The mountain lets you go.';
      log(homeLine);
    }
  }

  /** The pass changes behind you: a rockfall seals a gate, a goat trail opens, foes stir. */
  function changePass() {
    state.changed = true;
    const seal = pick(random, gates);
    tiles[seal.y][seal.x] = WALL;
    log(`The mountain groans — a rockfall seals the gate between Region ${seal.a} and Region ${seal.b}!`);
    const others = gates.filter((g) => g !== seal);
    const extra = pick(random, others);
    let opened = null;
    if (extra.wall === 'v') {
      const [x0, y0] = regionRect(extra.a);
      const gy = y0 + 1 + int(random, MAP.regionH - 2);
      if (tiles[gy][extra.x] === WALL) { tiles[gy][extra.x] = FLOOR; opened = { x: extra.x, y: gy, region: extra.a }; }
    } else {
      const [x0, y0] = regionRect(extra.a);
      const gx = x0 + 1 + int(random, MAP.regionW - 2);
      if (tiles[extra.y][gx] === WALL) { tiles[extra.y][gx] = FLOOR; opened = { x: gx, y: extra.y, region: extra.a }; }
    }
    if (opened) log(`A goat trail opens through the wall of Region ${opened.region} — a new way back.`);
    // Two wolves, drawn by the noise, appear near you.
    let placed = 0;
    for (let tries = 0; tries < 40 && placed < 2; tries += 1) {
      const x = state.player.x + int(random, 9) - 4;
      const y = state.player.y + int(random, 9) - 4;
      if (passableFor(x, y, 'enemy') && !enemyAt(x, y) && !(x === state.player.x && y === state.player.y)) {
        enemies.push({ kind: 'wolf', x, y, hp: ENEMY.wolf.hp, intent: 'wander', slow: false });
        placed += 1;
      }
    }
    if (placed > 0) log(`${placed === 2 ? 'Two wolves' : 'A wolf'}, drawn by the noise, pad${placed === 2 ? '' : 's'} into the pass.`);
  }

  function afterPlayerTurn(cost) {
    state.turn += 1;
    // Stepping onto the trailhead with the quest done ends the run at once: the mountain
    // does not get one last bite at you.
    checkWin();
    if (state.over) return;
    enemyPhase(cost);
    if (state.over) return;
    // The cold: standing in the snowfield without the cloak bites every few turns.
    if (regionAt(state.player.x, state.player.y) === snowRegion && !hasGear('cloak')) {
      state.cold += 1;
      if (state.cold >= COLD_TURNS) {
        state.cold = 0;
        state.player.hp -= 1;
        log('The mountain cold bites (-1 HP). A warm cloak would stop it.');
        if (state.player.hp <= 0) {
          state.player.hp = 0;
          state.over = true;
          state.won = false;
          state.cause = `Frozen in the snowfield on turn ${state.turn}.`;
          log('The cold takes you.');
        }
      }
    }
    checkWin();
  }

  function pickUpAt(x, y) {
    const it = itemAt(x, y);
    if (!it) return;
    items.splice(items.indexOf(it), 1);
    if (it.kind === 'ration') {
      state.player.rations += 1;
      log('You pocket the rations. (E to eat, +4 HP.)');
    } else if (it.kind === 'edge') {
      state.player.edge = true;
      log('You take the Iron Edge. Your blade now strikes for 2 damage.');
    } else {
      state.player.gear.push(it.kind);
      log(`You take the ${GEAR[it.kind].name} — ${GEAR[it.kind].note}.`);
    }
  }

  function checkSignpost() {
    const p = state.player;
    if (!state.clueRead && Math.abs(p.x - signpost.x) + Math.abs(p.y - signpost.y) <= 1) {
      state.clueRead = true;
      log(`The signpost reads: ${clueText}`);
    }
  }

  /**
   * One player action. Returns true when a turn was spent (the foes then act), false when the
   * move was refused and no turn passes (bumping a wall, a chasm with no rope).
   */
  function act(action) {
    if (state.over) return false;
    const p = state.player;
    if (action.type === 'wait') {
      afterPlayerTurn(1);
      return true;
    }
    if (action.type === 'eat') {
      if (p.rations <= 0) { log('No rations left.'); return false; }
      if (p.hp >= p.maxHp) { log('You are already hale — save the rations.'); return false; }
      p.rations -= 1;
      p.hp = Math.min(p.maxHp, p.hp + PLAYER.rationHeal);
      log(`You eat. (+${PLAYER.rationHeal} HP, now ${p.hp}/${p.maxHp}.)`);
      afterPlayerTurn(1);
      return true;
    }
    // Move.
    const nx = p.x + action.dx;
    const ny = p.y + action.dy;
    const foe = enemyAt(nx, ny);
    if (foe) {
      const dmg = p.edge ? PLAYER.edgeDamage : PLAYER.damage;
      foe.hp -= dmg;
      log(`You strike the ${ENEMY[foe.kind].name} (${dmg} dmg). ${ENEMY[foe.kind].name} HP ${Math.max(0, foe.hp)}/${ENEMY[foe.kind].hp}.`);
      if (foe.hp <= 0) {
        enemies.splice(enemies.indexOf(foe), 1);
        state.kills += 1;
        log(`The ${ENEMY[foe.kind].name} falls.`);
        if (foe.kind === 'beast') {
          state.objectiveDone = true;
          log('The Beast is driven out. The pass is quiet — head home.');
          changePass();
        }
      }
      afterPlayerTurn(1);
      return true;
    }
    const ch = tileAt(nx, ny);
    if (ch === WALL || ch === TREE) { log('The rock does not move.'); return false; }
    if (ch === CHASM && !hasGear('rope')) { log('The chasm is too wide — you need rope.'); return false; }
    if (ch === BRAMBLE && !hasGear('torch')) { log('Thorns bar the den — a torch would burn them.'); return false; }
    if (ch === BRAMBLE && hasGear('torch')) {
      tiles[ny][nx] = FLOOR;
      log('Your torch burns the bramble away.');
    }
    p.x = nx;
    p.y = ny;
    state.visited.add(regionAt(nx, ny));
    pickUpAt(nx, ny);
    checkSignpost();
    checkObjective();
    const cost = ch === WATER ? WATER_COST : 1;
    afterPlayerTurn(cost);
    return true;
  }

  /** Foes the player can see right now (darkness hides the far ones), nearest first. */
  function visibleEnemies() {
    const p = state.player;
    const dark = regionAt(p.x, p.y) === darkRegion && !hasGear('lantern');
    return enemies
      .filter((e) => {
        if (dark && dist(e, p) > DARK_RADIUS) return false;
        return regionAt(e.x, e.y) === regionAt(p.x, p.y) || dist(e, p) <= 8;
      })
      .sort((a, b) => dist(a, p) - dist(b, p));
  }

  return {
    state,
    regionAt,
    tileAt,
    act,
    hasGear,
    intentText,
    visibleEnemies,
    themes,
    trailhead,
    signpost,
    nextStep,
    passableFor,
  };
}
