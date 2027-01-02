// A scene: its cameras, what the boss does and what is seen and heard, along its time, and all of
// it seen in the fight's map as it goes.
import { documentOf } from "../../core/document.js";
import { usersOf } from "../../core/files.js";
import { fighter, mapNamed, movesOf, storyRoomOf, takesScript } from "../../core/names.js";
import { placesOf } from "../../core/places.js";
import { store } from "../../core/store.js";
import { roundsOf } from "../../formats/fight.js";
import { cameraAt, toMap, viewAt } from "../../formats/scene-camera.js";
import { keysOf, readScene } from "../../formats/scene.js";
import { Text } from "../../formats/text.js";
import { h } from "../../ui/elements.js";
import { t } from "../../words/words.js";
import { drawPanel } from "./panel.js";
import { Preview } from "./preview.js";
import { Timeline } from "./timeline.js";

export function sceneEditor(name) {
  const editor = new SceneEditor(name);
  editor.begin();
  return {
    element: editor.element,
    heard: what => { if (what === "files") editor.preview.effects.forget(); },
    end: () => editor.preview.end(),
  };
}

// {who, map, fight} by the fight that names it.
function whoseScene(name) {
  for (const fight of usersOf(name)) {
    const text = new Text(store.mod.texts[fight]);
    const line = text.all().find(({ key, value }) => key.startsWith("scene ") && value === name);
    const last = roundsOf(text).pop()?.own["round map"]?.value;      // It is there that somebody comes in.
    if (line) return { who: fighter(line.key.slice("scene ".length)), map: mapNamed(last ?? text.get("map")), fight };
  }
  const who = fighter(name.slice(0, -".scene".length).replace(/_/g, " "));
  return { who, map: mapNamed(storyRoomOf(who) ?? "Arena"), fight: null };
}

// What its parts share: the scene, the moment that is seen and what is chosen.
class SceneEditor {
  constructor(name) {
    const { who, map, fight } = whoseScene(name);
    Object.assign(this, { name, who, map, fight, acts: takesScript(who), moves: movesOf(who?.code) });
    this.document = documentOf(name);
    this.scene = readScene(this.document.read());
    this.frame = 0;
    this.playing = false;
    this.free = false;                     // Seen from anywhere, and not through its camera.
    this.chosen = null;                    // {kind: key, play or cue, at: its line}
    this.places = { boss: [0, 0, 0, 0], player: [0, 0, 10, Math.PI] };
    this.side = h("div.panel");
    this.preview = new Preview(this);
    this.timeline = new Timeline(this);
    this.element = h("div.editor.split.sceneeditor",
      h("div.column.whole", this.preview.element, this.timeline.bar, this.timeline.element,
        h("p.quiet", store.start.hasGame ? t("sceneViewHelp") : t("needsGame"))),
      this.side);
  }

  begin() {
    const [first] = this.scene.cameras;
    if (first) this.chosen = { kind: "key", at: first.keys[0].at };
    this.panel();
    this.timeline.draw();
    requestAnimationFrame(() => this.timeline.fit());
    this.load();
  }
  async load() {
    if (store.start.hasGame && this.map) {
      this.places = await placesOf(this.map);
      this.preview.show(this.map, this.who).then(() => this.panel());
    }
    this.preview.lookAt(this.bossPlace());
  }

  // ---- changing it

  // action(text). label: see store.edit.
  change(action, label = "") {
    this.document.change(action, label);
    this.scene = readScene(this.document.read());
  }
  choose(kind, at) {
    this.chosen = kind ? { kind, at } : null;
    this.panel();
    this.timeline.draw();
  }
  isChosen(kind, one) {
    return this.chosen?.kind === kind && this.chosen.at === one.at;
  }
  // What is chosen as the scene has it now: a key, an animation or a cue.
  theChosen() {
    if (!this.chosen) return undefined;
    const { kind, at } = this.chosen, { scene } = this;
    return { key: keysOf(scene), play: scene.plays, cue: scene.cues }[kind].find(one => one.at === at);
  }
  panel() {
    drawPanel(this);
  }

  // ---- where things are

  bossPlace() {
    const [x, y, z, turn] = this.places.homes?.[this.who?.code] ?? this.places.boss, { faces } = this.scene;
    return [x, y, z, faces === "players" ? turn : faces * Math.PI / 180];
  }
  // What the places of a camera are said from: whom is boss, player or map.
  standing(whom) {
    if (whom === "map") return [0, 0, 0, 0];
    return whom === "player" ? this.places.player : this.bossPlace();
  }
  cameraOn(frame) {                        // {from, to, angle, tilt} in the map, or null if there is none.
    const camera = cameraAt(this.scene, frame);
    if (!camera) return null;
    const view = viewAt(camera, frame), base = this.standing(camera.about);
    return { from: toMap(base, view.from), to: toMap(base, view.sees), angle: view.angle, tilt: view.tilt };
  }
  viewNow() {
    const camera = this.free ? null : this.cameraOn(this.frame);
    if (camera) return camera;
    const { from, to, angle, tilt } = this.preview.orbit;
    return { from, to, angle, tilt };
  }
}
