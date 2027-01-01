// A scene as it is seen at its moment: in the fight's map, with its boss, its effects and its cameras.
import { mapFile } from "../../core/names.js";
import { store } from "../../core/store.js";
import { readLayers } from "../../formats/effect.js";
import { toMap, viewAt } from "../../formats/scene-camera.js";
import { FRAMES } from "../../formats/scene.js";
import { Text } from "../../formats/text.js";
import { idleOf, readMotion } from "../../game/motion.js";
import { button, h } from "../../ui/elements.js";
import { Effects } from "../../view/effects.js";
import { everyFrame } from "../../view/loop.js";
import { add, axes, times } from "../../view/matrix.js";
import { Orbit } from "../../view/orbit.js";
import { Stage } from "../../view/stage.js";
import { t } from "../../words/words.js";
import { useView } from "./edits.js";

const STILL_WHITE = 0.35;                  // A flash is not seen whole while one works under it.
const PLAYER = [0.35, 0.78, 1, 1], BOSS = [1, 0.42, 0.48, 1];
const PATH = [1, 0.78, 0.34, 1], OTHER_PATH = [1, 0.78, 0.34, 0.35], CHOSEN = [1, 1, 1, 1], LOOKS = [1, 1, 1, 0.5];
const PATH_STEPS = 24, LENS = 0.6, WIDE = 16 / 9;    // How a camera is drawn.

export class Preview {
  constructor(editor) {
    this.editor = editor;
    this.canvas = h("canvas.view.wide", { tabIndex: 0 });
    this.stage = new Stage(this.canvas);
    this.effects = new Effects(this.stage.painter);
    this.orbit = new Orbit({ far: 8 });
    this.white = h("div.flash");
    this.seenAs = h("span.badge");
    this.back = button(t("throughCamera"), () => { editor.free = false; }, { kind: "soft" });
    this.use = button(t("useView"), () => useView(editor), { kind: "main" });
    this.element = h("div.screen", this.canvas, this.white, h("div.over", this.seenAs, this.back, this.use));
    this.orbit.busy = () => {
      this.leaveCamera();
      return false;
    };
    this.canvas.addEventListener("wheel", () => this.leaveCamera(), { capture: true, passive: true });
    this.orbit.follow(this.canvas, () => {});
    this.last = performance.now();
    this.stop = everyFrame(this.canvas, now => this.draw(now));
  }
  end() {
    this.stop();
    this.stage.end();
  }

  get boss() {
    return this.stage.figures.get("boss");
  }
  async show(map, who) {
    this.stage.setMap(mapFile(map.number));
    if (who) await this.stage.setFigure("boss", who.code);
  }
  lookAt(place) {
    this.orbit.to = add(place, [0, 1.2, 0]);
  }
  // Moving the view leaves the camera of the scene, from where it was.
  leaveCamera() {
    const { editor } = this, camera = editor.free ? null : editor.cameraOn(editor.frame);
    if (!camera) return;
    this.orbit.take(camera);
    editor.free = true;
    editor.playing = false;
    editor.timeline.draw();
  }

  // ---- each moment

  draw(now) {
    const { editor, stage, orbit } = this;
    if (editor.playing) this.advance((now - this.last) / 1000 * FRAMES);
    this.last = now;
    editor.timeline.moveHead();
    this.poseBoss();
    const camera = !editor.free && editor.cameraOn(editor.frame) || orbit;
    stage.setLines(this.lines());
    stage.draw(camera, (painter, camera) => this.drawEffects(camera));
    this.white.style.opacity = editor.free ? 0 : Math.min(editor.playing ? 1 : STILL_WHITE, Math.max(0, this.whiteNow()));
    this.seenAs.textContent = camera === orbit ? t("freeView") : t("cameraView");
    this.back.hidden = !editor.free;
    this.use.hidden = !editor.free || editor.chosen?.kind !== "key";
  }
  advance(frames) {
    const { editor } = this;
    editor.frame += frames;
    if (editor.frame < editor.scene.frames) return;
    editor.frame = Math.max(0, editor.scene.frames - 1);
    editor.playing = false;
    editor.timeline.draw();
  }

