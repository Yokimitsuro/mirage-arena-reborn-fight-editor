// A scene: its cameras, what the boss does and what is seen and heard, along its time, and all of
// it seen in the fight's map as it goes.
import { t } from "../words/words.js";
import { button, check, dragged, field, fill, h, numeric, section, select } from "../ui.js";
import { store } from "../store.js";
import { Text, number } from "../text.js";
import { CUES, FRAMES, LONGEST, cameraAt, fromMap, inOrder, putIn, readScene, toMap, viewAt, writeCue, writeKey, writeOver, writePlay } from "../scene.js";
import { Effects, readLayers } from "../effect.js";
import { bossesOwn, fighter, filesOf, mapFile, mapNamed, movesOf, takesScript, usersOf } from "../names.js";
import { idleOf, readMotion } from "../game/motion.js";
import { placesOf } from "../places.js";
import { Orbit, Stage } from "../view/stage.js";
import { add, axes, times } from "../view/matrix.js";

const WITH_EFFECT = ["spawn", "end", "drop", "over", "room"];
const LANE = 28, STILL_WHITE = 0.35;      // A flash is not seen whole while one works under it.
const PLAYER = [0.35, 0.78, 1, 1], PATH = [1, 0.78, 0.34, 1], LOOKS = [1, 1, 1, 0.5];

export function whoseScene(name) {         // {who, map} by the fight that names it.
  for (const fight of usersOf(name)) {
    const text = new Text(store.mod.texts[fight]), line = text.all().find(({ key, value }) => key.startsWith("scene ") && value === name);
    if (line) return { who: fighter(line.key.slice(6)), map: mapNamed(text.get("map")), fight };
  }
  return { who: fighter(name.slice(0, -6).replace(/_/g, " ")), map: mapNamed("Arena"), fight: null };
}

