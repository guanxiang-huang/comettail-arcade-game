// Keyboard and mouse, read fresh every frame: held keys steer, the pointer
// steers too, and single presses (start, pause, restart) arrive as edges.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, inside: false, down: false, movedAt: 0 };
    this.anyGesture = false;

    window.addEventListener('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.held.add(event.code);
      this.anyGesture = true;
    });
    window.addEventListener('keyup', (event) => {
      this.held.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.held.clear();
    });
    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.mouse.inside = true;
      this.mouse.movedAt = performance.now();
    });
    canvas.addEventListener('mousedown', (event) => {
      event.preventDefault();
      this.mouse.down = true;
      this.anyGesture = true;
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.mouse.inside = true;
      this.mouse.movedAt = performance.now();
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  /** -1 left, +1 right, 0 straight: arrows or A/D. */
  turn() {
    const left = this.held.has('ArrowLeft') || this.held.has('KeyA');
    const right = this.held.has('ArrowRight') || this.held.has('KeyD');
    if (left && !right) return -1;
    if (right && !left) return 1;
    return 0;
  }

  /** True while Space or the mouse button is held: the boost. */
  boost() {
    return this.held.has('Space') || this.mouse.down;
  }

  /** Angle from the player toward the pointer, when the mouse moved recently. */
  pointerAngle(player, nowMs) {
    if (!this.mouse.inside) return null;
    if (nowMs - this.mouse.movedAt > 2500) return null;
    const dx = this.mouse.x - player.x;
    const dy = this.mouse.y - player.y;
    if (dx * dx + dy * dy < 40 * 40) return null;
    return Math.atan2(dy, dx);
  }

  /** True once for a key pressed since the last frame; the frame consumes it. */
  wasPressed(code) {
    return this.pressed.has(code);
  }

  /** Call at the end of each frame: a press lives for exactly one frame. */
  endFrame() {
    this.pressed.clear();
  }
}
