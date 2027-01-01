// The panel of a scene: what is chosen of it, and what is of all of it.
import { effectsOwn } from "../../core/files.js";
import { bossesOwn } from "../../core/names.js";
import { store } from "../../core/store.js";
import { addEffects, effectsOf } from "../../formats/fight.js";
import { FRAMES, LONGEST, WITH_EFFECT, setHead } from "../../formats/scene.js";
import { Text, number } from "../../formats/text.js";
import { asOptions, button, check, field, fill, h, numeric, section, select } from "../../ui/elements.js";
import { t } from "../../words/words.js";
import { changeChosen, measureChosenFrom, removeChosen, setFrame, useView } from "./edits.js";

const USUAL_HIDDEN = 30;                   // Frames until he is seen.
const unique = names => [...new Set(names)];

export function drawPanel(editor) {
  const one = editor.theChosen(), { scene } = editor, forms = { key: cameraForm, play: playForm, cue: cueForm };
  const isOwn = bossesOwn().some(([, code]) => code === editor.who?.code);
  fill(editor.side,
    one ? forms[editor.chosen.kind](editor, one) : section(t("cameras"), h("p.quiet", t("sceneHelp"))),
    missingEffects(editor),
    wholeScene(editor),
    isOwn && !scene.cameras.length ? h("p.quiet", t("hisFilesHaveIt")) : null,
    scene.odd.length ? h("p.quiet", t("oddLines", { lines: scene.odd.map(at => at + 1).join(", ") })) : null);
}

// ---- pieces

function frameField(editor, one, help, given = {}) {
  const changed = value => {
    setFrame(editor, value);
    editor.timeline.draw();
  };
  return field(t("frame"), numeric(one.frame, changed, { min: 0, max: editor.scene.frames, step: 1, ...given }), help);
}
function placeField(label, values, put) {
  const box = (axis, i) => numeric(number(values[i]), value => put(i, value), { step: 0.1, title: t(`axis_${axis}`) });
  return field(label, h("div.with", ["x", "y", "z"].map(box)));
}
const takeAway = (editor, given = {}) => button(t("takeAway"), () => removeChosen(editor), { kind: "soft", ...given });

// ---- what is chosen

function cameraForm(editor, key) {
  const { scene } = editor, camera = scene.cameras.find(({ keys }) => keys.includes(key)), starts = key === camera.keys[0];
  const change = action => changeChosen(editor, action);
  const whom = ["boss", "player", "map"].map(one => [one, t(`about_${one}`)]);
  const degrees = (word, limits) =>
    field(t(word), numeric(number(key[word]), value => change(now => { now[word] = value; }), { ...limits, step: 1 }), t(`${word}Help`));
  const isOnly = scene.cameras.length < 2 && scene.cameras[0].keys.length < 2;
  return section(t(starts ? "camera" : "cameraMove"),
    starts ? field(t("measuredFrom"), select(camera.about, whom, one => measureChosenFrom(editor, one)), t("measuredFromHelp")) : null,
    frameField(editor, key, t("frameHelp"), { disabled: key === scene.cameras[0].keys[0] }),
    placeField(t("cameraIsAt"), key.from, (axis, value) => change(now => { now.from[axis] = value; })),
    placeField(t("cameraSees"), key.sees, (axis, value) => change(now => { now.sees[axis] = value; })),
    h("div.columns",
      degrees("angle", { min: 1, max: 170 }),
      degrees("tilt", { min: -180, max: 180 })),
    h("div.row.wrap",
      button(t("useView"), () => useView(editor), { kind: "main", title: t("useViewHelp") }), takeAway(editor, { disabled: isOnly })));
}

function playForm(editor, one) {
  const ofTheFile = editor.preview.boss?.figure?.motions.map(motion => motion.name) ?? [];
  const names = unique([...editor.moves.motions, ...ofTheFile, one.name]);
  const setName = name => {
    changeChosen(editor, now => { now.name = name; });
    editor.timeline.draw();
  };
  return section(t("heDoes"),
    frameField(editor, one),
    field(t("animation"), select(one.name, asOptions(names), setName), t("animationHelp")),
    check(t("goesAlong"), one.moving, yes => changeChosen(editor, now => { now.moving = yes; })),
    h("p.quiet", t("goesAlongHelp")),
    takeAway(editor));
}

