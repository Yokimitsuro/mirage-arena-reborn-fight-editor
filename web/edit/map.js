// Maps of the mod's own: any of the game's with a number of its own, and where the fight is in it.
import { t } from "../words/words.js";
import { button, field, fill, h, input, numeric, section, select } from "../ui.js";
import { server, store } from "../store.js";
import { COLORS, Plan } from "../view/plan.js";
import { Orbit, Stage } from "../view/stage.js";
import { mapOf, forgetFiles } from "../game/load.js";
import { forgetThumbs } from "../thumb.js";
import { forgetPlaces, placesOf } from "../places.js";
import { mapFile, mapsOwn } from "../names.js";
import { number } from "../text.js";
import { doing, go } from "../app.js";

// The game's letters of each world.
const WORLDS = { dp: "Land of Departure", sw: "Dwarf Woodlands", cd: "Castle of Dreams", sb: "Enchanted Dominion", yt: "Mysterious Tower", rg: "Radiant Garden", jb: "Realm of Darkness", he: "Olympus Coliseum", ls: "Deep Space",
  di: "Destiny Islands", pp: "Neverland", dc: "Disney Town", kg: "Keyblade Graveyard", bd: "Dive to the Heart", wm: "World Map", vs: "Mirage Arena" };

// As fightkit's new_places puts them: the players at one side, the enemies in two circles.
export function placesRound([x, y, z], radius, height = 0) {
  const ring = (share, count) => Array.from({ length: count }, (_, i) => { const turn = 2 * Math.PI * i / count + Math.PI / 2; return [x + radius * share * Math.sin(turn), y + height, z + radius * share * Math.cos(turn), turn]; });
  return { players: [0, -3, 3].map(aside => [x + aside, y + height, z + radius * 0.8, Math.PI]), enemies: [...ring(0.4, 4), ...ring(0.8, 6)] };
}

export function floorUnder(floors, x, z, near = Infinity) {     // The height of the floor there: the highest, up to near.
  let best = null;
  for (const points of floors) {
    let inside = false;
    for (let i = 0, k = points.length - 1; i < points.length; k = i++) {
      const [ax, , az] = points[i], [bx, , bz] = points[k];
      if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
    }
    if (!inside || points.length < 3) continue;
    const [a, b, c] = points, [ux, uy, uz] = [0, 1, 2].map(k => b[k] - a[k]), [vx, vy, vz] = [0, 1, 2].map(k => c[k] - a[k]), ny = uz * vx - ux * vz;
    if (Math.abs(ny) < 1e-6) continue;
    const nx = uy * vz - uz * vy, nz = ux * vy - uy * vx, y = a[1] - (nx * (x - a[0]) + nz * (z - a[2])) / ny;
    if (y <= near && (best === null || y > best)) best = y;
  }
  return best;
}

