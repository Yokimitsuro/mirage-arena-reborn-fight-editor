// A scene along its time: what there is in each moment, to choose it and to move it.
import { CUES, FRAMES } from "../../formats/scene.js";
import { number } from "../../formats/text.js";
import { button, fill, h, select } from "../../ui/elements.js";
import { dragged } from "../../ui/pointer.js";
import { t } from "../../words/words.js";
import { newCamera, newCue, newMove, newPlay, setFrame } from "./edits.js";

const LANE = 28, LANE_TOP = 5;             // Pixels.
const LETTER = 7, MARK_EDGES = 20;         // About what the words of a mark take.
const LEAST_PACE = 0.5, MOST_PACE = 12, USUAL_PACE = 3;        // Pixels of a frame.
const LABELS_WIDE = 175, LEAST_TICK = 60;
const TICKS = [15, 30, 60, 150, 300], LONGEST_TICK = 600;      // Frames between two of them.
const STILL = 3;                           // A mark that is moved less than this was only chosen.
const MOST_CAMERAS = 60;
const WITHOUT_WORDS = ["music", "sound", "white"];

export class Timeline {
  constructor(editor) {
    this.editor = editor;
    this.pace = USUAL_PACE;
    this.element = h("div.timeline");
    this.bar = h("div.row.wrap");
    this.clock = h("b.clock");
  }

  fit() {                                  // All of it at once, if it fits.
    const pace = (this.element.clientWidth - LABELS_WIDE) / Math.max(30, this.editor.scene.frames);
    this.pace = Math.min(MOST_PACE, Math.max(LEAST_PACE, pace));
    this.draw();
  }

  draw() {
    const { element } = this, left = element.scrollLeft, { scene, acts } = this.editor;
    fill(element,
      h("div.trackrow", h("span.tracklabel"), this.ruler()),
      h("div.trackrow", h("span.tracklabel", t("cameras")), this.cameras()),
      acts ? this.lanes(t("heDoes"), "play", scene.plays, one => one.name) : null,
      this.lanes(t("seenHeard"), "cue", scene.cues, cueLabel),
      h("div.playhead"));
    element.scrollLeft = left;
    this.drawBar();
    this.moveHead();
  }

  moveHead() {
    const head = this.element.querySelector(".playhead"), label = this.element.querySelector(".tracklabel"), { frame } = this.editor;
    if (head) head.style.left = `${(label?.offsetWidth ?? 0) + frame * this.pace}px`;
    this.clock.textContent = `${(frame / FRAMES).toFixed(2)} s · ${Math.floor(frame)}`;
  }

  // ---- its rows

  get wide() {
    return Math.max(this.editor.scene.frames, 1) * this.pace;
  }

  ruler() {
    const { editor, pace } = this, { frames } = editor.scene, every = TICKS.find(step => step * pace > LEAST_TICK) ?? LONGEST_TICK;
    const goTo = ({ clientX }) => {
      const { left } = this.element.querySelector(".ruler").getBoundingClientRect();
      editor.frame = Math.max(0, Math.min(frames - 1, Math.round((clientX - left) / pace)));
    };
    const onpointerdown = event => {
      goTo(event);
      editor.playing = false;
      editor.free = false;
      dragged(event, (x, y, now) => goTo(now));
    };
    const tick = (_, i) => h("span.tick", { style: { left: `${i * every * pace}px` } }, `${number(i * every / FRAMES)} s`);
    return h("div.track.ruler", { style: { width: `${this.wide}px` }, onpointerdown },
      Array.from({ length: Math.floor(frames / every) + 1 }, tick));
  }

  cameras() {
    const { scene } = this.editor;
    const stretch = ({ about, keys }, i) => {
      const from = keys[0].frame, to = scene.cameras[i + 1]?.keys[0].frame ?? scene.frames;
      const style = { left: `${from * this.pace}px`, width: `${Math.max(2, (to - from) * this.pace - 2)}px` };
      return h("div.stretch", { style }, h("span", t(`about_${about}`)));
    };
    const marks = ({ keys }) => keys.map((key, k) =>
      this.mark("key", key, { title: t(k ? "cameraMove" : "camera"), look: k ? ".move" : ".start" }));
    return h("div.track", { style: { width: `${this.wide}px` } }, scene.cameras.map(stretch), scene.cameras.flatMap(marks));
  }