  poseBoss() {
    const { editor, boss } = this;
    if (!boss?.figure) return;
    const base = editor.bossPlace(), { hidden } = editor.scene, motion = this.motionNow();
    Object.assign(boss, { at: base.slice(0, 3), turn: base[3], hidden: !editor.free && Boolean(hidden) && editor.frame < hidden });
    this.stage.pose("boss", motion.name, motion.frame, !motion.moving);
  }
  motionNow() {                            // {name, frame, moving}: the animation that is said, and then waiting.
    const { editor, boss } = this, { motions } = boss.figure, { frame } = editor;
    const named = name => motions.find(motion => motion.name === (editor.moves.numbers[name] ?? name));
    const said = editor.scene.plays.filter(play => play.frame <= frame).pop(), motion = said && named(said.name);
    if (motion) {
      readMotion(motion);
      const at = (frame - said.frame) / FRAMES * motion.rate;
      if (at < motion.frames) return { name: motion.name, frame: at, moving: said.moving };
    }
    const idle = named("idle") ?? idleOf(motions);
    if (!idle) return { name: null, frame: 0 };
    readMotion(idle);
    return { name: idle.name, frame: frame / FRAMES * idle.rate % idle.frames };
  }

  drawEffects(camera) {
    const { editor, effects } = this, { cues } = editor.scene, base = editor.bossPlace();
    let first = 0;
    for (const one of cues) {
      const [name, ...where] = one.words, text = store.mod.texts[`${name}.effect`], inRoom = one.what === "room";
      if (one.what !== "spawn" && !inRoom || one.frame > editor.frame || !text) continue;
      const end = cues.find(other => ["end", "drop"].includes(other.what) && other.words[0] === name && other.frame >= one.frame);
      if (end?.what === "drop" && end.frame <= editor.frame) continue;
      const layers = readLayers(new Text(text)), at = where.slice(0, 3).map(Number);
      const place = inRoom ? { at, turn: 0 } : { at: toMap(base, at), turn: base[3] };
      const stopped = end ? (end.frame - one.frame) / FRAMES : undefined;
      effects.draw(layers, (editor.frame - one.frame) / FRAMES, camera, () => place, { stopped, first });
      first += layers.length;
    }
  }
  whiteNow() {
    let most = 0;
    for (const { what, frame, words } of this.editor.scene.cues) {
      if (what === "white" && frame <= this.editor.frame) most = Math.max(most, 1 - (this.editor.frame - frame) / (Number(words[0]) || 1));
    }
    return most;
  }

  // ---- what only the editor sees: [[from, to, color]]

  lines() {
    const { editor } = this, paths = editor.free ? editor.scene.cameras.flatMap(camera => this.path(camera)) : [];
    const boss = editor.who && this.boss?.figure ? [] : somebody(editor.bossPlace(), BOSS);
    return [...paths, ...somebody(editor.places.player, PLAYER), ...boss];
  }
  path(camera) {
    const { editor } = this, { keys } = camera, base = editor.standing(camera.about), isChosen = key => editor.isChosen("key", key);
    const color = keys.some(isChosen) ? PATH : OTHER_PATH;
    const from = keys[0].frame, to = keys[keys.length - 1].frame, steps = to > from ? PATH_STEPS : 0;
    const places = Array.from({ length: steps + 1 }, (_, i) => toMap(base, viewAt(camera, from + (to - from) * i / PATH_STEPS).from));
    const rows = places.slice(1).map((place, i) => [places[i], place, color]);
    for (const key of keys) rows.push(...lens(base, key, isChosen(key), color));
    return rows;
  }
}

function lens(base, key, isChosen, color) {          // A camera, as the four edges of what it sees.
  const at = toMap(base, key.from), sees = toMap(base, key.sees), { ahead, right, up } = axes({ from: at, to: sees, tilt: key.tilt });
  const high = Math.tan(key.angle * Math.PI / 360) * LENS, tone = isChosen ? CHOSEN : color;
  const corner = ([a, b]) => add(at, add(times(ahead, LENS), add(times(right, a * high * WIDE), times(up, b * high))));
  const four = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(corner);
  const rows = four.flatMap((one, k) => [[at, one, tone], [one, four[(k + 1) % 4], tone]]);
  return isChosen ? [...rows, [at, sees, LOOKS]] : rows;
}

function somebody([x, y, z, turn], color) {          // Where a player is: as tall as one, and the way they look.
  const chest = [x, y + 1.2, z];
  return [
    [[x, y, z], [x, y + 1.6, z], color],
    [add(chest, [-0.35, 0, 0]), add(chest, [0.35, 0, 0]), color],
    [add(chest, [0, 0, -0.35]), add(chest, [0, 0, 0.35]), color],
    [chest, add(chest, [Math.sin(turn) * 0.7, 0, Math.cos(turn) * 0.7]), color],
  ];
}
