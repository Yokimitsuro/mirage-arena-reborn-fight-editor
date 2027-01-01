// A new map of the mod's: any of the game's with a number of its own, and where the fight is in it.
import { forgetGame } from "../../core/forget.js";
import { mapFile, mapsOwn } from "../../core/names.js";
import { placesOf } from "../../core/places.js";
import { server } from "../../core/server.js";
import { store } from "../../core/store.js";
import { number } from "../../formats/text.js";
import { mapOf } from "../../game/load.js";
import { go } from "../../shell/navigation.js";
import { doing } from "../../ui/dialogs.js";
import { asOptions, button, field, fill, h, input, numeric, section, select, tabs } from "../../ui/elements.js";
import { everyFrame } from "../../view/loop.js";
import { Orbit } from "../../view/orbit.js";
import { COLORS, Plan } from "../../view/plan.js";
import { Stage } from "../../view/stage.js";
import { t } from "../../words/words.js";
import { floorUnder, placesRound } from "./floor.js";
import { legend } from "./legend.js";

// The game's letters of each world.
const WORLDS = {
  dp: "Land of Departure", sw: "Dwarf Woodlands", cd: "Castle of Dreams", sb: "Enchanted Dominion", yt: "Mysterious Tower",
  rg: "Radiant Garden", jb: "Realm of Darkness", he: "Olympus Coliseum", ls: "Deep Space", di: "Destiny Islands", pp: "Neverland",
  dc: "Disney Town", kg: "Keyblade Graveyard", bd: "Dive to the Heart", wm: "World Map", vs: "Mirage Arena",
};
const USUAL_RADIUS = 9, LEAST_RADIUS = 2, MOST_RADIUS = 60;    // Metres.
const LEAST_DRAG = 1.5;                    // Until then only its middle was meant.
const LONGEST_NAME = 40;
const NOTHING = { floors: [], walls: [] };

export function newMap() {
  if (!store.start.hasGame) {
    return { element: h("div.editor", section(t("newMap"), h("p", t("newMapHelp")), h("p.bad", t("needsGame")))) };
  }
  const page = new NewMap();
  return { element: page.element, end: () => page.end() };
}

class NewMap {
  constructor() {
    // center: where the fight is, or null for the places that the map has.
    this.made = { name: "", like: "Arena", center: null, radius: USUAL_RADIUS, height: 0 };
    this.arena = Object.entries(store.tables.maps);
    this.shape = NOTHING;
    this.own = null;                       // The places that the map has: only those of the Arena do.
    this.seen = "plan";
    this.side = h("div.panel");
    this.tabs = h("div.tabs");
    this.main = h("div.column.whole");
    this.view = h("canvas.view", { tabIndex: 0 });
    this.canvas = h("canvas.plan");
    this.stage = null;                     // Made when it is asked for.
    this.orbit = new Orbit({ far: 30, high: 0.6 });
    this.plan = new Plan(this.canvas, {
      draw: (_, plan) => plan.floors(this.shape.floors),
      after: () => this.draw(),
      press: place => this.setMiddle(place),
      move: place => this.setRadius(place),
      end: () => this.changed(),
    });
    this.create = button(t("create"), () => this.make(), { kind: "main" });
    this.element = h("div.editor.split", this.main, this.side);
    this.show("plan");
    this.panel();
    requestAnimationFrame(() => this.load());
    this.stop = everyFrame(this.view, () => this.drawView());
  }
  end() {
    this.stop();
    this.plan.end();
    this.stage?.end();
  }

  // ---- what it is made of

  arenaNumber() {
    return this.arena.find(([name]) => name === this.made.like)?.[1];
  }
  file() {
    return this.arenaNumber() ? mapFile(this.arenaNumber()) : this.made.like;
  }
  places() {
    const { center, radius, height } = this.made;
    return center ? placesRound(center, radius, height) : this.own;
  }
  isReady() {
    return Boolean(this.made.name.trim()) && Boolean(this.made.center || this.own || this.arenaNumber());
  }

  async load() {
    this.shape = await mapOf(this.file()).catch(() => NOTHING);
    this.own = this.arenaNumber() ? await placesOf({ number: this.arenaNumber() }) : null;
    this.panel();
    const places = this.places(), flat = rows => rows.map(([x, , z]) => [x, z]);
    if (places?.enemies.length) this.plan.frame(flat([...places.players, ...places.enemies]), 1.6);
    else this.plan.frame(flat(this.shape.floors.flat()));
    if (this.seen === "view") this.look();
  }