function cueForm(editor, one) {
  const { what, words } = one, named = WITH_EFFECT.includes(what), isPlaced = what === "spawn" || what === "room";
  const put = (at, value) => changeChosen(editor, now => { now.words[at] = String(value); });
  const putPlace = (axis, value) => put(axis + 1, number(value));
  const word = (label, at, limits) => field(label, numeric(words[at], value => put(at, value), limits));
  const effects = unique([...effectsOwn(), ...editor.scene.effects, ...(named ? [words[0]] : [])]);
  const setEffect = effect => {
    put(0, effect);
    editor.timeline.draw();
  };
  return section(t(`cue_${what}`),
    h("p.quiet", t(`cue_${what}Help`)),
    frameField(editor, one),
    named ? field(t("effect"), select(words[0], asOptions(effects), setEffect)) : null,
    what === "sound" ? word(t("soundNumber"), 0, { min: 0, step: 1 }) : null,
    what === "white" ? word(t("inFrames"), 0, { min: 1, max: 600, step: 1 }) : null,
    what === "over" ? word(t("overShare"), 1, { min: 0, max: 1, step: 0.05 }) : null,
    isPlaced ? placeField(t(what === "spawn" ? "fromTheBoss" : "whereInMap"), words.slice(1).map(Number), putPlace) : null,
    takeAway(editor));
}

// The effects that it starts and its fight does not have.
function missingEffects(editor) {
  if (!editor.fight) return null;
  const { scene } = editor, own = effectsOwn(), fight = new Text(store.mod.texts[editor.fight]), there = effectsOf(fight);
  const named = [...scene.effects, ...scene.cues.filter(one => WITH_EFFECT.includes(one.what)).map(one => one.words[0])];
  const missing = unique(named.filter(one => /^[a-z]\w*$/.test(one) && own.includes(one) && !there.includes(one)));
  if (!missing.length) return null;
  const add = () => {
    addEffects(fight, missing);
    store.edit(editor.fight, fight.toString());
    editor.panel();
  };
  return h("div.problem.still", t("effectsNotInFight", { effects: missing.join(", ") }), button(t("addThem"), add));
}

// ---- all of it

function wholeScene(editor) {
  const { scene } = editor, length = number(scene.frames / FRAMES);
  const set = (word, words) => editor.change(text => setHead(text, word, words), word);
  const setLength = seconds => {
    set("scene", ` ${Math.round(seconds * FRAMES)}`);
    editor.timeline.draw();
  };
  return section(t("wholeScene"),
    field(t("lastsFor"), h("div.with",
      numeric(length, setLength, { min: 0.1, max: LONGEST / FRAMES, step: 0.1 }), t("secondsWord"),
      h("span.quiet", t("frames", { number: scene.frames })))),
    faces(editor, set),
    editor.acts ? hidden(editor, set) : null);
}

function faces(editor, set) {
  const { faces: way } = editor.scene, toPlayers = way === "players";
  const choose = value => {
    const now = Math.round(editor.bossPlace()[3] * 180 / Math.PI);
    set("faces", value === "players" ? null : ` ${number(now)}`);
    editor.panel();
  };
  const setWay = value => set("faces", ` ${number(value)}`);
  return field(t("bossFaces"), h("div.with",
    select(toPlayers ? "players" : "way", [["players", t("facesPlayers")], ["way", t("facesWay")]], choose),
    toPlayers ? null : [numeric(way, setWay, { min: -360, max: 360, step: 5 }), "°"]), t("bossFacesHelp"));
}

function hidden(editor, set) {
  const { hidden: until, frames } = editor.scene, now = until === null ? "no" : until ? "frame" : "yes";
  const choose = value => {
    set("hidden", { no: null, yes: "", frame: ` ${USUAL_HIDDEN}` }[value]);
    editor.panel();
  };
  const setUntil = value => {
    set("hidden", ` ${value}`);
    editor.timeline.draw();
  };
  return field(t("hidden"), h("div.with",
    select(now, [["no", t("hiddenNo")], ["yes", t("hiddenYes")], ["frame", t("hiddenFrame")]], choose),
    now === "frame" ? numeric(until, setUntil, { min: 1, max: frames, step: 1 }) : null), t("hiddenHelp"));
}
