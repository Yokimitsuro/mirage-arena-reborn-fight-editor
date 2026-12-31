// The walls that show an effect, chosen and drawn on the map from above.
import { t } from "../words/words.js";
import { button, field, fill, h, numeric, section, select } from "../ui.js";
import { server, store } from "../store.js";
import { Text, number } from "../text.js";
import { COLORS, Plan, farFrom } from "../view/plan.js";
import { mapOf } from "../game/load.js";
import { filesOf, mapFile, mapNamed, mapsOwn, usersOf } from "../names.js";
import { doing, go } from "../app.js";

const NUMBER = "(-?(?:\\d+\\.?\\d*|\\.\\d+))", HEIGHT = `(?: height ${NUMBER} to ${NUMBER})?`;
const WALL = new RegExp(`^(#\\s*)?wall:\\s*${NUMBER} ${NUMBER} to ${NUMBER} ${NUMBER}${HEIGHT}\\s*(?:#.*)?$`, "i");
const CIRCLE = new RegExp(`^(#\\s*)?circle:\\s*${NUMBER} ${NUMBER} radius ${NUMBER}${HEIGHT}\\s*(?:#.*)?$`, "i");

export function readWalls(text) {          // [{at, off, from, to, low, high} or {at, off, middle, radius, low, high}]
  return text.lines.map((line, at) => {
    const spaced = line.trim().replace(/\s+/g, " "), wall = WALL.exec(spaced), round = CIRCLE.exec(spaced), numbers = (wall ?? round)?.slice(2).map(one => one === undefined ? null : Number(one));
    if (wall) return { at, off: Boolean(wall[1]), from: numbers.slice(0, 2), to: numbers.slice(2, 4), low: numbers[4], high: numbers[5] };
    return round ? { at, off: Boolean(round[1]), middle: numbers.slice(0, 2), radius: numbers[2], low: numbers[3], high: numbers[4] } : null;
  }).filter(Boolean);
}
function writeWall(wall) {
  const height = wall.low !== null && wall.low !== undefined ? ` height ${number(wall.low)} to ${number(wall.high)}` : "";
  return (wall.from ? `wall: ${wall.from.map(number).join(" ")} to ${wall.to.map(number).join(" ")}` : `circle: ${wall.middle.map(number).join(" ")} radius ${number(wall.radius)}`) + height;
}
const same = (a, b) => { const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.03; return a.from && b.from && (near(a.from, b.from) && near(a.to, b.to) || near(a.from, b.to) && near(a.to, b.from)) && (a.low === null || a.low === undefined || Math.abs(a.low - b.low) < 0.03); };

export function effectChoices() {
  return { [t("yours")]: filesOf(".effect").map(name => [name.slice(0, -7), name.slice(0, -7)]), [t("ofTheMod")]: [["he00_05 0", t("goldRing")]] };
}

