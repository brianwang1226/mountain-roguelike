// Keyboard and pointer input. Key presses are queued as one-shot actions and taken once by the
// loop, so a press between two frames is never lost and never counted twice. A click on the map
// is reported as a tile; the loop walks toward it one turn at a time.

export const ACTION_CONFIRM = 'confirm';
export const ACTION_NEW = 'new';

const MOVES = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export function createInput(canvas) {
  const queue = [];
  let click = null;

  window.addEventListener('keydown', (event) => {
    if (MOVES[event.code]) {
      if (!event.repeat) queue.push({ type: 'move', dx: MOVES[event.code][0], dy: MOVES[event.code][1] });
    } else if (event.code === 'Period' || event.code === 'Space') {
      if (!event.repeat) queue.push({ type: 'wait' });
    } else if (event.code === 'KeyE') {
      if (!event.repeat) queue.push({ type: 'eat' });
    } else if (event.code === 'Enter') {
      if (!event.repeat) queue.push({ type: ACTION_CONFIRM });
    } else if (event.code === 'KeyN') {
      if (!event.repeat) queue.push({ type: ACTION_NEW });
    } else return;
    event.preventDefault();
  });

  canvas.addEventListener('pointerdown', (event) => {
    click = { clientX: event.clientX, clientY: event.clientY };
  });

  return {
    /** The next queued key action, or null. */
    takeAction() {
      return queue.shift() ?? null;
    },
    /** The last click's client coordinates, or null; cleared once read. The caller converts
     * them to a map tile through the renderer's view (the playfield is scaled and centred). */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
