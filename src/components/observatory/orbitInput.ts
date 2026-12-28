// Blend button turns over a fixed time. Applying the difference between
// successive samples preserves the exact angle, even on a slow display.
const duration = .52;
const ease = (t: number) => t * t * (3 - 2 * t);

export function createOrbitInput() {
  let pointer: number | null = null;
  let lastX = 0, lastY = 0;
  let dx = 0, dy = 0;
  const turns: { angle: number; elapsed: number }[] = [];
  const step = { yaw: 0, pitch: 0 };
  return {
    get active() { return !!(turns.length || dx || dy); },
    start(id: number, x: number, y: number) {
      turns.length = 0;
      pointer = id;
      lastX = x;
      lastY = y;
    },
    move(id: number, x: number, y: number) {
      if (id !== pointer) return;
      dx += x - lastX;
      dy += y - lastY;
      lastX = x;
      lastY = y;
    },
    end(id: number) {
      // Keep the last movement when the button is released between frames.
      if (pointer === id) pointer = null;
    },
    turn(angle: number) {
      turns.push({ angle, elapsed: 0 });
    },
    clear() {
      pointer = null;
      dx = dy = turns.length = 0;
    },
    sample(dt: number, radiansPerPixel: number, animate: boolean) {
      // Sample a single pointer target per frame. The short exponential tail
      // filters uneven event delivery without adding inertia to a long drag.
      const fraction = animate ? -Math.expm1(-26 * dt) : 1;
      const x = Math.abs(dx) < .01 ? dx : dx * fraction;
      const y = Math.abs(dy) < .01 ? dy : dy * fraction;
      dx -= x;
      dy -= y;
      step.yaw = -x * radiansPerPixel;
      step.pitch = -y * radiansPerPixel;
      for (let i = turns.length - 1; i >= 0; i--) {
        const turn = turns[i];
        const previous = turn.elapsed;
        turn.elapsed = animate ? Math.min(1, previous + dt / duration) : 1;
        step.yaw -= turn.angle * (ease(turn.elapsed) - ease(previous));
        if (turn.elapsed === 1) turns.splice(i, 1);
      }
      return step;
    },
  };
}
