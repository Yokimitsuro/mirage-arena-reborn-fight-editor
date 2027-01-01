// What the buttons of a scene do to it, at the frame that is seen or to what is chosen.
import { effectsOwn } from "../../core/files.js";
import {
  addCamera, addPlace, changeKey, changeMoment, frameForKey, measureFrom, removeKey, splitCamera,
} from "../../formats/scene-changes.js";
import { cameraAt, fromMap } from "../../formats/scene-camera.js";
import { keysOf, putIn } from "../../formats/scene.js";

const OF_THE_MOD = /^he_?\d/;              // The effects that are the mod's own, and not of this fight.
// What each cue has when it is new, after its frame and its word. effect: one that there is.
const NEW_CUES = {
  music: () => [], sound: () => ["504881"], white: () => ["20"],
  spawn: effect => [effect, "0", "1", "0"], end: effect => [effect], drop: effect => [effect],
  over: effect => [effect, "0.35"], room: effect => [effect, "0", "0", "5"],
};

// ---- what is chosen

export function changeChosen(editor, action, label = editor.chosen.kind) {
  const { kind, at } = editor.chosen;
  if (kind === "key") {
    editor.change(text => changeKey(text, at, action), `${label} ${at}`);
  } else {
    editor.change(text => { editor.chosen.at = changeMoment(text, kind, at, action); }, `${label} ${editor.name}`);
  }
}

export function setFrame(editor, frame) {          // As far as its neighbours let it.
  const { scene, chosen } = editor;
  let to = Math.max(0, Math.min(Math.round(frame), scene.frames - 1));
  if (chosen.kind === "key") {
    to = frameForKey(scene, chosen.at, to);
    if (to === null) return;
  } else if (chosen.kind === "play") {
    const busy = scene.plays.filter(one => one.at !== chosen.at).map(one => one.frame);
    while (busy.includes(to)) to++;
  }
  changeChosen(editor, one => { one.frame = to; }, "frame");
}

export function removeChosen(editor) {
  const { kind, at } = editor.chosen;
  editor.change(text => kind === "key" ? removeKey(text, at) : text.remove(at));
  editor.choose(null);
}

export function measureChosenFrom(editor, whom) {
  editor.change(text => measureFrom(text, editor.chosen.at, whom, one => editor.standing(one)));
  editor.panel();
}

// The chosen camera sees what is seen now.
export function useView(editor) {
  const seen = editor.viewNow();
  changeChosen(editor, (key, camera) => Object.assign(key, asKey(editor, seen, camera.about)), "");
  editor.free = false;
  editor.frame = editor.theChosen()?.frame ?? editor.frame;
  editor.panel();
  editor.timeline.draw();
}

function asKey(editor, { from, to, angle, tilt }, about) {
  const base = editor.standing(about);
  return { from: fromMap(base, from), sees: fromMap(base, to), angle, tilt };
}

// ---- new ones

function still(editor) {
  editor.playing = false;
  editor.frame = Math.floor(editor.frame);
}
function added(editor, kind, put) {                // put(text) gives the line of the new one.
  let at;
  editor.change(text => { at = put(text); });
  if (kind === "key") editor.free = false;
  editor.choose(kind, at);
}

export function newCamera(editor) {
  still(editor);
  const { scene, frame } = editor, keys = keysOf(scene), about = cameraAt(scene, frame)?.about ?? "boss";
  const key = { frame, ...asKey(editor, editor.viewNow(), about) };
  const next = frame && keys.find(one => one.frame >= frame);
  const inMove = next && !scene.cameras.some(camera => camera.keys[0] === next);
  if (inMove) return added(editor, "key", text => splitCamera(text, key, about));
  if (!keys.length) key.frame = 0;
  else if (!frame) key.frame = keys[keys.length - 1].frame + 1;      // The first place is taken: after the last one.
  return added(editor, "key", text => addCamera(text, key, about));
}

export function newMove(editor) {
  still(editor);
  const { scene, frame } = editor, camera = cameraAt(scene, frame);
  if (!camera) return newCamera(editor);
  const same = camera.keys.find(key => key.frame === frame);
  if (same) {
    editor.chosen = { kind: "key", at: same.at };
    return useView(editor);
  }
  const key = { frame, ...asKey(editor, editor.viewNow(), camera.about) };
  return added(editor, "key", text => addPlace(text, key));
}

export function newPlay(editor) {
  still(editor);
  const { motions } = editor.moves, name = motions.includes("combo") ? "combo" : motions[0] ?? "300";
  let start = editor.frame;
  while (editor.scene.plays.some(one => one.frame === start)) start++;
  added(editor, "play", text => putIn(text, `${start} plays ${name}`, "play"));
}

export function newCue(editor, what) {
  still(editor);
  const named = editor.scene.effects.find(one => /^[a-z]/.test(one) && !OF_THE_MOD.test(one));
  const words = NEW_CUES[what](named ?? effectsOwn()[0] ?? "effect");
  added(editor, "cue", text => putIn(text, [editor.frame, what, ...words].join(" "), "cue"));
}
