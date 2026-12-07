// Keyboard + mouse input. Tracks pressed keys and queued clicks.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.justPressed = new Set(); // keys pressed since last frame (survives fast taps)
    this.clicks = []; // {x, y} in canvas logical coordinates
    this._onKeyDown = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      this.keys.add(k);
      this.keys.add(e.key);
      this.justPressed.add(k);
      this.justPressed.add(e.key);
    };
    this._onKeyUp = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      this.keys.delete(k);
      this.keys.delete(e.key);
    };
    this._onClick = (e) => {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) * (canvas.width / r.width);
      const y = (e.clientY - r.top) * (canvas.height / r.height);
      this.clicks.push({ x, y });
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('click', this._onClick);
  }

  down(...names) { return names.some((n) => this.keys.has(n)); }

  // True if the key went down since the last frame (edge-triggered).
  wasPressed(...names) { return names.some((n) => this.justPressed.has(n)); }
  clearPressed() { this.justPressed.clear(); }

  // Movement vector from WASD / arrows, normalised.
  moveVector() {
    let x = 0, y = 0;
    if (this.down('a', 'ArrowLeft')) x -= 1;
    if (this.down('d', 'ArrowRight')) x += 1;
    if (this.down('w', 'ArrowUp')) y -= 1;
    if (this.down('s', 'ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    return { x, y };
  }

  takeClicks() { const c = this.clicks; this.clicks = []; return c; }
}
