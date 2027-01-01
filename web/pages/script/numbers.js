// The numbers of a boss's script, with their controls: his health, and how often he does each
// thing in each phase. They are changed in the code itself, where they are.
import { button, field, h, numeric, select } from "../../ui/elements.js";
import { t } from "../../words/words.js";

const IS_NAME = /^[A-Za-z_]\w*$/;
const FIRST_CODE = /^(?!\s*--)[^\n]*\S/m;
const WHOLE = 100, LEAST_PHASE = 5;        // Of his health.

export function drawNumbers(editor) {
  const said = editor.outline(), { attacks, answers } = editor.known, moves = [...new Set([...said.moves, ...attacks, ...answers])];
  return [
    h("p.quiet", t("numbersHelp")),
    value(editor, said, "health", "2500", { min: 1, max: 1000000, step: 1 }),
    value(editor, said, "rest", "2", { min: 0, max: 60, step: 0.1 }),
    h("h2", t("whatHeDoes")),
    said.phases.length ? said.phases.map((_, i) => phase(editor, said, i, moves)) : h("p.quiet", t("noPhases")),
    button(`+ ${t("phase")}`, () => newPhase(editor, moves)),
  ];
}

// boss.health = 2500. usual: what it is more or less if it is not said.
function value(editor, said, key, usual, limits) {
  const now = said.values[key];
  const put = amount => {
    const { start, end } = editor.outline().values[key] ?? {};
    if (start !== undefined) return editor.change([[start, end, String(amount)]], key);
    const first = FIRST_CODE.exec(editor.text())?.index ?? editor.text().length;
    return editor.change([[first, first, `boss.${key} = ${amount}\n`]], key);
  };
  return field(t(`boss_${key}`), h("div.with",
    numeric(now?.value ?? "", put, { ...limits, placeholder: usual }),
    now ? null : h("span.quiet", t("hisOwn"))), t(`boss_${key}Help`));
}

// boss.phase(50, { combo = 2, throw = 1 })
function phase(editor, { phases }, i, moves) {
  const one = phases[i], now = () => editor.outline().phases[i];
  const changed = (...edit) => {
    editor.change([edit]);
    editor.panel();
  };
  const setHealth = health => {
    const { from } = now();
    editor.change([[from.start, from.end, String(health)]], `phase ${i}`);
  };
  const remove = () => {
    const { start, end } = now();
    changed(start, end, "");
  };
  const add = move => {
    const own = now(), last = own.moves[own.moves.length - 1];
    if (last) changed(last.end, last.end, `, ${move} = 1`);
    else changed(own.open, own.open, ` ${move} = 1 `);
  };
  const isStart = one.from.value >= WHOLE, free = moves.filter(move => IS_NAME.test(move) && !one.moves.some(({ name }) => name === move));
  return h("div.phase",
    h("div.roundhead",
      h("h3", isStart ? t("fromTheStart") : t("fromHealth", { health: one.from.value })), h("span.space"),
      isStart ? null : numeric(one.from.value, setHealth, { min: 1, max: 99, step: 1, title: t("phaseFrom") }),
      phases.length > 1 ? button("×", remove, { kind: "close", title: t("takeAway") }) : null),
    one.simple
      ? [
        one.moves.map((_, k) => weight(editor, one, i, k, moves)),
        select("", [["", `+ ${t("addMove")}`], ...free.map(move => [move, move])], add),
      ]
      : h("p.quiet", t("phaseInCode")),
    one.first ? h("p.quiet", t("startsWith", { move: one.first })) : null);
}

// How often he does something, for what the others have.
function weight(editor, { moves: all }, i, k, moves) {
  const { name, weight } = all[k], now = () => editor.outline().phases[i].moves, amount = move => move.weight?.value ?? 1;
  const total = all.reduce((sum, move) => sum + amount(move), 0) || 1;
  const set = ({ target }) => {
    const { start, end } = now()[k].weight;
    editor.change([[start, end, target.value]], `weight ${i} ${k}`);
  };
  const remove = () => {                   // With the comma that it has after it or, if it is the last, before.
    const own = now(), next = own[k + 1], start = next || !k ? own[k].start : own[k - 1].end;
    editor.change([[start, next ? next.start : own[k].end, ""]]);
    editor.panel();
  };
  return h("div.weight",
    h(`span${moves.includes(name) ? "" : ".bad"}`, name),
    weight
      ? h("input", { type: "range", min: 0, max: 10, step: 0.5, value: weight.value, oninput: set, onchange: () => editor.panel() })
      : h("span.quiet", t("inCode")),
    h("span.count", `${Math.round(amount(all[k]) / total * 100)}%`),
    button("×", remove, { kind: "close", title: t("takeAway"), disabled: all.length < 2 }));
}

function newPhase(editor, moves) {         // At half of what the last one has.
  const { phases } = editor.outline(), last = phases[phases.length - 1], first = moves.find(move => IS_NAME.test(move)) ?? "combo";
  const health = last ? Math.max(LEAST_PHASE, Math.round(last.from.value / 10) * 5) : WHOLE, at = last?.end ?? editor.text().length;
  editor.change([[at, at, `\nboss.phase(${health}, { ${first} = 1 })${last ? "" : "\n"}`]]);
  editor.panel();
}
