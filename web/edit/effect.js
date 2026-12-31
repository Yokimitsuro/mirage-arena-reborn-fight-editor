// An effect, layer by layer, with what it looks like beside it.
import { t } from "../words/words.js";
import { button, check, field, fill, h, input, numeric, section, select, tip } from "../ui.js";
import { store } from "../store.js";
import { Text, number } from "../text.js";
import { Effects, NOT_FLAT, ORDER, USUAL, amount, colors, readLayers, sheet, span, whole } from "../effect.js";
import { Orbit, Stage } from "../view/stage.js";
import { choosePicture } from "../picture.js";
import { bossesOwn, mapFile, mapNamed, mapsOwn, fighter } from "../names.js";
import { floorOf } from "../places.js";

const hex = color => `#${color.map(part => Math.round(part).toString(16).padStart(2, "0")).join("")}`;
const parts = value => [1, 3, 5].map(at => parseInt(value.slice(at, at + 2), 16)).join(" ");

export function effectEditor(name) {
  const side = h("div.panel"), canvas = h("canvas.view", { tabIndex: 0 }), told = h("span.quiet");
  let open = 0, going = true, started = performance.now(), stopped = Infinity, moves = false;
  const read = () => new Text(store.mod.texts[name]), layersOf = () => readLayers(read());
  const change = (action, label = "") => { const text = read(); action(text); store.edit(name, text.toString(), label); };
  const again = action => (...given) => { action(...given); render(); };
  const set = (word, value, label) => change(text => {
    const { from, to } = readLayers(text)[open];
    text.set(word, value === USUAL[word] ? "" : value, ORDER.slice(0, ORDER.indexOf(word)), from, lastLine(text, from, to));
  }, label ?? `${open} ${word}`);
  function lastLine(text, from, to) {      // Without the blanks before the next one.
    while (to > from + 1 && !text.lines[to - 1].trim()) to--;
    return to;
  }

  // ---- its layers

  const block = (text, { from, to }) => text.lines.slice(from, lastLine(text, from, to));
  function put(text, at, lines) { text.lines.splice(at, 0, ...lines); }
  const addLayer = lines => { change(text => put(text, text.last(), ["", ...lines])); open = layersOf().length - 1; render(); };
  function moveLayer(way) {
    change(text => {
      const layers = readLayers(text), [first, second] = way < 0 ? [layers[open - 1], layers[open]] : [layers[open], layers[open + 1]];
      if (!text.lines[first.from].trim().toLowerCase().startsWith("layer")) first.from = text.all().find(line => line.at >= first.from).at;
      const [a, b] = [block(text, first), block(text, second)];
      text.lines.splice(second.from, b.length, ...a);
      text.lines.splice(first.from, a.length, ...b);
    });
    open += way;
    render();
  }

  function form(layer) {
    const { said } = layer, get = word => said[word] ?? USUAL[word], flat = get("faces") !== "camera", always = get("lasts") === "always", { many, stream } = amount(get("amount"));
    const pngs = Object.keys(store.mod.pictures), limits = { min: 0, max: 100, step: 0.05 };
    const span_ = (word, given = limits) => {         // One number, or from one to another.
      const [first, last] = span(get(word)), two = get(word).includes(" to ");
      const write = (a, b, both) => set(word, both ? `${number(a)} to ${number(b)}` : number(a));
      return field(t(`fx_${word}`), h("div.with", numeric(first, value => write(value, span(layersOf()[open].said[word] ?? "0")[1], two), given), two ? [t("to"), numeric(last, value => write(span(layersOf()[open].said[word] ?? "0")[0], value, true), given), button("×", again(() => write(first, 0, false)), { kind: "close", title: t("doesNotChange") })]
        : always && word !== "from" ? null : button(t("changes"), again(() => write(first, word === "from" ? Math.max(first, 0.5) : first, true)), { kind: "soft", title: t("changesHelp") })), t(`fx_${word}Help`));
    };
    const one = (word, given) => field(t(`fx_${word}`), numeric(get(word), value => set(word, number(value)), given), t(`fx_${word}Help`));
    const pick = (word, options) => field(t(`fx_${word}`), select(get(word), options.map(value => [value, t(`fx_${word}_${value}`)]), again(value => {
      set(word, value);
      if (word === "faces" && value !== "camera") for (const other of NOT_FLAT) set(other, "");
    })), t(`fx_${word}Help`));
    const [first, last] = colors(get("color")), tinted = get("color").includes(" to "), { columns, rows, pace } = sheet(get("frames")), [appears, goes] = get("fades").split(/\s+/).map(Number);
    const [way, stray] = get("goes").split(/\s+/), turns = get("turns").split(/\s+/), turn = turns.find(word => word !== "random") ?? "0", random = turns.includes("random");
    const frames = (a, b, c) => set("frames", `${a} x ${b}, ${number(c)} a second`), missing = said.picture && !pngs.includes(said.picture);
    const amounts = (value, second) => set("amount", second ? `${number(value)} a second` : String(Math.max(1, Math.round(value))));
    return [
      section(t("fx_drawing"), field(t("layerName"), input(layer.name, value => change(text => { const { from } = readLayers(text)[open]; if (/^\s*layer\s*:/i.test(text.lines[from])) text.write(from, `layer: ${value.replace(/#/g, "")}`); }, `${open} name`))),
        field(t("fx_picture"), h("div.with", select(said.picture ?? "", [["", t("choose")], ...pngs.map(file => [file, file]), ...(missing ? [[said.picture, `${said.picture} · ${t("notHere")}`]] : [])], again(value => set("picture", value))),
          button(t("upload"), async () => { const file = await choosePicture(); if (file) { set("picture", file); render(); } }, { kind: missing || !said.picture ? "main" : "" })), t("fx_pictureHelp")),
        flat ? null : field(t("fx_frames"), h("div.with", numeric(columns, value => frames(value, rows, pace), { min: 1, max: 64, step: 1, title: t("columns") }), "×", numeric(rows, value => frames(columns, value, pace), { min: 1, max: 64, step: 1, title: t("rows") }),
          columns * rows > 1 ? [numeric(pace, value => frames(columns, rows, value), { min: 1, max: 30, step: 1 }), t("aSecond")] : null), t("fx_framesHelp")),
        pick("light", ["glow", "solid", "shadow"]), pick("faces", ["camera", "up", "front"]),
        field(t("fx_color"), h("div.with", h("input", { type: "color", value: hex(first), oninput: event => set("color", tinted ? `${parts(event.target.value)} to ${last.join(" ")}` : parts(event.target.value)) }),
          tinted ? [t("to"), h("input", { type: "color", value: hex(last), oninput: event => set("color", `${colors(layersOf()[open].said.color)[0].join(" ")} to ${parts(event.target.value)}`) }), button("×", again(() => set("color", first.join(" "))), { kind: "close", title: t("doesNotChange") })]
            : always ? null : button(t("changes"), again(() => set("color", `${first.join(" ")} to ${first.map(part => Math.round(part / 2)).join(" ")}`)), { kind: "soft" })), t("fx_colorHelp")),
        field(t("fx_strength"), h("input", { type: "range", min: 0, max: 100, value: get("strength"), oninput: event => set("strength", event.target.value) }), t("fx_strengthHelp")), span_("size")),
      section(t("fx_time"), h("div.field", h("span.label", t("fx_lasts"), tip(t("fx_lastsHelp"))), h("div.with", always ? null : numeric(get("lasts"), value => set("lasts", number(value)), { min: 0.04, max: 600, step: 0.05 }),
          stream ? null : check(t("always"), always, again(yes => { set("lasts", yes ? "always" : "1"); if (yes) for (const word of ["size", "color", "speed", "rises"]) if (get(word).includes(" to ")) set(word, get(word).split(" to ")[0]); if (yes && goes) set("fades", `${appears || 0} 0`); })))),
        field(t("fx_fades"), h("div.with", numeric(appears || 0, value => set("fades", `${number(value)} ${layersOf()[open].said.fades?.split(/\s+/)[1] ?? 0}`), { min: 0, max: 8, step: 0.05 }), always ? null : [t("andToGo"), numeric(goes || 0, value => set("fades", `${layersOf()[open].said.fades?.split(/\s+/)[0] ?? 0} ${number(value)}`), { min: 0, max: 8, step: 0.05 })]), t("fx_fadesHelp")),
        field(t("fx_amount"), h("div.with", numeric(many, value => amounts(value, stream), { min: stream ? 0.05 : 1, max: stream ? 3000 : 300, step: stream ? "any" : 1 }), select(stream ? "second" : "once", [["once", t("atOnce")], ["second", t("aSecond")]], again(value => { amounts(value === "second" ? Math.max(many, 1) : flat ? 1 : many, value === "second"); if (value === "once") set("during", ""); else if (always) set("lasts", "1"); }))), t("fx_amountHelp")),
        stream ? h("div.field", h("span.label", t("fx_during"), tip(t("fx_duringHelp"))), h("div.with", said.during ? numeric(said.during, value => set("during", number(value)), { min: 0.04, max: 600, step: 0.1 }) : null, check(t("untilStopped"), !said.during, again(yes => set("during", yes ? "" : "2"))))) : null,
        one("after", { min: 0, max: 600, step: 0.1 })),
      section(t("fx_place"), one("height", { min: -100, max: 100, step: 0.05 }), field(t("fx_turns"), h("div.with", numeric(turn, value => set("turns", random ? `${number(value)} random` : number(value)), { min: -5000, max: 5000, step: 5 }), check(t("anyAngle"), random, yes => set("turns", yes ? `${turn} random` : turn))), t("fx_turnsHelp")),
        flat ? h("p.quiet", t("flatHelp")) : [span_("from"), field(t("fx_goes"), h("div.with", select(way, ["out", "up", "down", "front", "flat"].map(value => [value, t(`fx_goes_${value}`)]), again(value => set("goes", value))),
          t("straying"), numeric(stray ?? (way === "out" || way === "flat" ? 180 : 0), value => set("goes", `${way} ${number(value)}`), { min: 0, max: 180, step: 1 }), "°"), t("fx_goesHelp")),
        span_("speed", { min: -200, max: 200, step: 0.1 }), span_("rises", { min: -200, max: 200, step: 0.1 }), check(t("fx_stays"), get("stays") === "yes", yes => set("stays", yes ? "yes" : "no"))]),
    ];
  }

  function render() {
    const layers = layersOf(), top = side.scrollTop;
    open = Math.max(0, Math.min(open, layers.length - 1));
    fill(side, section(t("layers"), h("p.quiet", t("layersHelp")), h("div.layers", layers.map((layer, i) => h(`button.layer${i === open ? ".on" : ""}`, { type: "button", onclick: () => { open = i; render(); } }, h("i", { style: { background: hex(colors(layer.said.color ?? USUAL.color)[0]) } }), layer.name || t("layer"), h("span.quiet", layer.said.picture ?? "")))),
        h("div.row.wrap", button(`+ ${t("layer")}`, () => addLayer([`layer: ${t("layer").toLowerCase()} ${layers.length + 1}`, `picture: ${layers[open]?.said.picture ?? "picture.png"}`, "size: 1 to 2", "lasts: 1", "fades: 0.1 0.5"]), { disabled: layers.length >= 8 }),
          button(t("copy"), () => { const text = read(), lines = block(text, readLayers(text)[open]).filter(line => line.trim() && !line.trim().startsWith("#")); addLayer(/^\s*layer/i.test(lines[0]) ? lines : ["layer: copy", ...lines]); }, { disabled: !layers.length || layers.length >= 8 }),
          button("↑", () => moveLayer(-1), { disabled: !open, title: t("up") }), button("↓", () => moveLayer(1), { disabled: open >= layers.length - 1, title: t("down") }),
          button(t("takeAway"), again(() => change(text => { const { from, to } = readLayers(text)[open]; text.lines.splice(from, to - from); })), { disabled: layers.length < 2, kind: "soft" }))),
      layers[open] ? form(layers[open]) : null);
    side.scrollTop = top;
  }

  // ---- how it looks

  const stage = new Stage(canvas), effects = new Effects(stage.painter), orbit = new Orbit({ far: 7, to: [0, 1.1, 0], high: 0.2 });
  let who = null, bone = "", floor = [0, 0, 0];
  orbit.follow(canvas, () => {});
  const people = { [t("nobody")]: [["", t("nobody")]], [t("ownBosses")]: bossesOwn().map(([one]) => [one, one]), [t("storyBosses")]: Object.keys(store.tables.storyBosses).map(one => [one, one]), [t("enemies")]: Object.keys(store.tables.enemies).map(one => [one, one]) };
  const maps = [["", t("noMap")], ...Object.keys(store.tables.maps).map(one => [one, one]), ...mapsOwn().map(([one]) => [one, one])];
  async function choose(one) {
    who = fighter(one);
    await stage.setFigure("one", who?.code ?? null);
    const figure = stage.figures.get("one");
    if (figure) figure.at = floor;
    bone = "";
    bones();
  }
  const onBone = h("select", { title: t("whereItIs"), "aria-label": t("whereItIs"), onchange: event => { bone = event.target.value; } });
  function bones() {                       // The middle and the feet first; the rest by their names.
    const names = (stage.figures.get("one")?.figure?.model.bones ?? []).map(one => one.name).filter(Boolean), first = names.filter(one => /^(center|root)$/i.test(one));
    fill(onBone, h("option", { value: "" }, t("atHisPlace")), [...first, ...names.filter(one => !first.includes(one)).sort()].map(one => h("option", { value: one }, `${t("onBone")} ${one}`)));
  }
  bones();
  async function chooseMap(one) {
    const map = mapNamed(one);
    floor = map ? await floorOf(map) : [0, 0, 0];
    await stage.setMap(map ? mapFile(map.number) : null);
    orbit.to = [floor[0], floor[1] + 1.1, floor[2]];
    const figure = stage.figures.get("one");
    if (figure) figure.at = floor;
  }
  const start = () => { started = performance.now(); stopped = Infinity; };
  const tools = h("div.row.wrap", button("▶", start, { title: t("again") }), button(t("stop"), () => { stopped = (performance.now() - started) / 1000; }, { title: t("stopHelp") }),
    store.start.hasGame ? [select("", people, choose, { title: t("withWho"), "aria-label": t("withWho") }), onBone, select("", maps, chooseMap, { title: t("map"), "aria-label": t("map") })] : null,
    check(t("movesAbout"), false, yes => { moves = yes; }), told);

  const where = time => {
    const figure = stage.figures.get("one"), found = bone && figure?.figure ? figure.figure.model.bones.findIndex(one => one.name.toLowerCase() === bone.toLowerCase()) : -1, at = found >= 0 && figure.bones ? [12, 13, 14].map(k => figure.bones[found][k]) : [0, 0, 0];
    const away = moves ? [Math.sin(time * 1.5) * 2, 0, Math.cos(time * 1.5) * 2] : [0, 0, 0];
    return { at: floor.map((value, k) => value + at[k] + away[k]), turn: moves ? time * 1.5 + Math.PI / 2 : 0 };
  };
  const step = now => {
    if (!going) return;
    if (canvas.isConnected) {
      const layers = layersOf(), end = whole(layers);
      let time = (now - started) / 1000;
      if ((end !== null && time > end + 0.8) || time > stopped + 4) { start(); time = 0; }
      told.textContent = end === null ? t("untilStopped") : t("seconds", { number: end.toFixed(1) });
      stage.idle("one", now / 1000);
      stage.draw(orbit, (painter, camera) => effects.draw(layers, time, camera, where, { stopped }));
    }
    requestAnimationFrame(step);
  };
  render();
  requestAnimationFrame(step);
  return { element: h("div.editor.split", h("div.column.whole", tools, canvas, h("p.quiet", t("viewHelp"))), side), again: render,
    heard: what => { if (what === "files") { effects.forget(); render(); } }, end: () => { going = false; stage.painter.gl.getExtension("WEBGL_lose_context")?.loseContext(); } };
}
