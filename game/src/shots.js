// The screenshot scenes behind ?shot=start|play|return|end. Each one plays the real rules
// forward from a fresh world, steered by a simple autopilot that reads the signpost, fetches
// the gear the quest needs, and walks the pass — fighting when a foe blocks the way, eating
// when hurt — so every frame is what a short game really looks like, and the same seed always
// gives the same frame.
import { PLAYER } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const MAX_TURNS = 600;

function cheb(ax, ay, bx, by) {
  // Combat distance is Manhattan: every move in the game is four-way, so a foe diagonally
  // beside you is out of reach. The autopilot measures adjacency the same way the rules do.
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

/** The autopilot's next destination: the signpost, then the gear the quest needs, then the
 * quest's ground, then home. Null when there is nowhere left to go. */
function currentGoal(world) {
  const s = world.state;
  if (!s.clueRead) return { x: world.signpost.x, y: world.signpost.y, arrive: 1 };
  // The Beast is a hard fight: fetch rope, then the Iron Edge across the chasm, then the
  // torch for its bramble ring. Every quest fetches the lantern first (the Dark Hollow is
  // blind without it) and the cloak too — crossing the snowfield without it bites, and the
  // way home may cross it.
  const need = s.questKey === 'relic' ? ['lantern', 'rope', 'cloak'] : s.questKey === 'curse' ? ['lantern', 'cloak'] : ['lantern', 'rope', 'edge', 'cloak', 'torch'];
  for (const kind of need) {
    const has = kind === 'edge' ? s.player.edge : world.hasGear(kind);
    if (!has) {
      const it = s.items.find((i) => i.kind === kind);
      if (it) return { x: it.x, y: it.y, arrive: 0 };
    }
  }
  if (!s.objectiveDone) {
    if (s.questKey === 'beast') {
      const beast = s.enemies.find((e) => e.kind === 'beast');
      if (beast) return { x: beast.x, y: beast.y, arrive: 1 };
    } else if (s.questTile) return { x: s.questTile.x, y: s.questTile.y, arrive: 0 };
  }
  return { x: world.trailhead.x, y: world.trailhead.y, arrive: 0 };
}

function playerDamage(world) {
  return world.state.player.edge ? PLAYER.edgeDamage : PLAYER.damage;
}

function isTelegraph(e) {
  return e.intent === 'attack' || e.intent === 'lunge' || e.intent === 'slam' || e.intent === 'rear';
}

/** One step to the adjacent tile furthest from every foe (for dodging a declared blow). */
function stepAway(world) {
  const s = world.state;
  const p = s.player;
  let best = null;
  let bestScore = -1;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const nx = p.x + dx;
    const ny = p.y + dy;
    if (!world.passableFor(nx, ny, 'player') || s.enemies.some((e) => e.x === nx && e.y === ny)) continue;
    const score = Math.min(...s.enemies.map((e) => cheb(e.x, e.y, nx, ny)));
    if (score > bestScore) { bestScore = score; best = { dx, dy }; }
  }
  if (!best) return false;
  world.act({ type: 'move', dx: best.dx, dy: best.dy });
  return true;
}

/**
 * One autopilot turn. Returns false when the run is over or there is no move to make. The
 * tactic, the one the game teaches: kill what you can kill, step out of a declared blow and
 * come back after it whiffs, eat when hurt and safe, otherwise walk toward the goal.
 */
