// Boot and the one loop: input is read every frame and each key press is one turn, then the
// renderer paints what is there. The game moves between three screens: title, play, and the
// run's end (victory or death). A click on the map sets a walk target the loop steps toward.
//
// ?seed=N fixes the mountain. ?shot=start|play|return|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { MAP } from './config.js';
import { createWorld } from './world.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { ACTION_CONFIRM, ACTION_NEW, createInput } from './input.js';
import { stageShot } from './shots.js';

/** Milliseconds between click-to-walk steps: a stroll, not a teleport. */
const WALK_MS = 130;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 2147483647);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

let world = createWorld(seed);
let screen = SCREEN_TITLE;
let walkTarget = null;
let lastWalk = 0;
let announced = 0;

function announce(message) {
  status.textContent = message;
}

function newGame(nextSeed) {
  world = createWorld(nextSeed);
  screen = SCREEN_TITLE;
  walkTarget = null;
  announced = 0;
  announce(`Seed ${nextSeed}. ${world.state.quest}. Press Enter to climb.`);
}

function clickToTile(click) {
  const rect = canvas.getBoundingClientRect();
  const px = (click.clientX - rect.left) * (canvas.width / rect.width);
  const py = (click.clientY - rect.top) * (canvas.height / rect.height);
  const lx = (px - renderer.view.x) / renderer.view.scale;
  const ly = (py - renderer.view.y) / renderer.view.scale;
  const tx = Math.floor((lx - MAP.x0) / MAP.tile);
  const ty = Math.floor((ly - MAP.y0) / MAP.tile);
  if (tx < 0 || tx >= MAP.cols || ty < 0 || ty >= MAP.rows) return null;
  return { x: tx, y: ty };
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  announce(`Seed ${seed}. ${world.state.quest}. Press Enter to climb.`);

  function frame(now) {
    requestAnimationFrame(frame);
    const action = input.takeAction();
    const click = input.takeClick();
    if (click) walkTarget = clickToTile(click);

    if (action?.type === ACTION_NEW) {
      newGame(Math.floor(Math.random() * 2147483647));
    } else if (screen === SCREEN_TITLE && action?.type === ACTION_CONFIRM) {
      screen = SCREEN_PLAY;
      announce('Playing. The signpost by the trailhead has the clue.');
    } else if (screen === SCREEN_PLAY && action) {
      walkTarget = null;
      if (action.type === 'move' || action.type === 'wait' || action.type === 'eat') {
        world.act(action);
        if (world.state.over) screen = SCREEN_OVER;
      }
    } else if (screen === SCREEN_PLAY && walkTarget && now - lastWalk >= WALK_MS) {
      lastWalk = now;
      const p = world.state.player;
      if (p.x === walkTarget.x && p.y === walkTarget.y) {
        walkTarget = null;
      } else {
        const step = world.nextStep(p.x, p.y, walkTarget.x, walkTarget.y, 'player');
        if (!step) walkTarget = null;
        else {
          world.act({ type: 'move', dx: step[0] - p.x, dy: step[1] - p.y });
          if (world.state.over) screen = SCREEN_OVER;
        }
      }
    }

    // Screen readers hear the newest log line.
    if (world.state.log.length > announced) {
      announced = world.state.log.length;
      announce(world.state.log[world.state.log.length - 1]);
    }
    renderer.draw(world, screen);
  }

  // Leaving the tab does nothing to a turn-based game, so there is no pause to manage.
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
