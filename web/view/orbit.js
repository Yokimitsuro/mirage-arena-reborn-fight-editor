// The camera of who looks round: it turns about a place, comes near and moves away.
import { add, axes, less, long, times } from "./matrix.js";

const TURN = 0.008, NEARER = 0.001;        // For each pixel that the mouse moves, and for its wheel.
const MOST_HIGH = 1.55;                    // Almost straight from above, or from under.
const LEAST_FAR = 0.3, MOST_FAR = 400;

const between = (low, value, high) => Math.min(high, Math.max(low, value));

export class Orbit {
  constructor(given = {}) {
    Object.assign(this, { to: [0, 1, 0], far: 9, side: 0.6, high: 0.35, angle: 45, tilt: 0 }, given);
  }
  get from() {
    const flat = Math.cos(this.high) * this.far;
    return add(this.to, [Math.sin(this.side) * flat, Math.sin(this.high) * this.far, Math.cos(this.side) * flat]);
  }

  take({ from, to, angle = 45 }) {         // So as to see the same as another.
    const way = less(from, to);
    this.far = Math.max(LEAST_FAR, long(way));
    Object.assign(this, { to: [...to], side: Math.atan2(way[0], way[2]), high: Math.asin(way[1] / this.far), angle });
  }

  turn(x, y) {
    this.side -= x * TURN;
    this.high = between(-MOST_HIGH, this.high + y * TURN, MOST_HIGH);
  }
  move(x, y, canvas) {
    const { right, up } = axes(this), share = this.far / canvas.clientHeight;
    this.to = add(this.to, add(times(right, -x * share), times(up, y * share)));
  }
  comeNear(wheel) {
    this.far = between(LEAST_FAR, this.far * Math.exp(wheel * NEARER), MOST_FAR);
  }

  // The mouse turns it with the left button, moves it with the other or with Shift, and brings it
  // near with the wheel. busy(event), if it has one, says that a press is for something else.
  follow(canvas, changed) {
    let held = null;
    const letGo = () => { held = null; };
    canvas.addEventListener("contextmenu", event => event.preventDefault());
    canvas.addEventListener("pointerdown", event => {
      if (this.busy?.(event)) return;
      canvas.setPointerCapture(event.pointerId);
      held = { x: event.clientX, y: event.clientY, moves: event.button > 0 || event.shiftKey };
    });
    canvas.addEventListener("pointermove", event => {
      if (!held) return;
      const x = event.clientX - held.x, y = event.clientY - held.y;
      Object.assign(held, { x: event.clientX, y: event.clientY });
      if (held.moves) this.move(x, y, canvas);
      else this.turn(x, y);
      changed();
    });
    canvas.addEventListener("pointerup", letGo);
    canvas.addEventListener("pointercancel", letGo);
    canvas.addEventListener("wheel", event => {
      event.preventDefault();
      this.comeNear(event.deltaY);
      changed();
    }, { passive: false });
  }
}
