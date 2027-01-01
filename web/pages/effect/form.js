// What a layer of an effect has, to change it.
import { store } from "../../core/store.js";
import { NOT_FLAT, USUAL, WAYS, amount, between, changes, colors, fades, goes, sheet, span, turns } from "../../formats/effect.js";
import { number } from "../../formats/text.js";
import { asOptions, button, check, field, fields, h, input, numeric, section, select } from "../../ui/elements.js";
import { choosePicture } from "../../ui/pictures.js";
import { t } from "../../words/words.js";
import { fromHex, hex } from "./color.js";

const SIZES = { min: 0, max: 100, step: 0.05 }, SPEEDS = { min: -200, max: 200, step: 0.1 };
const WHILE_ALIVE = ["size", "color", "speed", "rises"];       // What can change only in what ends.

export function layerForm(editor, layer) {
  const form = new LayerForm(editor, layer);
  return [form.drawing(), form.time(), form.place()];
}

class LayerForm {
  constructor(editor, { name, said }) {
    Object.assign(this, { editor, name, said });
    this.flat = this.get("faces") !== "camera";
    this.always = this.get("lasts") === "always";
  }
  get(word) {
    return this.said[word] ?? USUAL[word];
  }
  now(word) {                              // As the text has it now: the form is not made again for each change.
    const { editor } = this;
    return editor.layers()[editor.open].said[word] ?? USUAL[word];
  }
  set(word, value) {
    this.editor.set(word, value);
  }
  again(action) {
    return this.editor.again(action);
  }

  // ---- kinds of field. Each has its words in words/: fx_<word> and fx_<word>Help

  one(word, limits) {
    return field(t(`fx_${word}`), numeric(this.get(word), value => this.set(word, number(value)), limits), t(`fx_${word}Help`));
  }
  several(word, ...controls) {
    return field(t(`fx_${word}`), h("div.with", controls), t(`fx_${word}Help`));
  }
  choice(word, options, chosen = value => this.set(word, value)) {
    const rows = options.map(value => [value, t(`fx_${word}_${value}`)]);
    return field(t(`fx_${word}`), select(this.get(word), rows, this.again(chosen)), t(`fx_${word}Help`));
  }
  // One number, or from one to another.
  span(word, limits = SIZES) {
    const value = this.get(word), [first, last] = span(value), now = () => span(this.now(word));
    const setBoth = (from, to) => this.set(word, between(from, to));
    if (changes(value)) {
      return this.several(word,
        numeric(first, from => setBoth(from, now()[1]), limits), t("to"), numeric(last, to => setBoth(now()[0], to), limits),
        this.stays(() => this.set(word, number(first))));
    }
    const start = word === "from" ? Math.max(first, 0.5) : first, canChange = !this.always || word === "from";
    return this.several(word,
      numeric(first, one => this.set(word, number(one)), limits),
      canChange ? this.canChange(() => setBoth(first, start), t("changesHelp")) : null);
  }
  canChange(action, help) {
    return button(t("changes"), this.again(action), { kind: "soft", title: help });
  }
  stays(action) {
    return button("×", this.again(action), { kind: "close", title: t("doesNotChange") });
  }

  // ---- what is drawn

  drawing() {
    return section(t("fx_drawing"),
      field(t("layerName"), input(this.name, name => this.editor.setName(name))),
      this.picture(),
      this.flat ? null : this.frames(),
      this.choice("light", ["glow", "solid", "shadow"]),
      this.choice("faces", ["camera", "up", "front"], way => {
        this.set("faces", way);
        if (way !== "camera") for (const word of NOT_FLAT) this.set(word, "");
      }),
      this.color(),
      field(t("fx_strength"), h("input", {
        type: "range", min: 0, max: 100, value: this.get("strength"), oninput: event => this.set("strength", event.target.value),
      }), t("fx_strengthHelp")),
      this.span("size"));
  }
  picture() {
    const { picture = "" } = this.said, files = Object.keys(store.mod.pictures), missing = picture && !files.includes(picture);
    const options = [["", t("choose")], ...asOptions(files)];
    if (missing) options.push([picture, `${picture} · ${t("notHere")}`]);
    const upload = async () => {
      const file = await choosePicture();
      if (!file) return;
      this.set("picture", file);
      this.editor.render();
    };
    return this.several("picture",
      select(picture, options, this.again(file => this.set("picture", file))),
      button(t("upload"), upload, { kind: missing || !picture ? "main" : "" }));
  }
  frames() {
    const { columns, rows, pace } = sheet(this.get("frames")), limits = { min: 1, max: 64, step: 1 };
    const write = (a, b, c) => this.set("frames", `${a} x ${b}, ${number(c)} a second`);
    return this.several("frames",
      numeric(columns, value => write(value, rows, pace), { ...limits, title: t("columns") }), "×",
      numeric(rows, value => write(columns, value, pace), { ...limits, title: t("rows") }),
      columns * rows > 1 ? [numeric(pace, value => write(columns, rows, value), { min: 1, max: 30, step: 1 }), t("aSecond")] : null);
  }
  color() {
    const value = this.get("color"), [first, last] = colors(value);
    const box = (color, chosen) => h("input", { type: "color", value: hex(color), oninput: event => chosen(fromHex(event.target.value)) });
    const write = (from, to) => this.set("color", `${from} to ${to}`);
    if (changes(value)) {
      return this.several("color",
        box(first, color => write(color, last.join(" "))), t("to"),
        box(last, color => write(colors(this.now("color"))[0].join(" "), color)),
        this.stays(() => this.set("color", first.join(" "))));
    }
    const darker = first.map(part => Math.round(part / 2)).join(" ");
    return this.several("color",
      box(first, color => this.set("color", color)),
      this.always ? null : this.canChange(() => write(first.join(" "), darker)));
  }