  make() {
    return doing(async () => {
      const { made } = this, name = made.name.trim();
      const { contents } = await server("new", { kind: "map", ...made, name });
      store.take(contents);
      forgetGame();
      const known = mapsOwn().map(([one]) => one).find(one => one.toLowerCase() === name.toLowerCase());
      go(`map ${known ?? name}`);
    });
  }

  // ---- from above

  setMiddle([x, z]) {
    const { made } = this;
    made.center = [x, floorUnder(this.shape.floors, x, z) ?? made.center?.[1] ?? 0, z];
    return true;
  }
  setRadius([x, z]) {
    const [cx, , cz] = this.made.center, far = Math.hypot(x - cx, z - cz);
    if (far > LEAST_DRAG) this.made.radius = Math.round(Math.min(MOST_RADIUS, far) * 2) / 2;
    this.plan.draw();
  }
  changed() {
    this.panel();
    this.plan.draw();
  }
  draw() {
    const { plan } = this, { center, radius } = this.made, places = this.places();
    for (const wall of this.shape.walls) plan.mapWall(wall, 1.5);
    if (center) {
      const [x, , z] = center;
      plan.ring([x, z], radius, COLORS.mine, 2, [6, 5]);
      plan.ring([x, z], 0.3, COLORS.mine, 3);
    }
    for (const place of places?.players ?? []) plan.somebody(place, COLORS.player);
    for (const place of places?.enemies ?? []) plan.somebody(place, COLORS.enemy);
  }

  // ---- in 3D

  look() {
    if (!this.stage) {
      this.stage = new Stage(this.view);
      this.orbit.follow(this.view, () => {});
    }
    this.stage.setMap(this.file());
    this.orbit.to = (this.made.center ?? this.own?.boss ?? [0, 0, 0]).slice(0, 3);
  }
  drawView() {
    if (this.seen !== "view" || !this.stage) return;
    this.stage.setPlaces(this.places() ?? { players: [], enemies: [] });
    this.stage.draw(this.orbit);
  }

  // ---- the page

  show(seen) {
    this.seen = seen;
    const choose = one => {
      this.show(one);
      if (one === "view") this.look();
    };
    fill(this.tabs, tabs([["plan", t("fromAbove")], ["view", t("in3d")]], seen, choose));
    fill(this.main,
      h("div.row", this.tabs, h("p.quiet", t(seen === "plan" ? "mapPlanHelp" : "viewHelp"))),
      seen === "plan" ? this.canvas : this.view);
  }
  panel() {
    const { made } = this, ofTheArena = Boolean(this.arenaNumber());
    const setName = name => {
      made.name = name;
      this.create.disabled = !this.isReady();
    };
    const setLike = like => {
      Object.assign(made, { like, center: null });
      this.load();
    };
    const maps = { [t("mapsOfTheArena")]: asOptions(this.arena.map(([name]) => name)), ...otherMaps() };
    fill(this.side, section(t("newMap"),
      h("p", t("newMapHelp")),
      field(t("itsName"), input(made.name, setName, { placeholder: t("itsNameExample"), maxLength: LONGEST_NAME })),
      field(t("comesFrom"), select(made.like, maps, setLike)),
      h("p.quiet", t(made.center ? "mapPlaced" : ofTheArena ? "mapArenaPlaces" : "mapClick")),
      made.center ? this.placed(ofTheArena) : null,
      legend(),
      this.create));
    this.create.disabled = !this.isReady();
  }
  placed(ofTheArena) {
    const { made, plan } = this;
    const axis = (name, i) => field(name, numeric(number(made.center[i]), value => {
      made.center[i] = value;
      plan.draw();
    }, { step: 0.5 }));
    const setRadius = value => {
      made.radius = value;
      plan.draw();
    };
    const height = numeric(made.height, value => { made.height = value; }, { min: -20, max: 20, step: 0.1 });
    const asInTheArena = () => {
      made.center = null;
      this.changed();
    };
    return [
      h("div.columns",
        ["x", "y", "z"].map(axis),
        field(t("radius"), numeric(made.radius, setRadius, { min: LEAST_RADIUS, max: MOST_RADIUS, step: 0.5 }), t("mapRadiusHelp")),
        field(t("aboveFloor"), height, t("aboveFloorHelp"))),
      ofTheArena ? button(t("arenaPlaces"), asInTheArena) : null,
    ];
  }
}

function otherMaps() {                     // {world: its maps}, without those of the Arena.
  const worlds = {};
  for (const name of store.start.worlds) {
    const letters = name.slice(0, 2);
    if (letters !== "vs") (worlds[WORLDS[letters] ?? letters] ??= []).push([name, name]);
  }
  return worlds;
}
