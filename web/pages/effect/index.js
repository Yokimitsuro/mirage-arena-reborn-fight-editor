// An effect, layer by layer, with what it looks like beside it.
import { documentOf } from "../../core/document.js";
import {
  MOST_LAYERS, USUAL, addLayer, colors, copyOf, readLayers, removeLayer, setName, setWord, swapWithNext,
} from "../../formats/effect.js";
import { button, fill, h, section } from "../../ui/elements.js";
import { t } from "../../words/words.js";
import { hex } from "./color.js";
import { layerForm } from "./form.js";
import { Preview } from "./preview.js";

export function effectEditor(name) {
  const editor = new EffectEditor(name);
  editor.render();
  return {
    element: editor.element,
    again: () => editor.render(),
    heard: what => {
      if (what !== "files") return;
      editor.preview.effects.forget();
      editor.render();
    },
    end: () => editor.preview.end(),
  };
}

class EffectEditor {
  constructor(name) {
    this.document = documentOf(name);
    this.open = 0;                         // The layer that is seen.
    this.side = h("div.panel");
    this.preview = new Preview(() => this.layers());
    this.element = h("div.editor.split", this.preview.element, this.side);
  }
  layers() {
    return readLayers(this.document.read());
  }

  // ---- changing it

  // An action that changes what the page has, and not only the text.
  again(action) {
    return (...given) => {
      action(...given);
      this.render();
    };
  }
  set(word, value, label = `${this.open} ${word}`) {
    this.document.change(text => setWord(text, this.open, word, value), label);
  }
  setName(name) {
    this.document.change(text => setName(text, this.open, name), `${this.open} name`);
  }
  add(lines) {
    this.document.change(text => addLayer(text, lines));
    this.open = this.layers().length - 1;
    this.render();
  }
  move(way) {
    this.document.change(text => swapWithNext(text, way < 0 ? this.open - 1 : this.open));
    this.open += way;
    this.render();
  }

  // ---- the panel

  render() {
    const layers = this.layers(), { side } = this, top = side.scrollTop;
    this.open = Math.max(0, Math.min(this.open, layers.length - 1));
    const layer = layers[this.open];
    fill(side,
      section(t("layers"),
        h("p.quiet", t("layersHelp")),
        h("div.layers", layers.map((one, i) => this.layerButton(one, i))),
        this.tools(layers)),
      layer ? layerForm(this, layer) : null);
    side.scrollTop = top;
  }
  layerButton({ name, said }, i) {
    const color = { background: hex(colors(said.color ?? USUAL.color)[0]) };
    const onclick = this.again(() => { this.open = i; });
    return h(`button.layer${i === this.open ? ".on" : ""}`, { type: "button", onclick },
      h("i", { style: color }), name || t("layer"), h("span.quiet", said.picture ?? ""));
  }
  tools(layers) {
    const full = layers.length >= MOST_LAYERS, picture = layers[this.open]?.said.picture ?? "picture.png";
    const name = `${t("layer").toLowerCase()} ${layers.length + 1}`;
    const newOne = [`layer: ${name}`, `picture: ${picture}`, "size: 1 to 2", "lasts: 1", "fades: 0.1 0.5"];
    const remove = this.again(() => this.document.change(text => removeLayer(text, this.open)));
    return h("div.row.wrap",
      button(`+ ${t("layer")}`, () => this.add(newOne), { disabled: full }),
      button(t("copy"), () => this.add(copyOf(this.document.read(), this.open)), { disabled: !layers.length || full }),
      button("↑", () => this.move(-1), { disabled: !this.open, title: t("up") }),
      button("↓", () => this.move(1), { disabled: this.open >= layers.length - 1, title: t("down") }),
      button(t("takeAway"), remove, { disabled: layers.length < 2, kind: "soft" }));
  }
}
