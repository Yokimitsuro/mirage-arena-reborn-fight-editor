// A map from above, as large as one wants: x to the right and z down, in metres.
export const COLORS = {
  back: "#0d1220", line: "#1d2740", axis: "#34446e", text: "#7886a8", floor: "#26345a", wall: "#8fa0c8", unseen: "#5d6b92",
  mine: "#ffc857", player: "#58c7ff", enemy: "#ff6b7a", chosen: "#ffffff",
};
const STEPS = [0.5, 1, 2, 5, 10, 20, 50, 100], LONGEST_STEP = 200;       // Metres between two lines.
const LEAST_STEP = 45;                     // Pixels between them.
const LEAST_SCALE = 0.8, MOST_SCALE = 200, USUAL_SCALE = 14, MOST_FRAMED = 80;      // Pixels of a metre.
const NEARER = 0.0012;
const ROOM = 4;                            // Metres round what is framed.
const STILL = 4;                           // A press that moves less than this is a click.
const LETTERS = "11px system-ui";
const WHOLE_TURN = 7;                      // A bit more than one, in radians.

export class Plan {
  // given: {draw(context, plan), after(context, plan): over its lines,
  //         press(place, event) → true if it is about something, move(place, event), end(place, event),
  //         click(place, event), over(place, event)}
  constructor(canvas, given) {
    Object.assign(this, { canvas, given, middle: [0, 0], scale: USUAL_SCALE, context: canvas.getContext("2d"), held: null });
    const on = (name, action, options) => canvas.addEventListener(name, event => action.call(this, event), options);
    on("contextmenu", event => event.preventDefault());
    on("pointerdown", this.pressed);
    on("pointermove", this.moved);
    on("pointerup", this.letGo);
    on("wheel", this.wheeled, { passive: false });
    this.watch = new ResizeObserver(() => this.draw());
    this.watch.observe(canvas);
  }
  end() {
    this.watch.disconnect();
  }

  // ---- the mouse

  pressed(event) {
    this.canvas.setPointerCapture(event.pointerId);
    const own = event.button === 0 && !event.shiftKey && this.given.press?.(this.place(event), event);
    this.held = { x: event.clientX, y: event.clientY, own, far: 0 };
  }
  moved(event) {
    const { held, given } = this;
    if (!held) return given.over?.(this.place(event), event);
    if (held.own) return given.move?.(this.place(event), event);
    const x = event.clientX - held.x, y = event.clientY - held.y;
    this.middle = [this.middle[0] - x / this.scale, this.middle[1] - y / this.scale];
    Object.assign(held, { x: event.clientX, y: event.clientY, far: held.far + Math.abs(x) + Math.abs(y) });
    return this.draw();
  }
  letGo(event) {
    const { held, given } = this;
    this.held = null;
    if (held?.own) given.end?.(this.place(event), event);
    else if (held && held.far < STILL && event.button === 0) given.click?.(this.place(event), event);
  }
  wheeled(event) {                         // What is under the pointer stays under it.
    event.preventDefault();
    const before = this.place(event);
    this.scale = Math.min(MOST_SCALE, Math.max(LEAST_SCALE, this.scale * Math.exp(-event.deltaY * NEARER)));
    const after = this.place(event);
    this.middle = this.middle.map((value, i) => value + before[i] - after[i]);
    this.draw();
  }

  // ---- places: [x, z]

  place(event) {
    const box = this.canvas.getBoundingClientRect();
    return [
      (event.clientX - box.left - box.width / 2) / this.scale + this.middle[0],
      (event.clientY - box.top - box.height / 2) / this.scale + this.middle[1],
    ];
  }
  at([x, z]) {
    const { canvas, middle, scale } = this;
    return [(x - middle[0]) * scale + canvas.clientWidth / 2, (z - middle[1]) * scale + canvas.clientHeight / 2];
  }
  frame(points, room = 1) {                // So as to see all of them.
    if (!points.length) return;
    const low = [0, 1].map(k => Math.min(...points.map(point => point[k])));
    const high = [0, 1].map(k => Math.max(...points.map(point => point[k])));
    const { clientWidth: wide, clientHeight: tall } = this.canvas;
    const fits = Math.min((wide || 600) / (high[0] - low[0] + ROOM), (tall || 400) / (high[1] - low[1] + ROOM));
    this.middle = low.map((value, k) => (value + high[k]) / 2);
    this.scale = Math.min(MOST_FRAMED, Math.max(LEAST_SCALE, fits / room));
    this.draw();
  }

