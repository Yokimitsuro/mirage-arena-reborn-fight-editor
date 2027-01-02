// An effect as it looks, over and over: alone, on somebody, in a map, or as it moves about.
import { bossesOwn, enemiesOwn, fighter, mapFile, mapNamed, mapNames } from "../../core/names.js";
import { floorOf } from "../../core/places.js";
import { store } from "../../core/store.js";
import { wholeTime } from "../../formats/effect.js";
import { asOptions, button, check, fill, h, select } from "../../ui/elements.js";
import { Effects } from "../../view/effects.js";
import { everyFrame } from "../../view/loop.js";
import { Orbit } from "../../view/orbit.js";
import { Stage } from "../../view/stage.js";
import { t } from "../../words/words.js";

const HEIGHT = 1.1;                        // Where it is looked at, over the ground.
const REST = 0.8, REST_STOPPED = 4;        // Seconds until it starts again.
const TURN = 1.5, ROUND = 2;               // How it moves about: radians a second, and metres from the middle.
const MIDDLE = /^(center|root)$/i;
const WHO = "one";

export class Preview {
  constructor(layers) {
    this.layers = layers;                  // () → those of the text now.
    this.canvas = h("canvas.view", { tabIndex: 0 });
    this.told = h("span.quiet");
    this.stage = new Stage(this.canvas);
    this.effects = new Effects(this.stage.painter);
    this.orbit = new Orbit({ far: 7, to: [0, HEIGHT, 0], high: 0.2 });
    this.orbit.follow(this.canvas, () => {});
    this.bone = "";                        // Where it is, on who is there.
    this.floor = [0, 0, 0];
    this.moves = false;
    this.start();
    this.element = h("div.column.whole", this.tools(), this.canvas, h("p.quiet", t("viewHelp")));
    this.stopDrawing = everyFrame(this.canvas, now => this.draw(now));
  }
  end() {
    this.stopDrawing();
    this.stage.end();
  }

  start() {
    this.started = performance.now();
    this.stopped = Infinity;
  }
  stop() {                                 // As the script of a fight does it.
    this.stopped = (performance.now() - this.started) / 1000;
  }

  // ---- with whom, and where

  tools() {
    const { enemies, storyBosses } = store.tables;
    const people = {
      [t("nobody")]: [["", t("nobody")]], [t("ownBosses")]: asOptions(bossesOwn().map(([name]) => name)),
      [t("ownEnemies")]: asOptions(enemiesOwn().map(([name]) => name)),
      [t("storyBosses")]: asOptions(Object.keys(storyBosses)), [t("enemies")]: asOptions(Object.keys(enemies)),
    };
    const places = [["", t("noMap")], ...asOptions(mapNames())];
    const called = title => ({ title, "aria-label": title });
    this.onBone = h("select", { ...called(t("whereItIs")), onchange: event => { this.bone = event.target.value; } });
    this.listBones();
    return h("div.row.wrap",
      button("▶", () => this.start(), { title: t("again") }),
      button(t("stop"), () => this.stop(), { title: t("stopHelp") }),
      store.start.hasGame
        ? [
          select("", people, name => this.setWho(name), called(t("withWho"))), this.onBone,
          select("", places, name => this.setMap(name), called(t("map"))),
        ]
        : null,
      check(t("movesAbout"), false, yes => { this.moves = yes; }),
      this.told);
  }
  get somebody() {
    return this.stage.figures.get(WHO);
  }
  async setWho(name) {
    await this.stage.setFigure(WHO, fighter(name)?.code ?? null);
    this.somebody.at = this.floor;
    this.bone = "";
    this.listBones();
  }
  async setMap(name) {
    const map = mapNamed(name);
    this.floor = map ? await floorOf(map) : [0, 0, 0];
    await this.stage.setMap(map ? mapFile(map.number) : null);
    const [x, y, z] = this.floor;
    this.orbit.to = [x, y + HEIGHT, z];
    if (this.somebody) this.somebody.at = this.floor;
  }
  listBones() {                            // The middle and the feet first; the rest by their names.
    const names = (this.somebody?.figure?.model.bones ?? []).map(one => one.name).filter(Boolean);
    const isFirst = name => MIDDLE.test(name), rest = names.filter(name => !isFirst(name)).sort();
    fill(this.onBone, h("option", { value: "" }, t("atHisPlace")),
      [...names.filter(isFirst), ...rest].map(name => h("option", { value: name }, `${t("onBone")} ${name}`)));
  }

  // ---- each moment

  where(time) {
    const bone = this.bonePlace(), angle = time * TURN;
    const away = this.moves ? [Math.sin(angle) * ROUND, 0, Math.cos(angle) * ROUND] : [0, 0, 0];
    return { at: this.floor.map((value, k) => value + bone[k] + away[k]), turn: this.moves ? angle + Math.PI / 2 : 0 };
  }
  bonePlace() {
    const { somebody, bone } = this;
    if (!bone || !somebody?.figure || !somebody.bones) return [0, 0, 0];
    const at = somebody.figure.model.bones.findIndex(one => one.name.toLowerCase() === bone.toLowerCase());
    return at < 0 ? [0, 0, 0] : [...somebody.bones[at].slice(12, 15)];
  }
  draw(now) {
    const layers = this.layers(), end = wholeTime(layers);
    let time = (now - this.started) / 1000;
    if (end !== null && time > end + REST || time > this.stopped + REST_STOPPED) {
      this.start();
      time = 0;
    }
    this.told.textContent = end === null ? t("untilStopped") : t("seconds", { number: end.toFixed(1) });
    this.stage.idle(WHO, now / 1000);
    this.stage.draw(this.orbit, (painter, camera) =>
      this.effects.draw(layers, time, camera, now => this.where(now), { stopped: this.stopped }));
  }
}