  // ---- when

  time() {
    return section(t("fx_time"),
      this.lasts(),
      this.fades(),
      this.amount(),
      amount(this.get("amount")).stream ? this.during() : null,
      this.one("after", { min: 0, max: 600, step: 0.1 }));
  }
  lasts() {
    const { always } = this, [appears, goes] = fades(this.get("fades"));
    const setAlways = yes => {
      this.set("lasts", yes ? "always" : "1");
      if (!yes) return;
      for (const word of WHILE_ALIVE) if (changes(this.get(word))) this.set(word, this.get(word).split(" to ")[0]);
      if (goes) this.set("fades", `${appears} 0`);
    };
    return fields(t("fx_lasts"), t("fx_lastsHelp"), h("div.with",
      always ? null : numeric(this.get("lasts"), value => this.set("lasts", number(value)), { min: 0.04, max: 600, step: 0.05 }),
      amount(this.get("amount")).stream ? null : check(t("always"), always, this.again(setAlways))));
  }
  fades() {
    const [appears, goes] = fades(this.get("fades")), limits = { min: 0, max: 8, step: 0.05 }, now = () => fades(this.now("fades"));
    return this.several("fades",
      numeric(appears, value => this.set("fades", `${number(value)} ${now()[1]}`), limits),
      this.always ? null : [t("andToGo"), numeric(goes, value => this.set("fades", `${now()[0]} ${number(value)}`), limits)]);
  }
  amount() {
    const { many, stream } = amount(this.get("amount"));
    const write = (value, second) => this.set("amount", second ? `${number(value)} a second` : String(Math.max(1, Math.round(value))));
    const choose = value => {
      const second = value === "second";
      write(second ? Math.max(many, 1) : this.flat ? 1 : many, second);
      if (!second) this.set("during", "");
      else if (this.always) this.set("lasts", "1");
    };
    const limits = stream ? { min: 0.05, max: 3000, step: "any" } : { min: 1, max: 300, step: 1 };
    return this.several("amount",
      numeric(many, value => write(value, stream), limits),
      select(stream ? "second" : "once", [["once", t("atOnce")], ["second", t("aSecond")]], this.again(choose)));
  }
  during() {
    const { during } = this.said;
    return fields(t("fx_during"), t("fx_duringHelp"), h("div.with",
      during ? numeric(during, value => this.set("during", number(value)), { min: 0.04, max: 600, step: 0.1 }) : null,
      check(t("untilStopped"), !during, this.again(yes => this.set("during", yes ? "" : "2")))));
  }

  // ---- where

  place() {
    return section(t("fx_place"),
      this.one("height", { min: -100, max: 100, step: 0.05 }),
      this.turns(),
      this.flat
        ? h("p.quiet", t("flatHelp"))
        : [
          this.span("from"), this.goes(), this.span("speed", SPEEDS), this.span("rises", SPEEDS),
          check(t("fx_stays"), this.get("stays") === "yes", yes => this.set("stays", yes ? "yes" : "no")),
        ]);
  }
  turns() {
    const { angle, random } = turns(this.get("turns")), write = (value, any) => this.set("turns", any ? `${value} random` : value);
    return this.several("turns",
      numeric(angle, value => write(number(value), random), { min: -5000, max: 5000, step: 5 }),
      check(t("anyAngle"), random, yes => write(angle, yes)));
  }
  goes() {
    const { way, strays } = goes(this.get("goes")), ways = Object.keys(WAYS).map(one => [one, t(`fx_goes_${one}`)]);
    return this.several("goes",
      select(way, ways, this.again(value => this.set("goes", value))), t("straying"),
      numeric(strays, value => this.set("goes", `${way} ${number(value)}`), { min: 0, max: 180, step: 1 }), "°");
  }
}