  // ---- drawing

  draw() {
    const { canvas, context } = this, share = devicePixelRatio || 1, { clientWidth: wide, clientHeight: tall } = canvas;
    if (!wide) return;
    const width = Math.round(wide * share), height = Math.round(tall * share);
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    context.setTransform(share, 0, 0, share, 0, 0);
    context.fillStyle = COLORS.back;
    context.fillRect(0, 0, wide, tall);
    this.given.draw(context, this);
    this.drawMetres(wide, tall);
    this.given.after?.(context, this);
  }
  drawMetres(wide, tall) {
    const { context, scale, middle } = this, step = STEPS.find(one => one * scale > LEAST_STEP) ?? LONGEST_STEP;
    const values = (from, length) => {
      const found = [];
      for (let value = Math.ceil(from / step) * step; value < from + length; value += step) found.push(value);
      return found;
    };
    const mark = (value, line, x, y) => {
      this.line(line, value === 0 ? COLORS.axis : COLORS.line, 1, true);
      context.fillStyle = COLORS.text;
      context.fillText(+value.toFixed(1), x, y);
    };
    context.font = LETTERS;
    for (const x of values(middle[0] - wide / 2 / scale, wide / scale)) {
      const [at] = this.at([x, 0]);
      mark(x, [[at, 0], [at, tall]], at + 3, tall - 5);
    }
    for (const z of values(middle[1] - tall / 2 / scale, tall / scale)) {
      const [, at] = this.at([0, z]);
      mark(z, [[0, at], [wide, at]], 4, at - 3);
    }
  }

  // screen: whether the points are of the canvas, and not of the map.
  line(points, color, width = 1, screen = false, dash = []) {
    this.stroke(color, width, dash, context =>
      points.forEach((point, i) => context[i ? "lineTo" : "moveTo"](...(screen ? point : this.at(point)))));
  }
  ring(middle, radius, color, width = 1, dash = []) {
    this.stroke(color, width, dash, context => context.arc(...this.at(middle), radius * this.scale, 0, WHOLE_TURN));
  }
  stroke(color, width, dash, trace) {
    const { context } = this;
    Object.assign(context, { strokeStyle: color, lineWidth: width });
    context.setLineDash(dash);
    context.beginPath();
    trace(context);
    context.stroke();
    context.setLineDash([]);
  }
  floors(floors) {
    const { context } = this;
    Object.assign(context, { fillStyle: COLORS.floor, strokeStyle: COLORS.floor, lineWidth: 0.7 });
    for (const points of floors) {
      context.beginPath();
      points.forEach(([x, , z], i) => context[i ? "lineTo" : "moveTo"](...this.at([x, z])));
      context.closePath();
      context.fill();
      context.stroke();
    }
  }
  // A wall of a map's: {from, to, seen}. Those that are not seen are broken lines.
  mapWall({ from, to, seen }, width) {
    this.line([from, to], seen ? COLORS.wall : COLORS.unseen, width, false, seen ? [] : [5, 4]);
  }
  spot(place, color) {
    const [across, down] = this.at(place);
    this.context.fillStyle = color;
    this.context.fillRect(across - 3, down - 3, 6, 6);
  }
  // Somebody, and which way they look: turn, in radians, from z to x.
  somebody([x, , z, turn], color, label = "") {
    const { context } = this, [across, down] = this.at([x, z]);
    context.fillStyle = color;
    context.beginPath();
    context.arc(across, down, 5, 0, WHOLE_TURN);
    context.fill();
    this.line([[across, down], [across + Math.sin(turn) * 12, down + Math.cos(turn) * 12]], color, 2, true);
    if (!label) return;
    context.font = LETTERS;
    context.fillText(label, across + 8, down - 6);
  }
}

export function farFrom([x, z], [ax, az], [bx, bz]) {          // From a place to a wall.
  const [dx, dz] = [bx - ax, bz - az], along = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1);
  const share = Math.min(1, Math.max(0, along));
  return Math.hypot(x - ax - dx * share, z - az - dz * share);
}
