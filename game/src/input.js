// NOVA SALVAGE — input. Keyboard and mouse in one place: the world reads
// held keys and the pointer each step, and never touches DOM events itself.
import { KEYS } from './config.js';

function matches(list, code) {
  return list.indexOf(code) !== -1;
}

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.pressed = new Set(); // codes pressed since the last consumePresses()
    this.canvas = canvas;

    window.addEventListener('keydown', (event) => {
      if (matches(KEYS.up, event.code) || matches(KEYS.down, event.code) ||
          matches(KEYS.left, event.code) || matches(KEYS.right, event.code) ||
          event.code === 'Space') {
        event.preventDefault();
      }
      if (!event.repeat) {
        this.keys.add(event.code);
        this.pressed.add(event.code);
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
    });
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
    });
    canvas.addEventListener('pointerdown', (event) => {
      this.mouseDown = true;
      this.pressed.add('Pointer');
      const rect = canvas.getBoundingClientRect();
      this.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
    });
    window.addEventListener('pointerup', () => {
      this.mouseDown = false;
    });
  }

  held(list) {
    return list.some((code) => this.keys.has(code));
  }

  get up() { return this.held(KEYS.up); }
  get down() { return this.held(KEYS.down); }
  get left() { return this.held(KEYS.left); }
  get right() { return this.held(KEYS.right); }
  get firing() { return this.keys.has('Space') || this.mouseDown; }

  /** True once per physical press; the screens consume these each frame. */
  wasPressed(list) {
    return list.some((code) => this.pressed.has(code));
  }

  consumePresses() {
    this.pressed.clear();
  }
}