export function wallsEditor(name) {
  const canvas = h("canvas.plan"), side = h("div.panel"), help = h("p.quiet"), fights = usersOf(name), fight = fights[0];
  let mapName = mapNamed(new Text(store.mod.texts[fight] ?? "").get("map")) ?? mapNamed(name.slice(0, -6).replace(/_/g, " ")) ?? mapNamed("Arena");
  let map = { floors: [], walls: [] }, tool = "choose", drawn = null, chosen = null, over = null;
  const read = () => new Text(store.mod.texts[name]);
  const change = (action, label = "") => { const text = read(); action(text); store.edit(name, text.toString(), label); plan.draw(); };

  const plan = new Plan(canvas, {
    draw: (_, plan_) => plan_.floors(map.floors),
    after: (_, plan_) => {
      for (const wall of map.walls) plan_.line([wall.from, wall.to], wall.seen ? COLORS.wall : COLORS.unseen, over === wall ? 4 : 1.5, false, wall.seen ? [] : [5, 4]);
      for (const wall of [...readWalls(read()), drawn].filter(Boolean)) {
        if (wall.off) continue;
        const color = chosen === wall.at && wall !== drawn ? COLORS.chosen : COLORS.mine;
        if (wall.from) { plan_.line([wall.from, wall.to], color, 4); front(plan_, wall, color); } else plan_.ring(wall.middle, wall.radius, color, 4);
      }
    },
    press: place => {
      if (tool === "wall") drawn = { from: place, to: place, low: null };
      else if (tool === "circle") drawn = { middle: place, radius: 0.1, low: null };
      return Boolean(drawn);
    },
    move: place => {
      if (drawn.from) drawn.to = place; else drawn.radius = Math.hypot(place[0] - drawn.middle[0], place[1] - drawn.middle[1]);
      plan.draw();
    },
    end: () => {
      const made = drawn;
      drawn = null;
      if (made.from ? Math.hypot(made.to[0] - made.from[0], made.to[1] - made.from[1]) > 0.2 : made.radius >= 1) {
        change(text => { text.insert(text.last(), writeWall(made)); });
        chosen = read().last() - 1;
      }
      panel(); plan.draw();
    },
    over: place => { const near = nearest(map.walls, place); if (near !== over) { over = near; plan.draw(); } },
    click: place => {
      const mine = nearest(readWalls(read()).filter(wall => !wall.off), place), wall = nearest(map.walls, place);
      if (mine && (chosen !== mine.at || !map.walls.some(one => same(mine, one)))) chosen = mine.at;
      else if (mine) { toggle(map.walls.find(one => same(mine, one))); chosen = null; }
      else if (wall) toggle(wall); else chosen = null;
      panel(); plan.draw();
    },
  });
  function front(plan_, { from, to }, color) {   // Which way the effect looks is the map's matter: only its middle.
    const [x, y] = plan_.at([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]);
    plan_.context.fillStyle = color;
    plan_.context.fillRect(x - 3, y - 3, 6, 6);
  }
  function nearest(walls, place) {
    let best = null, least = 9 / plan.scale;
    for (const wall of walls) {
      const far = wall.from ? farFrom(place, wall.from, wall.to) : Math.abs(Math.hypot(place[0] - wall.middle[0], place[1] - wall.middle[1]) - wall.radius);
      if (far < least) [best, least] = [wall, far];
    }
    return best;
  }
  const isIn = wall => readWalls(read()).some(one => !one.off && same(one, wall));
  function toggle(...walls) {              // One that the text has with a # before: it goes and comes.
    change(text => {
      for (const wall of walls) {
        const known = readWalls(text).find(one => same(one, wall));
        if (known?.off) text.lines[known.at] = text.lines[known.at].replace(/^\s*#\s*/, "");
        else if (known) text.lines[known.at] = `# ${text.lines[known.at].trim()}`;
        else text.insert(text.last(), writeWall(wall));
      }
    });
  }

  function panel() {
    const text = read(), walls = readWalls(text), wall = walls.find(one => one.at === chosen && !one.off), effect = text.get("effect"), choices = effectChoices();
    if (effect && !Object.values(choices).flat().some(([one]) => one === effect)) choices[t("yours")].push([effect, effect]);
    const change_ = (action, label) => change(now => { const one = readWalls(now).find(({ at }) => at === chosen); action(one); now.lines[chosen] = writeWall(one); }, label);
    const coordinate = (label, get, put, given) => field(label, numeric(get(wall), value => change_(one => put(one, value), label), { step: 0.1, ...given }));
    help.textContent = t(tool === "choose" ? "wallsChoose" : tool === "wall" ? "wallsDraw" : "wallsCircle");
    fill(side, field(t("onMap"), select(mapName?.name ?? "", [...Object.keys(store.tables.maps), ...mapsOwn().map(([own]) => own)].map(one => [one, one]), one => { mapName = mapNamed(one); load(); })),
      section(t("whatIsSeen"), field(t("effect"), select(effect, choices, one => change(now => now.set("effect", one)))),
        field(t("lasts"), numeric(text.get("lasts", "1"), value => change(now => now.set("lasts", String(value), ["effect"]), "lasts"), { min: 0.1, max: 60, step: 0.05 }), t("lastsHelp"))),
      section(t("walls"), h("p", t("wallsCount", { number: walls.filter(one => !one.off).length })),
        h("div.row.wrap", button(t("allUnseen"), () => toggle(...map.walls.filter(one => !one.seen && !isIn(one))), { disabled: !map.walls.some(one => !one.seen) }), button(t("allWalls"), () => toggle(...map.walls.filter(one => !isIn(one))), { disabled: !map.walls.length }),
          button(t("noneOfThem"), () => { toggle(...map.walls.filter(isIn)); chosen = null; panel(); })), h("p.quiet", t("wallsHelpLong"))),
      wall ? section(t(wall.from ? "thisWall" : "thisCircle"), h("div.columns", wall.from ? [coordinate("x", one => one.from[0], (one, value) => { one.from[0] = value; }), coordinate("z", one => one.from[1], (one, value) => { one.from[1] = value; }),
        coordinate(`x ${t("to")}`, one => one.to[0], (one, value) => { one.to[0] = value; }), coordinate(`z ${t("to")}`, one => one.to[1], (one, value) => { one.to[1] = value; })]
        : [coordinate("x", one => one.middle[0], (one, value) => { one.middle[0] = value; }), coordinate("z", one => one.middle[1], (one, value) => { one.middle[1] = value; }), coordinate(t("radius"), one => one.radius, (one, value) => { one.radius = value; }, { min: 1 })]),
        wall.low === null ? button(t("onlyBetween"), () => { change_(one => { [one.low, one.high] = [0, 4]; }); panel(); })
          : h("div.columns", coordinate(t("fromHeight"), one => one.low, (one, value) => { one.low = value; }), coordinate(t("toHeight"), one => one.high, (one, value) => { one.high = value; })),
        button(t("takeAway"), () => { change(now => now.remove(chosen)); chosen = null; panel(); }, { kind: "soft" })) : null,
      fight ? null : h("p.quiet", t("wallsNoFight")));
  }

  async function load() {
    map = mapName && store.start.hasGame ? await mapOf(mapFile(mapName.number)).catch(() => map) : { floors: [], walls: [] };
    panel();
    plan.frame([...map.walls.flatMap(wall => [wall.from, wall.to]), ...readWalls(read()).filter(one => !one.off).flatMap(wall => wall.from ? [wall.from, wall.to] : [[wall.middle[0] - wall.radius, wall.middle[1] - wall.radius], [wall.middle[0] + wall.radius, wall.middle[1] + wall.radius]])]);
  }
  const tools = h("div.tabs");
  const toolbar = () => fill(tools, [["choose", t("choose")], ["wall", `＋ ${t("wall")}`], ["circle", `＋ ${t("circle")}`]].map(([id, label]) => h(`button${tool === id ? ".on" : ""}`, { type: "button", onclick: () => { tool = id; toolbar(); panel(); } }, label)));
  toolbar();
  panel();
  requestAnimationFrame(load);
  return { element: h("div.editor.split", h("div.column.whole", h("div.row", tools, help), canvas, store.start.hasGame ? null : h("p.quiet", t("needsGame"))), side), end: () => plan.end() };
}

// Those of a map, to start from.
export function newWalls(given) {
  const choices = effectChoices(), made = { map: given?.map || "Arena", effect: Object.values(choices).flat()[0][0] };
  const create = () => doing(async () => {
    const file = `${made.map.trim().toLowerCase().replace(/\s+/g, "_")}.walls`;
    if (store.start.hasGame) store.take((await server("new", { kind: "walls", name: made.map, effect: made.effect })).contents);
    else if (!(file in store.mod.texts)) store.edit(file, `effect: ${made.effect}\nlasts: 1\n`);
    if (given?.fight) {
      const text = new Text(store.mod.texts[given.fight]), effects = text.get("effects").split(",").map(one => one.trim()).filter(Boolean), own = made.effect.split(" ")[0];
      text.set("walls", file, ["effects", "level", "map"]);
      if (!effects.includes(own) && filesOf(".effect").includes(`${own}.effect`)) text.set("effects", [...effects, own].join(", "), ["level", "map"]);
      store.edit(given.fight, text.toString());
    }
    go(file);
  });
  return { element: h("div.editor", section(t("newWalls"), h("p", t("newWallsHelp")),
    field(t("map"), select(made.map, [...Object.keys(store.tables.maps), ...mapsOwn().map(([name]) => name)].map(one => [one, one]), one => { made.map = one; })),
    field(t("effect"), select(made.effect, choices, one => { made.effect = one; }), t("wallsEffectHelp")), button(t("create"), create, { kind: "main" }))) };
}