export function newMap() {
  const made = { name: "", like: "Arena", center: null, radius: 9, height: 0 }, canvas = h("canvas.plan"), view = h("canvas.view", { tabIndex: 0 }), side = h("div.panel"), arena = Object.entries(store.tables.maps);
  let map = { floors: [], walls: [] }, seen = "plan", own = null, going = true;
  const arenaNumber = () => arena.find(([one]) => one === made.like)?.[1], file = () => arenaNumber() ? mapFile(arenaNumber()) : made.like, ready = () => made.name.trim() && (made.center || arenaNumber() || own);
  const all = () => made.center ? placesRound(made.center, made.radius, made.height) : own;

  const plan = new Plan(canvas, {
    draw: (_, plan_) => plan_.floors(map.floors),
    after: (_, plan_) => {
      for (const wall of map.walls) plan_.line([wall.from, wall.to], wall.seen ? COLORS.wall : COLORS.unseen, 1.5, false, wall.seen ? [] : [5, 4]);
      const places = all();
      if (made.center) { plan_.ring([made.center[0], made.center[2]], made.radius, COLORS.mine, 2, [6, 5]); plan_.ring([made.center[0], made.center[2]], 0.3, COLORS.mine, 3); }
      for (const place of places?.players ?? []) plan_.somebody(place, COLORS.player);
      for (const place of places?.enemies ?? []) plan_.somebody(place, COLORS.enemy);
    },
    press: ([x, z]) => {
      made.center = [x, floorUnder(map.floors, x, z) ?? made.center?.[1] ?? 0, z];
      return true;
    },
    move: ([x, z]) => { const far = Math.hypot(x - made.center[0], z - made.center[2]); if (far > 1.5) made.radius = Math.round(Math.min(60, far) * 2) / 2; plan.draw(); },
    end: () => { panel(); plan.draw(); },
  });
  let stage = null;
  const orbit = new Orbit({ far: 30, high: 0.6 });

  const create = () => doing(async () => {
    const { contents } = await server("new", { kind: "map", name: made.name.trim(), like: made.like, center: made.center, radius: made.radius, height: made.height });
    store.take(contents);
    forgetFiles(); forgetThumbs(); forgetPlaces();
    go(`map ${mapsOwn().map(([name]) => name).find(name => name.toLowerCase() === made.name.trim().toLowerCase()) ?? made.name.trim()}`);
  });
  function panel() {
    const worlds = {};
    for (const one of store.start.worlds) if (!one.startsWith("vs")) (worlds[WORLDS[one.slice(0, 2)] ?? one.slice(0, 2)] ??= []).push([one, one]);
    fill(side, section(t("newMap"), h("p", t("newMapHelp")), field(t("itsName"), input(made.name, value => { made.name = value; go_.disabled = !ready(); }, { placeholder: t("itsNameExample"), maxLength: 40 })),
      field(t("comesFrom"), select(made.like, { [t("mapsOfTheArena")]: arena.map(([one]) => [one, one]), ...worlds }, value => { Object.assign(made, { like: value, center: null }); load(); })),
      h("p.quiet", t(made.center ? "mapPlaced" : arenaNumber() ? "mapArenaPlaces" : "mapClick")),
      made.center ? [h("div.columns", ["x", "y", "z"].map((axis, i) => field(axis, numeric(number(made.center[i]), value => { made.center[i] = value; plan.draw(); }, { step: 0.5 }))), field(t("radius"), numeric(made.radius, value => { made.radius = value; plan.draw(); }, { min: 2, max: 60, step: 0.5 }), t("mapRadiusHelp")), field(t("aboveFloor"), numeric(made.height, value => { made.height = value; }, { min: -20, max: 20, step: 0.1 }), t("aboveFloorHelp"))),
        arenaNumber() ? button(t("arenaPlaces"), () => { made.center = null; panel(); plan.draw(); }) : null] : null, h("div.legend", h("span.player", t("players_")), h("span.enemy", t("enemies"))), go_));
    go_.disabled = !ready();
  }
  const go_ = button(t("create"), create, { kind: "main" });

  async function load() {
    map = await mapOf(file()).catch(() => ({ floors: [], walls: [] }));
    own = arenaNumber() ? await placesOf({ number: arenaNumber() }) : null;
    panel();
    const middle = all();
    plan.frame(middle?.enemies.length ? [...middle.players, ...middle.enemies].map(([x, , z]) => [x, z]) : map.floors.flat().map(([x, , z]) => [x, z]), middle?.enemies.length ? 1.6 : 1);
    if (seen === "view") look();
  }
  function look() {
    stage ??= (orbit.follow(view, () => {}), new Stage(view));
    stage.setMap(file());
    const at = made.center ?? own?.boss ?? [0, 0, 0];
    orbit.to = at.slice(0, 3);
  }
  const step = () => {
    if (!going) return;
    if (seen === "view" && stage && view.isConnected) {
      const places = all(), cross = ([x, y, z, turn], color) => [[[x, y, z], [x, y + 1.7, z], color], [[x, y + 0.1, z], [x + Math.sin(turn) * 1.2, y + 0.1, z + Math.cos(turn) * 1.2], color]];
      stage.setLines([...(places?.players ?? []).flatMap(place => cross(place, [0.35, 0.78, 1, 1])), ...(places?.enemies ?? []).flatMap(place => cross(place, [1, 0.42, 0.48, 1]))]);
      stage.draw(orbit);
    }
    requestAnimationFrame(step);
  };
  const tabs = h("div.tabs"), main = h("div.column.whole");
  const show = () => {
    fill(tabs, [["plan", t("fromAbove")], ["view", t("in3d")]].map(([id, label]) => h(`button${seen === id ? ".on" : ""}`, { type: "button", onclick: () => { seen = id; show(); if (id === "view") look(); } }, label)));
    fill(main, h("div.row", tabs, h("p.quiet", t(seen === "plan" ? "mapPlanHelp" : "viewHelp"))), seen === "plan" ? canvas : view);
  };
  if (!store.start.hasGame) return { element: h("div.editor", section(t("newMap"), h("p", t("newMapHelp")), h("p.bad", t("needsGame")))), end: () => plan.end() };
  show();
  panel();
  requestAnimationFrame(() => { load(); step(); });
  return { element: h("div.editor.split", main, side), end: () => { going = false; plan.end(); stage?.painter.gl.getExtension("WEBGL_lose_context")?.loseContext(); } };
}

export function ownMap(name) {
  const code = Number(store.mod.maps[name]), view = h("canvas.view", { tabIndex: 0 }), info = h("p.quiet");
  let going = true, stage = null, places = null;
  const orbit = new Orbit({ far: 22, high: 0.5 });
  requestAnimationFrame(async () => {
    stage = new Stage(view);
    orbit.follow(view, () => {});
    stage.setMap(mapFile(code));
    places = await placesOf({ number: code });
    orbit.to = places.boss.slice(0, 3);
    info.textContent = t("mapHas", { players: places.players.length, enemies: places.enemies.length });
    const step = () => {
      if (!going) return;
      const mark = ([x, y, z, turn], color) => [[[x, y, z], [x, y + 1.7, z], color], [[x, y + 0.1, z], [x + Math.sin(turn) * 1.2, y + 0.1, z + Math.cos(turn) * 1.2], color]];
      if (view.isConnected) { stage.setLines([...places.players.flatMap(place => mark(place, [0.35, 0.78, 1, 1])), ...places.enemies.flatMap(place => mark(place, [1, 0.42, 0.48, 1]))]); stage.draw(orbit); }
      requestAnimationFrame(step);
    };
    step();
  });
  return { element: h("div.editor.split", h("div.column.whole", h("h1", name), view, h("p.quiet", t("viewHelp"))), h("div.panel", section(t("ownMap"), h("p", h("b", name), ` · vs${code}`), info, h("div.legend", h("span.player", t("players_")), h("span.enemy", t("enemies"))),
    button(t("newWalls"), () => go("new walls", { map: name }))))), end: () => { going = false; stage?.painter.gl.getExtension("WEBGL_lose_context")?.loseContext(); } };
}
