// The panel of some walls: what they show, all of them at once, and the one that is chosen.
import { mapNames } from "../../core/names.js";
import { readWalls, writeWall } from "../../formats/walls.js";
import { asOptions, button, field, fill, h, numeric, section, select } from "../../ui/elements.js";
import { t } from "../../words/words.js";
import { effectChoices } from "./effects.js";

const USUAL_HEIGHT = [0, 4];               // Metres.

export function drawPanel(editor) {
  const names = mapNames(), wall = editor.theChosen();
  fill(editor.side,
    field(t("onMap"), select(editor.map?.name ?? "", asOptions(names), name => editor.setMap(name))),
    whatIsSeen(editor),
    allOfThem(editor),
    wall ? theChosen(editor, wall) : null,
    editor.fight ? null : h("p.quiet", t("wallsNoFight")));
}

function whatIsSeen(editor) {
  const text = editor.document.read(), effect = text.get("effect"), choices = effectChoices();
  const isKnown = Object.values(choices).flat().some(([one]) => one === effect);
  if (effect && !isKnown) choices[t("yours")].push([effect, effect]);
  const setLasts = value => editor.change(text => text.set("lasts", String(value), ["effect"]), "lasts");
  return section(t("whatIsSeen"),
    field(t("effect"), select(effect, choices, one => editor.change(text => text.set("effect", one)))),
    field(t("lasts"), numeric(text.get("lasts", "1"), setLasts, { min: 0.1, max: 60, step: 0.05 }), t("lastsHelp")));
}

function allOfThem(editor) {
  const { walls } = editor.shape, out = one => !editor.isIn(one);
  const none = () => {
    editor.toggle(walls.filter(one => editor.isIn(one)));
    editor.chosen = null;
    editor.panel();
  };
  return section(t("walls"),
    h("p", t("wallsCount", { number: editor.inText().length })),
    h("div.row.wrap",
      button(t("allUnseen"), () => editor.toggle(walls.filter(one => !one.seen && out(one))), { disabled: walls.every(one => one.seen) }),
      button(t("allWalls"), () => editor.toggle(walls.filter(out)), { disabled: !walls.length }),
      button(t("noneOfThem"), none)),
    h("p.quiet", t("wallsHelpLong")));
}

function theChosen(editor, wall) {
  const change = (action, label) => editor.change(text => {
    const one = readWalls(text).find(({ at }) => at === editor.chosen);
    action(one);
    text.lines[editor.chosen] = writeWall(one);
  }, label);
  // where: a place of the wall, and which of its numbers.
  const coordinate = (label, where, i) =>
    field(label, numeric(wall[where][i], value => change(one => { one[where][i] = value; }, label), { step: 0.1 }));
  const one = (label, word, given) =>
    field(label, numeric(wall[word], value => change(now => { now[word] = value; }, label), { step: 0.1, ...given }));
  const limitHeight = () => {
    change(now => { [now.low, now.high] = USUAL_HEIGHT; });
    editor.panel();
  };
  const remove = () => {
    editor.change(text => text.remove(editor.chosen));
    editor.chosen = null;
    editor.panel();
  };
  const shape = wall.from
    ? [coordinate("x", "from", 0), coordinate("z", "from", 1), coordinate(`x ${t("to")}`, "to", 0), coordinate(`z ${t("to")}`, "to", 1)]
    : [coordinate("x", "middle", 0), coordinate("z", "middle", 1), one(t("radius"), "radius", { min: 1 })];
  return section(t(wall.from ? "thisWall" : "thisCircle"),
    h("div.columns", shape),
    wall.low === null
      ? button(t("onlyBetween"), limitHeight)
      : h("div.columns", one(t("fromHeight"), "low"), one(t("toHeight"), "high")),
    button(t("takeAway"), remove, { kind: "soft" }));
}