function autopilotStep(world) {
  const s = world.state;
  const p = s.player;
  if (s.over) return false;
  const adjacent = s.enemies.filter((e) => cheb(e.x, e.y, p.x, p.y) <= 1);
  if (adjacent.length > 0) {
    const foe = adjacent[0];
    // Kill it if one blow does it.
    if (foe.hp <= playerDamage(world)) {
      world.act({ type: 'move', dx: foe.x - p.x, dy: foe.y - p.y });
      return true;
    }
    // A winded foe cannot answer: strike for free.
    if (foe.intent === 'winded') {
      world.act({ type: 'move', dx: foe.x - p.x, dy: foe.y - p.y });
      return true;
    }
    // A blow is declared for next turn: trade it against a weak foe while hale (a wolf's
    // bite costs 1 HP; two blows kill it), and trade it against the Beast while hale too —
    // stepping away from the Beast every time resets the fight and it never dies. A rearing
    // Beast (3 dmg) is always worth dodging unless the blow kills it. The Warden's hammer
    // is worth dodging, then punish the whiff.
    if (isTelegraph(foe)) {
      if (foe.kind === 'beast' && foe.intent !== 'rear' && p.hp >= 6) {
        world.act({ type: 'move', dx: foe.x - p.x, dy: foe.y - p.y });
        return true;
      }
      // A Warden's hammer is dodgeable, but a Warden standing in your way has to be
      // fought sometime: trade blows while hale (3 hits kill it, two slams cost 4 HP).
      if (foe.kind === 'warden' && p.hp >= 7) {
        world.act({ type: 'move', dx: foe.x - p.x, dy: foe.y - p.y });
        return true;
      }
      if ((foe.kind === 'wolf' || foe.kind === 'bat') && p.hp >= 4) {
        world.act({ type: 'move', dx: foe.x - p.x, dy: foe.y - p.y });
        return true;
      }
      if (p.hp <= 4 && p.rations > 0) {
        world.act({ type: 'eat' });
        return true;
      }
      return stepAway(world);
    }
    // No blow declared yet (it declares this turn): trade blows while hale, else back off.
    if ((foe.kind === 'wolf' || foe.kind === 'bat') && p.hp >= 5) {
      world.act({ type: 'move', dx: foe.x - p.x, dy: foe.y - p.y });
      return true;
    }
    if (foe.kind === 'warden' && p.hp >= 7) {
      world.act({ type: 'move', dx: foe.x - p.x, dy: foe.y - p.y });
      return true;
    }
    if (p.hp <= 4 && p.rations > 0) {
      world.act({ type: 'eat' });
      return true;
    }
    return stepAway(world);
  }
  if (p.hp <= 5 && p.rations > 0) {
    world.act({ type: 'eat' });
    return true;
  }
  const goal = currentGoal(world);
  if (!goal) return false;
  if (cheb(p.x, p.y, goal.x, goal.y) <= goal.arrive) {
    // Standing on the goal (or beside it): for the signpost and the beast, one more step in.
    if (goal.arrive === 1 && cheb(p.x, p.y, goal.x, goal.y) === 1) {
      world.act({ type: 'move', dx: goal.x - p.x, dy: goal.y - p.y });
      return true;
    }
    return false;
  }
  const step = world.nextStep(p.x, p.y, goal.x, goal.y, 'player');
  if (!step) {
    // No path (a gate the pass changed?): step greedily toward the goal.
    const dx = Math.sign(goal.x - p.x);
    const dy = Math.sign(goal.y - p.y);
    if (dx !== 0 && world.passableFor(p.x + dx, p.y, 'player')) {
      world.act({ type: 'move', dx, dy: 0 });
      return true;
    }
    if (dy !== 0 && world.passableFor(p.x, p.y + dy, 'player')) {
      world.act({ type: 'move', dx: 0, dy });
      return true;
    }
    return false;
  }
  world.act({ type: 'move', dx: step[0] - p.x, dy: step[1] - p.y });
  return true;
}

/** Walk toward the nearest ordinary foe — a wolf or a warden, never a bat (bats strike without
 * warning, so there is no telegraph to show) and never the Beast — until one stands beside you
 * with its attack declared: the frame is an ordinary encounter with a real choice on screen. */
function stagePlay(world) {
  const s = world.state;
  for (let turn = 0; turn < 250 && !s.over; turn += 1) {
    const p = s.player;
    const near = s.enemies.filter((e) => (e.kind === 'wolf' || e.kind === 'warden') && cheb(e.x, e.y, p.x, p.y) <= 1 && isTelegraph(e));
    if (near.length > 0) return { screen: SCREEN_PLAY, best: 0 };
    // A bat beside you is a free kill, not a scene: strike it and walk on.
    const bat = s.enemies.find((e) => e.kind === 'bat' && cheb(e.x, e.y, p.x, p.y) <= 1);
    if (bat) {
      world.act({ type: 'move', dx: bat.x - p.x, dy: bat.y - p.y });
      continue;
    }
    // Walk toward the nearest wolf or warden.
    let foe = null;
    let best = Infinity;
    for (const e of s.enemies) {
      if (e.kind !== 'wolf' && e.kind !== 'warden') continue;
      const d = cheb(e.x, e.y, p.x, p.y);
      if (d < best) { best = d; foe = e; }
    }
    if (!foe) break;
    if (best <= 1) {
      // Beside the foe: wait one turn so it declares its attack, then the frame is set.
      world.act({ type: 'wait' });
      continue;
    }
    const step = world.nextStep(p.x, p.y, foe.x, foe.y, 'player');
    if (!step) break;
    world.act({ type: 'move', dx: step[0] - p.x, dy: step[1] - p.y });
  }
  return { screen: SCREEN_PLAY, best: 0 };
}

/** Play the quest through, then walk a few turns back toward home: the changed pass on screen. */
function stageReturn(world) {
  const s = world.state;
  for (let turn = 0; turn < MAX_TURNS && !s.objectiveDone && !s.over; turn += 1) {
    if (!autopilotStep(world)) break;
  }
  if (!s.objectiveDone) return { screen: SCREEN_PLAY, best: 0 };
  for (let turn = 0; turn < 10 && !s.over; turn += 1) {
    if (!autopilotStep(world)) break;
  }
  return { screen: SCREEN_PLAY, best: 0 };
}

/** Play the whole run out: quest, then home. */
function stageEnd(world) {
  const s = world.state;
  for (let turn = 0; turn < MAX_TURNS && !s.over; turn += 1) {
    if (!autopilotStep(world)) break;
  }
  return { screen: s.over ? SCREEN_OVER : SCREEN_PLAY, best: 0 };
}

/**
 * Set `world` to the named scene (start, play, return or end; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name === 'play') return stagePlay(world);
  if (name === 'return') return stageReturn(world);
  if (name === 'end') return stageEnd(world);
  return { screen: SCREEN_TITLE, best: 0 };
}

// Exported for the headless logic test, so a run can be driven one turn at a time.
export { autopilotStep, currentGoal };