  // Those that would be one over another go in lanes.
  lanes(title, kind, rows, labelOf) {
    const { pace } = this, { hidden } = this.editor.scene, ends = [];
    const marks = rows.map(one => {
      const from = one.frame * pace, label = labelOf(one), free = ends.findIndex(end => end <= from);
      const lane = free < 0 ? ends.length : free;
      ends[lane] = from + label.length * LETTER + MARK_EDGES;
      return this.mark(kind, one, { title: label, label, lane, look: WITHOUT_WORDS.includes(one.what) ? `.${one.what}` : "" });
    });
    const unseen = kind === "play" && hidden ? h("div.stretch.dim", { style: { left: 0, width: `${hidden * pace}px` } }) : null;
    const style = { width: `${this.wide}px`, height: `${Math.max(1, ends.length) * LANE + 4}px` };
    return h("div.trackrow", h("span.tracklabel", title), h("div.track", { style }, unseen, marks));
  }

  mark(kind, one, { title, label = "", look = "", lane = 0 }) {
    const { editor } = this, style = { left: `${one.frame * this.pace}px` };
    if (lane) style.top = `${LANE_TOP + lane * LANE}px`;
    const onpointerdown = event => {
      event.stopPropagation();
      editor.choose(kind, one.at);
      editor.free = false;
      editor.frame = one.frame;
      this.drag(event, one.frame);
    };
    return h(`button.mark${look}${editor.isChosen(kind, one) ? ".on" : ""}`,
      { type: "button", style, title: `${title} · ${one.frame}`, onpointerdown }, label);
  }
  drag(event, start) {                     // It is followed from the whole line: the marks are made again as it goes.
    const { editor, element } = this, { clientX, clientY, pointerId } = event;
    const frameNow = () => editor.theChosen()?.frame ?? 0;
    const move = x => {
      if (Math.abs(x) < STILL && frameNow() === start) return;
      setFrame(editor, start + x / this.pace);
      editor.frame = frameNow();
      this.draw();
    };
    dragged({ currentTarget: element, clientX, clientY, pointerId }, move, () => editor.panel());
  }

  // ---- the buttons over it

  drawBar() {
    const { editor } = this, { scene } = editor;
    const play = () => {
      editor.playing = !editor.playing;
      if (editor.playing) {
        editor.free = false;
        if (editor.frame >= scene.frames - 2) editor.frame = 0;
      }
      this.draw();
    };
    const toStart = () => {
      editor.frame = 0;
      editor.free = false;
      this.draw();
    };
    const zoom = event => {
      this.pace = Number(event.target.value);
      this.draw();
    };
    const cues = [["", `+ ${t("effectOrSound")}`], ...CUES.map(one => [one, t(`cue_${one}`)])];
    fill(this.bar,
      button(editor.playing ? "❚❚" : "▶", play, { kind: "main", title: t("play") }),
      button("⏮", toStart, { title: t("toStart") }),
      this.clock,
      button(`+ ${t("camera")}`, () => newCamera(editor), { title: t("addCameraHelp"), disabled: scene.cameras.length >= MOST_CAMERAS }),
      button(`+ ${t("cameraMove")}`, () => newMove(editor), { title: t("addMoveHelp") }),
      editor.acts ? button(`+ ${t("animation")}`, () => newPlay(editor)) : null,
      select("", cues, one => one && newCue(editor, one)),
      h("span.space"),
      h("input", {
        type: "range", min: LEAST_PACE, max: MOST_PACE, step: 0.1, value: this.pace, oninput: zoom,
        title: t("zoom"), "aria-label": t("zoom"),
      }));
  }
}

function cueLabel({ what, words }) {
  const name = t(`cue_${what}`);
  return what === "white" || what === "music" ? name : `${name}: ${words[0] ?? ""}`;
}
