// Keyboard and pointer input, taken as events, never as guesses: each frame the session asks for
// the key presses and the clicks since the last one, so a press between two frames is never lost
// and never counted twice. The pointer is reported in page coordinates; the renderer turns it
// into playfield coordinates.

export function createInput(target) {
  const pressed = [];
  const clicks = [];
  const pointer = { x: 0, y: 0, inside: false };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    pressed.push(event.code);
    if (['Space', 'Enter', 'ArrowLeft', 'ArrowRight', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7'].includes(event.code)) event.preventDefault();
  });

  target.addEventListener('pointermove', (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.inside = true;
  });

  target.addEventListener('pointerdown', (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.inside = true;
    clicks.push({ x: event.clientX, y: event.clientY, button: event.button });
  });

  target.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });

  return {
    pointer,
    /** The key codes pressed since the last call. */
    takePressed() {
      const taken = pressed.slice();
      pressed.length = 0;
      return taken;
    },
    /** The clicks since the last call. */
    takeClicks() {
      const taken = clicks.slice();
      clicks.length = 0;
      return taken;
    },
  };
}
