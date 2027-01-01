// The walls that show an effect, chosen and drawn on the map from above.
import { documentOf } from "../../core/document.js";
import { usersOf } from "../../core/files.js";
import { mapFile, mapNamed } from "../../core/names.js";
import { store } from "../../core/store.js";
import { Text } from "../../formats/text.js";
import { readWalls, sameWall, toggleWalls, writeWall } from "../../formats/walls.js";
import { mapOf } from "../../game/load.js";
import { fill, h, tabs } from "../../ui/elements.js";
import { COLORS, Plan, farFrom } from "../../view/plan.js";
import { t } from "../../words/words.js";
import { drawPanel } from "./panel.js";

const NEAR = 9;                            // Pixels from a wall that are on it.
const LEAST_WALL = 0.2, LEAST_CIRCLE = 1;  // Metres: what is smaller was not meant.
const TOOLS = { choose: "wallsChoose", wall: "wallsDraw", circle: "wallsCircle" };
const NOTHING = { floors: [], walls: [] };

export function wallsEditor(name) {
  const editor = new WallsEditor(name);
  return { element: editor.element, end: () => editor.plan.end() };
}

// The map of the fight that has them or, if none does, the one that they are called as.
function whoseWalls(name, fight) {
  const said = new Text(store.mod.texts[fight] ?? "").get("map");
  return mapNamed(said) ?? mapNamed(name.slice(0, -".walls".length).replace(/_/g, " ")) ?? mapNamed("Arena");
}

class WallsEditor {
  constructor(name) {
    const [fight] = usersOf(name);
    Object.assign(this, { fight, map: whoseWalls(name, fight), document: documentOf(name) });
    this.shape = NOTHING;                  // Of its map: its floors and its walls.
    this.tool = "choose";
    this.drawn = null;                     // The one that is being drawn.
    this.chosen = null;                    // The line of the one that is.
    this.over = null;                      // The map's own under the pointer.
    this.side = h("div.panel");
    this.help = h("p.quiet");
    this.tools = h("div.tabs");
    const canvas = h("canvas.plan");
    this.plan = new Plan(canvas, {
      draw: (_, plan) => plan.floors(this.shape.floors),
      after: () => this.draw(),
      press: place => this.startDrawing(place),
      move: place => this.goOnDrawing(place),
      end: () => this.endDrawing(),
      over: place => this.pointAt(place),
      click: place => this.choose(place),
    });
    this.element = h("div.editor.split",
      h("div.column.whole", h("div.row", this.tools, this.help), canvas, store.start.hasGame ? null : h("p.quiet", t("needsGame"))),
      this.side);
    this.setTool("choose");
    requestAnimationFrame(() => this.load());
  }

  async load() {
    const { map } = this;
    this.shape = map && store.start.hasGame ? await mapOf(mapFile(map.number)).catch(() => this.shape) : NOTHING;
    this.panel();
    this.plan.frame([...this.shape.walls, ...this.inText()].flatMap(endsOf));
  }
  setMap(name) {
    this.map = mapNamed(name);
    this.load();
  }

  // ---- the text

  change(action, label = "") {
    this.document.change(action, label);
    this.plan.draw();
  }
  inText() {                               // Those that show the effect.
    return readWalls(this.document.read()).filter(wall => !wall.off);
  }
  isIn(wall) {
    return this.inText().some(one => sameWall(one, wall));
  }
  toggle(walls) {
    this.change(text => toggleWalls(text, walls));
  }
  theChosen() {
    return this.inText().find(one => one.at === this.chosen);
  }

  // ---- the page

  panel() {
    this.help.textContent = t(TOOLS[this.tool]);
    drawPanel(this);
  }
  setTool(tool) {
    this.tool = tool;
    const rows = [["choose", t("choose")], ["wall", `＋ ${t("wall")}`], ["circle", `＋ ${t("circle")}`]];
    fill(this.tools, tabs(rows, tool, one => this.setTool(one)));
    this.panel();
  }
  draw() {
    const { plan, over, chosen, drawn } = this;
    for (const wall of this.shape.walls) plan.mapWall(wall, over === wall ? 4 : 1.5);
    for (const wall of [...this.inText(), ...(drawn ? [drawn] : [])]) {
      const color = wall !== drawn && wall.at === chosen ? COLORS.chosen : COLORS.mine;
      if (wall.from) {
        plan.line([wall.from, wall.to], color, 4);
        plan.spot(middleOf(wall), color);
      } else {
        plan.ring(wall.middle, wall.radius, color, 4);
      }
    }
  }

  // ---- the mouse. place: [x, z]

  startDrawing(place) {
    if (this.tool === "wall") this.drawn = { from: place, to: place, low: null };
    else if (this.tool === "circle") this.drawn = { middle: place, radius: 0.1, low: null };
    return Boolean(this.drawn);
  }
  goOnDrawing(place) {
    const { drawn } = this;
    if (drawn.from) drawn.to = place;
    else drawn.radius = farBetween(place, drawn.middle);
    this.plan.draw();
  }
  endDrawing() {
    const { drawn } = this;
    this.drawn = null;
    if (drawn.from ? farBetween(drawn.to, drawn.from) > LEAST_WALL : drawn.radius >= LEAST_CIRCLE) {
      this.change(text => text.insert(text.last(), writeWall(drawn)));
      this.chosen = this.document.read().last() - 1;
    }
    this.panel();
    this.plan.draw();
  }
  pointAt(place) {
    const near = this.nearest(this.shape.walls, place);
    if (near === this.over) return;
    this.over = near;
    this.plan.draw();
  }
  choose(place) {                          // One of the map's, pressed once more when it is chosen, goes out.
    const { walls } = this.shape, mine = this.nearest(this.inText(), place), ofTheMap = this.nearest(walls, place);
    const sameInMap = mine && walls.find(one => sameWall(mine, one));
    if (mine && (this.chosen !== mine.at || !sameInMap)) {
      this.chosen = mine.at;
    } else if (mine) {
      this.toggle([sameInMap]);
      this.chosen = null;
    } else if (ofTheMap) {
      this.toggle([ofTheMap]);
    } else {
      this.chosen = null;
    }
    this.panel();
    this.plan.draw();
  }
  nearest(walls, place) {
    let best = null, least = NEAR / this.plan.scale;
    for (const wall of walls) {
      const far = wall.from ? farFrom(place, wall.from, wall.to) : Math.abs(farBetween(place, wall.middle) - wall.radius);
      if (far < least) [best, least] = [wall, far];
    }
    return best;
  }
}

const farBetween = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const middleOf = ({ from, to }) => [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
function endsOf({ from, to, middle, radius }) {
  return from ? [from, to] : [-radius, radius].map(far => [middle[0] + far, middle[1] + far]);
}