export function sceneEditor(name) {
  const { who, map, fight } = whoseScene(name), acts = takesScript(who), known = movesOf(who?.code), own = bossesOwn().some(([, code]) => code === who?.code);
  const canvas = h("canvas.view.wide", { tabIndex: 0 }), side = h("div.panel"), line = h("div.timeline"), clock = h("b.clock"), bar = h("div.row.wrap");
  let frame = 0, playing = false, free = false, chosen = null, pace = 3, last = performance.now(), going = true;     // chosen: {kind: "key" | "play" | "cue", at}
  let places = { boss: [0, 0, 0, 0], player: [0, 0, 10, Math.PI] };
  const read = () => new Text(store.mod.texts[name]), sceneNow = () => readScene(read());
  let scene = sceneNow();
  const change = (action, label = "") => { const text = read(); action(text, readScene(text)); store.edit(name, text.toString(), label); scene = sceneNow(); };

  // ---- where things are

  function bossPlace() {
    const [x, y, z, turn] = places.boss;
    return [x, y, z, scene.faces === "players" ? turn : scene.faces * Math.PI / 180];
  }
  const about = whom => whom === "map" ? [0, 0, 0, 0] : whom === "player" ? places.player : bossPlace();
  function cameraOn(now) {
    const camera = cameraAt(scene, now);
    if (!camera) return null;
    const view = viewAt(camera, now), base = about(camera.about);
    return { from: toMap(base, view.from), to: toMap(base, view.sees), angle: view.angle, tilt: view.tilt };
  }

  // ---- what is chosen, and changing it

  const keys = () => scene.cameras.flatMap((camera, i) => camera.keys.map((key, k) => ({ camera, key, i, k })));
  const lines = kind => kind === "key" ? keys().map(({ key }) => key) : kind === "play" ? scene.plays : scene.cues;
  const theChosen = () => chosen && (chosen.kind === "key" ? keys().find(({ key }) => key.at === chosen.at) : lines(chosen.kind).find(one => one.at === chosen.at));
  function choose(kind, at) { chosen = kind ? { kind, at } : null; panel(); track(); }

  function changeKey(action, label = "key") {
    change((text, now) => {
      for (const { about: whom, keys: list } of now.cameras) {
        const k = list.findIndex(key => key.at === chosen.at);
        if (k < 0) continue;
        const camera = { about: whom }, key = list[k], next = list[k + 1];
        action(key, camera);
        writeOver(text, key.at, writeKey(key, list[k - 1], k ? null : camera.about));
        if (next) writeOver(text, next.at, writeKey(next, key, null));     // It says what is not as in this one.
      }
    }, `${label} ${chosen.at}`);
  }
  function changeLine(kind, action, label = kind) {
    change((text, now) => {
      const list = kind === "play" ? now.plays : now.cues, one = list.find(({ at }) => at === chosen.at);
      const order = list.map(({ at }) => at).sort((a, b) => a - b);
      action(one);
      writeOver(text, one.at, (kind === "play" ? writePlay : writeCue)(one));
      inOrder(text, list);
      chosen.at = order[[...list].sort((a, b) => a.frame - b.frame).indexOf(one)];
    }, `${label} ${name}`);
  }
  function setFrame(kind, to) {            // As far as its neighbours let it.
    to = Math.max(0, Math.min(Math.round(to), scene.frames - 1));
    if (kind === "key") {
      const list = keys(), i = list.findIndex(({ key }) => key.at === chosen.at), before = list[i - 1], after = list[i + 1];
      if (!i) return;                      // The first is at 0.
      const low = list[i].k ? before.key.frame + 1 : Math.max(before.key.frame, before.camera.keys[0].frame + 1);
      changeKey(key => { key.frame = Math.max(low, after ? Math.min(to, after.k ? after.key.frame - 1 : after.key.frame) : to); }, "frame");
    } else changeLine(kind, one => {
      const busy = kind === "play" ? scene.plays.filter(other => other.at !== one.at).map(other => other.frame) : [];
      while (busy.includes(to)) to++;
      one.frame = to;
    }, "frame");
  }
  function removeChosen() {
    const { kind, at } = chosen;
    change((text, now) => {
      const camera = kind === "key" ? now.cameras.find(({ keys: list }) => list.some(key => key.at === at)) : null, k = camera?.keys.findIndex(key => key.at === at);
      if (camera && !k && camera.keys.length > 1) {      // The one after it is the camera now, from the same frame.
        const next = { ...camera.keys[1], frame: camera.keys[0].frame };
        writeOver(text, next.at, writeKey(next, null, camera.about));
      } else if (camera && k && camera.keys[k + 1]) writeOver(text, camera.keys[k + 1].at, writeKey(camera.keys[k + 1], camera.keys[k - 1], null));
      else if (camera && !k && now.cameras[0] === camera && now.cameras[1]) {
        const next = { ...now.cameras[1].keys[0], frame: 0 };
        writeOver(text, next.at, writeKey(next, null, now.cameras[1].about));
      }
      text.remove(at);
    });
    choose(null);
  }

  // ---- new ones, at the frame that is seen

  const still = () => { playing = false; frame = Math.floor(frame); };
  function viewNow() {
    return free || !cameraAt(scene, frame) ? { from: orbit.from, to: orbit.to, angle: orbit.angle, tilt: orbit.tilt } : cameraOn(frame);
  }
  function addCamera() {
    still();
    const seen = viewNow(), whom = cameraAt(scene, frame)?.about ?? "boss", base = about(whom), list = keys(), before = list.filter(({ key }) => key.frame < frame || !frame).map(({ key }) => key), next = list.find(({ key }) => key.frame >= frame && frame);
    if (next?.k) return void splitAt(seen, whom, base);
    const start = !list.length ? 0 : Math.max(frame, before[before.length - 1].frame + (frame ? 0 : 1));
    const key = { frame: start, from: fromMap(base, seen.from), sees: fromMap(base, seen.to), angle: seen.angle, tilt: seen.tilt };
    let at;
    change(text => { at = putIn(text, writeKey(key, null, whom), "key"); });
    free = false;
    choose("key", at);
  }
  function splitAt(seen, whom, base) {     // In the middle of a move: that camera ends just before, and this one starts here.
    let at;
    change((text, now) => {
      const camera = now.cameras.find(({ keys: list }) => list[0].frame < frame && list[list.length - 1].frame >= frame), k = camera.keys.findIndex(key => key.frame >= frame), rest = camera.keys[k];
      const key = { frame, from: fromMap(base, seen.from), sees: fromMap(base, seen.to), angle: seen.angle, tilt: seen.tilt };
      if (rest.frame === frame) { at = rest.at; writeOver(text, rest.at, writeKey(key, null, whom)); if (camera.keys[k + 1]) writeOver(text, camera.keys[k + 1].at, writeKey(camera.keys[k + 1], key, null)); return; }
      writeOver(text, rest.at, writeKey(rest, key, null));
      const last = frame - 1 > camera.keys[k - 1].frame ? writeKey({ ...viewAt(camera, frame - 1), frame: frame - 1 }, camera.keys[k - 1], null) : null;
      if (last) putIn(text, last, "key");
      at = putIn(text, writeKey(key, null, whom), "key");
    });
    free = false;
    choose("key", at);
  }
  function addMove() {
    still();
    const camera = cameraAt(scene, frame);
    if (!camera) return addCamera();
    const same = camera.keys.find(key => key.frame === frame);
    if (same) { chosen = { kind: "key", at: same.at }; return void useView(); }
    const seen = viewNow(), base = about(camera.about), k = camera.keys.filter(key => key.frame < frame).length - 1, next = camera.keys[k + 1];
    const key = { frame, from: fromMap(base, seen.from), sees: fromMap(base, seen.to), angle: seen.angle, tilt: seen.tilt };
    let at;
    change(text => {
      if (next) writeOver(text, next.at, writeKey(next, key, null));
      at = putIn(text, writeKey(key, camera.keys[k], null), "key");
    });
    free = false;
    choose("key", at);
  }
  function addPlay() {
    still();
    let at, start = frame;
    while (scene.plays.some(one => one.frame === start)) start++;
    change(text => { at = putIn(text, `${start} plays ${known.motions.includes("combo") ? "combo" : known.motions[0] ?? "300"}`, "play"); });
    choose("play", at);
  }
  function addCue(what) {
    still();
    const effect = scene.effects.find(one => /^[a-z]/.test(one) && !/^he_?\d/.test(one)) ?? filesOf(".effect")[0]?.slice(0, -7) ?? "effect";
    const words = { music: [], sound: ["504881"], white: ["20"], spawn: [effect, "0", "1", "0"], end: [effect], drop: [effect], over: [effect, "0.35"], room: [effect, "0", "0", "5"] }[what];
    let at;
    change(text => { at = putIn(text, [frame, what, ...words].join(" "), "cue"); });
    choose("cue", at);
  }
  function useView() {
    const seen = viewNow();
    changeKey((key, camera) => { const base = about(camera.about); Object.assign(key, { from: fromMap(base, seen.from), sees: fromMap(base, seen.to), angle: seen.angle, tilt: seen.tilt }); }, "");
    free = false;
    const now = theChosen();
    if (now) frame = now.key.frame;
    panel(); track();
  }
  function setAbout(whom) {                // The same view, said from somebody else.
    change((text, now) => {
      const camera = now.cameras.find(({ keys: list }) => list.some(key => key.at === chosen.at)), from = about(camera.about), to = about(whom);
      camera.keys.forEach(key => { key.from = fromMap(to, toMap(from, key.from)); key.sees = fromMap(to, toMap(from, key.sees)); });
      camera.keys.forEach((key, k) => writeOver(text, key.at, writeKey(key, camera.keys[k - 1], k ? null : whom)));
    });
    panel();
  }

  // ---- the panel

  const setHead = (word, words) => change((text, now) => {
    const at = now.at[word];
    if (words === null) { if (at !== undefined) text.remove(at); } else if (at !== undefined) writeOver(text, at, `${word}${words}`);
    else text.insert(Math.max(-1, ...Object.values(now.at)) + 1, `${word}${words}`);
  }, word);
  const place = (label, get, put) => field(label, h("div.with", ["x", "y", "z"].map((axis, i) => numeric(number(get()[i]), value => put(i, value), { step: 0.1, title: t(`axis_${axis}`) }))));

  function panel() {
    const one = theChosen(), animations = [...known.motions, ...(stage?.figures.get("boss")?.figure?.motions ?? []).map(motion => motion.name)];
    let about_ = null;
    if (one && chosen.kind === "key") {
      const { key, camera, k, i } = one;
      about_ = section(t(k ? "cameraMove" : "camera"), k ? null : field(t("measuredFrom"), select(camera.about, ["boss", "player", "map"].map(whom => [whom, t(`about_${whom}`)]), setAbout), t("measuredFromHelp")),
        field(t("frame"), numeric(key.frame, value => { setFrame("key", value); track(); }, { min: 0, max: scene.frames, step: 1, disabled: !i && !k }), t("frameHelp")),
        place(t("cameraIsAt"), () => theChosen().key.from, (axis, value) => changeKey(now => { now.from[axis] = value; })), place(t("cameraSees"), () => theChosen().key.sees, (axis, value) => changeKey(now => { now.sees[axis] = value; })),
        h("div.columns", field(t("angle"), numeric(number(key.angle), value => changeKey(now => { now.angle = value; }), { min: 1, max: 170, step: 1 }), t("angleHelp")), field(t("tilt"), numeric(number(key.tilt), value => changeKey(now => { now.tilt = value; }), { min: -180, max: 180, step: 1 }), t("tiltHelp"))),
        h("div.row.wrap", button(t("useView"), useView, { kind: "main", title: t("useViewHelp") }), button(t("takeAway"), removeChosen, { kind: "soft", disabled: scene.cameras.length < 2 && scene.cameras[0].keys.length < 2 })));
    } else if (one && chosen.kind === "play") about_ = section(t("heDoes"), field(t("frame"), numeric(one.frame, value => { setFrame("play", value); track(); }, { min: 0, max: scene.frames, step: 1 })),
      field(t("animation"), select(one.name, [...new Set([...animations, one.name])].map(motion => [motion, motion]), motion => { changeLine("play", now => { now.name = motion; }); track(); }), t("animationHelp")),
      check(t("goesAlong"), one.moving, yes => changeLine("play", now => { now.moving = yes; })), h("p.quiet", t("goesAlongHelp")), button(t("takeAway"), removeChosen, { kind: "soft" }));
    else if (one) {
      const effects = [...new Set([...filesOf(".effect").map(file => file.slice(0, -7)), ...scene.effects, ...(WITH_EFFECT.includes(one.what) ? [one.words[0]] : [])])], put = (at, value) => { changeLine("cue", now => { now.words[at] = String(value); }); };
      about_ = section(t(`cue_${one.what}`), h("p.quiet", t(`cue_${one.what}Help`)), field(t("frame"), numeric(one.frame, value => { setFrame("cue", value); track(); }, { min: 0, max: scene.frames, step: 1 })),
        WITH_EFFECT.includes(one.what) ? field(t("effect"), select(one.words[0], effects.map(effect => [effect, effect]), effect => { put(0, effect); track(); })) : null,
        one.what === "sound" ? field(t("soundNumber"), numeric(one.words[0], value => put(0, value), { min: 0, step: 1 })) : null, one.what === "white" ? field(t("inFrames"), numeric(one.words[0], value => put(0, value), { min: 1, max: 600, step: 1 })) : null,
        one.what === "over" ? field(t("overShare"), numeric(one.words[1], value => put(1, value), { min: 0, max: 1, step: 0.05 })) : null,
        ["spawn", "room"].includes(one.what) ? place(t(one.what === "spawn" ? "fromTheBoss" : "whereInMap"), () => theChosen().words.slice(1).map(Number), (axis, value) => put(axis + 1, number(value))) : null, button(t("takeAway"), removeChosen, { kind: "soft" }));
    }
    const hidden = scene.hidden === null ? "no" : scene.hidden ? "frame" : "yes", missing = scene.effects.concat(scene.cues.filter(one_ => WITH_EFFECT.includes(one_.what)).map(one_ => one_.words[0])).filter(one_ => /^[a-z]\w*$/.test(one_) && fight && filesOf(".effect").includes(`${one_}.effect`)
      && !new Text(store.mod.texts[fight]).get("effects").split(",").map(other => other.trim()).includes(one_));
    fill(side, about_ ?? section(t("cameras"), h("p.quiet", t("sceneHelp"))),
      missing.length ? h("div.problem.still", t("effectsNotInFight", { effects: [...new Set(missing)].join(", ") }), button(t("addThem"), () => {
        const text = new Text(store.mod.texts[fight]), now = text.get("effects").split(",").map(one_ => one_.trim()).filter(Boolean);
        text.set("effects", [...now, ...new Set(missing)].join(", "), ["level", "map"]);
        store.edit(fight, text.toString());
        panel();
      })) : null,
      section(t("wholeScene"), field(t("lastsFor"), h("div.with", numeric(number(scene.frames / FRAMES), value => { setHead("scene", ` ${Math.round(value * FRAMES)}`); track(); }, { min: 0.1, max: LONGEST / FRAMES, step: 0.1 }), t("secondsWord"), h("span.quiet", t("frames", { number: scene.frames })))),
        field(t("bossFaces"), h("div.with", select(scene.faces === "players" ? "players" : "way", [["players", t("facesPlayers")], ["way", t("facesWay")]], value => { setHead("faces", value === "players" ? null : ` ${number(Math.round(bossPlace()[3] * 180 / Math.PI))}`); panel(); }),
          scene.faces === "players" ? null : [numeric(scene.faces, value => setHead("faces", ` ${number(value)}`), { min: -360, max: 360, step: 5 }), "°"]), t("bossFacesHelp")),
        acts ? field(t("hidden"), h("div.with", select(hidden, [["no", t("hiddenNo")], ["yes", t("hiddenYes")], ["frame", t("hiddenFrame")]], value => { setHead("hidden", value === "no" ? null : value === "yes" ? "" : " 30"); panel(); }), hidden === "frame" ? numeric(scene.hidden, value => { setHead("hidden", ` ${value}`); track(); }, { min: 1, max: scene.frames, step: 1 }) : null), t("hiddenHelp")) : null),
      own && !scene.cameras.length ? h("p.quiet", t("hisFilesHaveIt")) : null, scene.odd.length ? h("p.quiet", t("oddLines", { lines: scene.odd.map(at => at + 1).join(", ") })) : null);
  }

  // ---- along the time

  function track() {
    const wide = Math.max(scene.frames, 1) * pace, every = [15, 30, 60, 150, 300].find(step => step * pace > 60) ?? 600, end = scene.frames;
    const mark = (kind, one, label, extra = "", lane = 0) => h(`button.mark${extra}${chosen?.kind === kind && chosen.at === one.at ? ".on" : ""}`, { type: "button", style: { left: `${one.frame * pace}px`, ...(lane ? { top: `${5 + lane * LANE}px` } : {}) }, title: `${label} · ${one.frame}`, onpointerdown: event => {
      event.stopPropagation();
      choose(kind, one.at);
      const start = one.frame;
      free = false;
      frame = start;
      dragged({ currentTarget: line, clientX: event.clientX, clientY: event.clientY, pointerId: event.pointerId }, x => { if (Math.abs(x) < 3 && theFrame() === start) return; setFrame(kind, start + x / pace); frame = theFrame(); track(); }, () => panel());
    } }, kind === "key" ? "" : label);
    const theFrame = () => { const one = theChosen(); return (chosen.kind === "key" ? one?.key.frame : one?.frame) ?? 0; };
    const row = (label, ...inside) => h("div.trackrow", h("span.tracklabel", label), h("div.track", { style: { width: `${wide}px` } }, inside));
    // Those that would be one over another go in lanes.
    const inLanes = (kind, list, label, extra) => {
      const ends = [], marks = list.map(one => {
        const from = one.frame * pace, words = label(one), lane = ends.findIndex(end_ => end_ <= from), at = lane < 0 ? ends.length : lane;
        ends[at] = from + words.length * 7 + 20;
        return mark(kind, one, words, extra?.(one), at);
      });
      return h("div.track", { style: { width: `${wide}px`, height: `${Math.max(1, ends.length) * LANE + 4}px` } }, kind === "play" && scene.hidden ? h("div.stretch.dim", { style: { left: 0, width: `${scene.hidden * pace}px` } }) : null, marks);
    };
    const lanes = (label, ...given) => h("div.trackrow", h("span.tracklabel", label), inLanes(...given));
    const inTime = event => Math.max(0, Math.min(end - 1, Math.round((event.clientX - line.querySelector(".ruler").getBoundingClientRect().left) / pace)));
    const left = line.scrollLeft;
    fill(line, h("div.trackrow", h("span.tracklabel"), h("div.track.ruler", { style: { width: `${wide}px` }, onpointerdown: event => { frame = inTime(event); playing = false; free = false; dragged(event, (x, y, now) => { frame = inTime(now); }); } }, Array.from({ length: Math.floor(end / every) + 1 }, (_, i) => h("span.tick", { style: { left: `${i * every * pace}px` } }, `${number(i * every / FRAMES)} s`)))),
      row(t("cameras"), scene.cameras.map((camera, i) => {
        const from = camera.keys[0].frame, to = scene.cameras[i + 1]?.keys[0].frame ?? end;
        return h("div.stretch", { style: { left: `${from * pace}px`, width: `${Math.max(2, (to - from) * pace - 2)}px` } }, h("span", t(`about_${camera.about}`)));
      }), keys().map(({ key, k }) => mark("key", key, t(k ? "cameraMove" : "camera"), k ? ".move" : ".start"))),
      acts ? lanes(t("heDoes"), "play", scene.plays, one => one.name) : null,
      lanes(t("seenHeard"), "cue", scene.cues, one => one.what === "white" || one.what === "music" ? t(`cue_${one.what}`) : `${t(`cue_${one.what}`)}: ${one.words[0] ?? ""}`, one => (["music", "sound", "white"].includes(one.what) ? `.${one.what}` : "")), h("div.playhead"));
    line.scrollLeft = left;
    fill(bar, button(playing ? "❚❚" : "▶", () => { playing = !playing; if (playing) { free = false; if (frame >= end - 2) frame = 0; } track(); }, { kind: "main", title: t("play") }), button("⏮", () => { frame = 0; free = false; track(); }, { title: t("toStart") }), clock,
      button(`+ ${t("camera")}`, addCamera, { title: t("addCameraHelp"), disabled: scene.cameras.length >= 60 }), button(`+ ${t("cameraMove")}`, addMove, { title: t("addMoveHelp") }), acts ? button(`+ ${t("animation")}`, addPlay) : null,
      select("", [["", `+ ${t("effectOrSound")}`], ...CUES.map(one => [one, t(`cue_${one}`)])], one => one && addCue(one)), h("span.space"), h("input", { type: "range", min: 0.5, max: 12, step: 0.1, value: pace, title: t("zoom"), "aria-label": t("zoom"), oninput: event => { pace = Number(event.target.value); track(); } }));
    moveHead();
  }
  function moveHead() {
    const head = line.querySelector(".playhead"), label = line.querySelector(".tracklabel");
    if (head) head.style.left = `${(label?.offsetWidth ?? 0) + frame * pace}px`;
    clock.textContent = `${(frame / FRAMES).toFixed(2)} s · ${Math.floor(frame)}`;
  }

  // ---- the view

  const stage = new Stage(canvas), orbit = new Orbit({ far: 8 }), effects = new Effects(stage.painter), seenAs = h("span.badge"), back = button(t("throughCamera"), () => { free = false; }, { kind: "soft" }), use = button(t("useView"), useView, { kind: "main" });
  orbit.busy = () => {                     // Moving it leaves the camera of the scene, from where it was.
    if (!free && cameraAt(scene, frame)) { orbit.take(cameraOn(frame)); free = true; playing = false; track(); }
    return false;
  };
  canvas.addEventListener("wheel", orbit.busy, { capture: true, passive: true });
  orbit.follow(canvas, () => {});

  function motionAt(now) {                 // What he is doing: {name, frame}
    const figure = stage.figures.get("boss")?.figure, named = one => figure?.motions.find(motion => motion.name === (known.numbers[one] ?? one)), one = scene.plays.filter(play => play.frame <= now).pop(), motion = one && named(one.name);
    if (motion) {
      readMotion(motion);
      const at = (now - one.frame) / FRAMES * motion.rate;
      if (at < motion.frames) return { name: motion.name, frame: at, moving: one.moving };
    }
    const idle = named("idle") ?? idleOf(figure?.motions ?? []);
    if (!idle) return { name: null, frame: 0 };
    readMotion(idle);
    return { name: idle.name, frame: now / FRAMES * idle.rate % idle.frames };
  }
  function drawEffects(painter, camera) {
    const base = bossPlace(), time = frame / FRAMES;
    let first = 0;
    for (const one of scene.cues) {
      if (one.what !== "spawn" && one.what !== "room" || one.frame > frame) continue;
      const text = store.mod.texts[`${one.words[0]}.effect`];
      if (!text) continue;
      const layers = readLayers(new Text(text)), end = scene.cues.find(other => ["end", "drop"].includes(other.what) && other.words[0] === one.words[0] && other.frame >= one.frame);
      if (end?.what === "drop" && end.frame <= frame) continue;
      const at = one.words.slice(1, 4).map(Number), place = one.what === "room" ? { at, turn: 0 } : { at: toMap(base, at), turn: base[3] };
      effects.draw(layers, time - one.frame / FRAMES, camera, () => place, { stopped: end ? (end.frame - one.frame) / FRAMES : undefined, first });
      first += layers.length;
    }
  }
  function somebody([x, y, z, turn], color) {        // Where a player is: as tall as one.
    const top = [x, y + 1.6, z], way = add([x, y + 1.2, z], [Math.sin(turn) * 0.7, 0, Math.cos(turn) * 0.7]);
    return [[[x, y, z], top, color], [[x - 0.35, y + 1.2, z], [x + 0.35, y + 1.2, z], color], [[x, y + 1.2, z - 0.35], [x, y + 1.2, z + 0.35], color], [[x, y + 1.2, z], way, color]];
  }
  function pathLines() {
    const rows = [];
    if (free) for (const camera of scene.cameras) {
      const base = about(camera.about), from = camera.keys[0].frame, to = camera.keys[camera.keys.length - 1].frame, mine = camera.keys.some(key => key.at === chosen?.at), color = mine ? PATH : [...PATH.slice(0, 3), 0.35];
      let before = null;
      for (let i = 0; i <= (to > from ? 24 : 0); i++) { const at = toMap(base, viewAt(camera, from + (to - from) * i / 24).from); if (before) rows.push([before, at, color]); before = at; }
      for (const key of camera.keys) {
        const at = toMap(base, key.from), sees = toMap(base, key.sees), { ahead, right, up } = axes({ from: at, to: sees, tilt: key.tilt }), high = Math.tan(key.angle * Math.PI / 360) * 0.6, corner = (a, b) => add(at, add(times(ahead, 0.6), add(times(right, a * high * 16 / 9), times(up, b * high))));
        const four = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], tone = key.at === chosen?.at ? [1, 1, 1, 1] : color;
        four.forEach((one, k) => rows.push([at, one, tone], [one, four[(k + 1) % 4], tone]));
        if (key.at === chosen?.at) rows.push([at, sees, LOOKS]);
      }
    }
    return [...rows, ...somebody(places.player, PLAYER), ...(who && stage.figures.get("boss")?.figure ? [] : somebody(bossPlace(), [1, 0.42, 0.48, 1]))];
  }
  function whiteNow() {
    let most = 0;
    for (const one of scene.cues) if (one.what === "white" && one.frame <= frame) most = Math.max(most, 1 - (frame - one.frame) / (Number(one.words[0]) || 1));
    return most;
  }
  const white = h("div.flash");
  const step = now => {
    if (!going) return;
    if (canvas.isConnected) {
      if (playing) {
        frame += (now - last) / 1000 * FRAMES;
        if (frame >= scene.frames) { frame = Math.max(0, scene.frames - 1); playing = false; track(); }
        moveHead();
      } else moveHead();
      const boss = stage.figures.get("boss"), base = bossPlace(), motion = motionAt(frame);
      if (boss?.figure) {
        Object.assign(boss, { at: base.slice(0, 3), turn: base[3], hidden: !free && scene.hidden !== null && (scene.hidden ? frame < scene.hidden : false) });
        stage.pose("boss", motion.name, motion.frame, !motion.moving);
      }
      const camera = !free && cameraOn(frame) || orbit;
      stage.setLines(pathLines());
      stage.draw(camera, drawEffects);
      white.style.opacity = free ? 0 : Math.min(playing ? 1 : STILL_WHITE, Math.max(0, whiteNow()));
      seenAs.textContent = camera === orbit ? t("freeView") : t("cameraView");
      back.hidden = !free;
      use.hidden = !free || chosen?.kind !== "key";
    }
    last = now;
    requestAnimationFrame(step);
  };

  async function load() {
    if (store.start.hasGame && map) {
      places = await placesOf(map);
      stage.setMap(mapFile(map.number));
      if (who) stage.setFigure("boss", who.code).then(panel);
    }
    orbit.to = add(places.boss, [0, 1.2, 0]);
  }
  chosen = scene.cameras[0] ? { kind: "key", at: scene.cameras[0].keys[0].at } : null;
  panel();
  track();
  requestAnimationFrame(() => {            // All of it at once, if it fits.
    pace = Math.min(12, Math.max(0.5, (line.clientWidth - 175) / Math.max(30, scene.frames)));
    track();
  });
  load();
  requestAnimationFrame(step);
  return { element: h("div.editor.split.sceneeditor", h("div.column.whole", h("div.screen", canvas, white, h("div.over", seenAs, back, use)), bar, line, h("p.quiet", store.start.hasGame ? t("sceneViewHelp") : t("needsGame"))), side),
    heard: what => { if (what === "files") effects.forget(); }, end: () => { going = false; stage.painter.gl.getExtension("WEBGL_lose_context")?.loseContext(); } };
}
