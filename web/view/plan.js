// A map from above, as large as one wants: x to the right and z down, in metres.
const STEPS = [0.5, 1, 2, 5, 10, 20, 50, 100];
export const COLORS = { back: "#0d1220", line: "#1d2740", text: "#7886a8", floor: "#26345a", wall: "#8fa0c8", unseen: "#5d6b92", mine: "#ffc857", player: "#58c7ff", enemy: "#ff6b7a", chosen: "#ffffff" };

export class Plan {
  // given: {draw(context, plan), press(place, event) → true if it is about something, move(place, event)}
  constructor(canvas, given) {
    Object.assign(this, { canvas, given, middle: [0, 0], scale: 14, context: canvas.getContext("2d") });
    let held = null;
    canvas.addEventListener("contextmenu", event => event.preventDefault());
    canvas.addEventListener("pointerdown", event => {
      canvas.setPointerCapture(event.pointerId);
      const own = event.button === 0 && !event.shiftKey && given.press?.(this.place(event), event);
      held = { x: event.clientX, y: event.clientY, own, far: 0 };
    });
    canvas.addEventListener("pointermove", event => {
      if (!held) return given.over?.(this.place(event), event);
      if (held.own) return given.move?.(this.place(event), event);
      const x = event.clientX - held.x, y = event.clientY - held.y;
      this.middle = [this.middle[0] - x / this.scale, this.middle[1] - y / this.scale];
      Object.assign(held, { x: event.clientX, y: event.clientY, far: held.far + Math.abs(x) + Math.abs(y) });
      this.draw();
    });
    canvas.addEventListener("pointerup", event => { if (held?.own) given.end?.(this.place(event), event); else if (held && held.far < 4 && event.button === 0) given.click?.(this.place(event), event); held = null; });
    canvas.addEventListener("wheel", event => {
      event.preventDefault();
      const before = this.place(event);
      this.scale = Math.min(200, Math.max(0.8, this.scale * Math.exp(-event.deltaY * 0.0012)));
      const after = this.place(event);
      this.middle = this.middle.map((value, i) => value + before[i] - after[i]);
      this.draw();
    }, { passive: false });
    this.watch = new ResizeObserver(() => this.draw());
    this.watch.observe(canvas);
  }
  end() { this.watch.disconnect(); }

  place(event) {
    const box = this.canvas.getBoundingClientRect();
    return [(event.clientX - box.left - box.width / 2) / this.scale + this.middle[0], (event.clientY - box.top - box.height / 2) / this.scale + this.middle[1]];
  }
  at([x, z]) {
    return [(x - this.middle[0]) * this.scale + this.canvas.clientWidth / 2, (z - this.middle[1]) * this.scale + this.canvas.clientHeight / 2];
  }

  frame(points, room = 1) {                          // So as to see all of them.
    if (!points.length) return;
    const low = [0, 1].map(k => Math.min(...points.map(point => point[k]))), high = [0, 1].map(k => Math.max(...points.map(point => point[k])));
    this.middle = low.map((value, k) => (value + high[k]) / 2);
    const { clientWidth: wide, clientHeight: tall } = this.canvas;
    this.scale = Math.min(80, Math.max(0.8, Math.min((wide || 600) / (high[0] - low[0] + 4), (tall || 400) / (high[1] - low[1] + 4)) / room));
    this.draw();
  }

  draw() {
    const { canvas, context, scale } = this, share = devicePixelRatio || 1, { clientWidth: wide, clientHeight: tall } = canvas;
    if (!wide) return;
    if (canvas.width !== Math.round(wide * share) || canvas.height !== Math.round(tall * share)) Object.assign(canvas, { width: Math.round(wide * share), height: Math.round(tall * share) });
    context.setTransform(share, 0, 0, share, 0, 0);
    context.fillStyle = COLORS.back;
    context.fillRect(0, 0, wide, tall);
    this.given.draw(context, this);
    const step = STEPS.find(one => one * scale > 45) ?? 200, [left, top] = [this.middle[0] - wide / 2 / scale, this.middle[1] - tall / 2 / scale];
    context.font = "11px system-ui";
    context.lineWidth = 1;
    for (let x = Math.ceil(left / step) * step; x < left + wide / scale; x += step) { const [at] = this.at([x, 0]); this.line([[at, 0], [at, tall]], x === 0 ? "#34446e" : COLORS.line, 1, true); context.fillStyle = COLORS.text; context.fillText(+x.toFixed(1), at + 3, tall - 5); }
    for (let z = Math.ceil(top / step) * step; z < top + tall / scale; z += step) { const [, at] = this.at([0, z]); this.line([[0, at], [wide, at]], z === 0 ? "#34446e" : COLORS.line, 1, true); context.fillStyle = COLORS.text; context.fillText(+z.toFixed(1), 4, at - 3); }
    this.given.after?.(context, this);
  }

  line(points, color, width = 1, screen = false, dash = []) {
    const { context } = this;
    context.strokeStyle = color; context.lineWidth = width;
    context.setLineDash(dash);
    context.beginPath();
    points.forEach((point, i) => context[i ? "lineTo" : "moveTo"](...(screen ? point : this.at(point))));
    context.stroke();
    context.setLineDash([]);
  }
  ring(middle, radius, color, width = 1, dash = []) {
    const { context } = this;
    context.strokeStyle = color; context.lineWidth = width;
    context.setLineDash(dash);
    context.beginPath();
    context.arc(...this.at(middle), radius * this.scale, 0, 7);
    context.stroke();
    context.setLineDash([]);
  }
  floors(floors) {
    const { context } = this;
    context.fillStyle = COLORS.floor;
    context.strokeStyle = COLORS.floor;
    context.lineWidth = 0.7;
    for (const points of floors) {
      context.beginPath();
      points.forEach(([x, , z], i) => context[i ? "lineTo" : "moveTo"](...this.at([x, z])));
      context.closePath();
      context.fill();
      context.stroke();
    }
  }
  // Somebody, and which way they look: turn, in radians, from z to x.
  somebody([x, , z, turn], color, label = "") {
    const { context } = this, [px, py] = this.at([x, z]);
    context.fillStyle = color;
    context.beginPath();
    context.arc(px, py, 5, 0, 7);
    context.fill();
    this.line([[px, py], [px + Math.sin(turn) * 12, py + Math.cos(turn) * 12]], color, 2, true);
    if (label) { context.font = "11px system-ui"; context.fillText(label, px + 8, py - 6); }
  }
}

export function farFrom([x, z], [ax, az], [bx, bz]) {     // From a place to a wall.
  const [dx, dz] = [bx - ax, bz - az], share = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * share, z - az - dz * share);
}
