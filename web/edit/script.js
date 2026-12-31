// How a boss fights. What is only numbers has its controls; the rest is code, with help beside it.
import { language, t } from "../words/words.js";
import { button, field, fill, h, input, numeric, select, tell } from "../ui.js";
import { store } from "../store.js";
import { codeBox } from "./code.js";
import { wrongList } from "./plain.js";
import { mistakes, outline } from "../lua.js";
import { BOSS_WORDS, GROUPS, ME_WORDS } from "../words/moves.js";
import { fighter, movesOf, usersOf } from "../names.js";
import { readMotion } from "../game/motion.js";
import { Orbit, Stage } from "../view/stage.js";
import { reading } from "../text.js";

export function bossOf(name) {            // Whose script it is, by the fights that name it.
  for (const fight of usersOf(name))
    for (const line of store.mod.texts[fight].split("\n").map(line => reading(line)).filter(Boolean))
      if (line.key.startsWith("script ") && line.value === name) return fighter(line.key.slice(7));
  const stem = name.slice(0, -4).replace(/_/g, " ");
  return fighter(stem);
}

const HIS_OWN_WAY = /plays_online\s*=\s*true/;   // A whole script of its author's: none of this is said there.

const known_ = new Map();                   // {name: what was found, and in which text}
export function scriptWrongs(name) {
  const text = store.mod.texts[name], id = `${language()} ${bossOf(name)?.code}`, last = known_.get(name);
  if (last?.text === text && last.id === id) return last.found;
  const found = lookedFor(name, text).map(one => ({ file: name, said: true, ...one }));
  known_.set(name, { text, id, found });
  return found;
}
function lookedFor(name, text) {
  const found = mistakes(text).map(({ line, code, given }) => ({ line, text: t(`lua_${code}`, given) + (given.from && given.from !== line ? ` (${t("openedIn", { line: given.from })})` : "") }));
  if (found.length || HIS_OWN_WAY.test(text)) return found;
  const said = outline(text), who = bossOf(name), known = movesOf(who?.code), moves = [...known.attacks, ...known.answers, ...said.moves];
  for (const { line, name: word, whose } of said.uses)
    if (whose === "me" && !ME_WORDS.has(word) || whose === "boss" && !BOSS_WORDS.includes(word)) found.push({ line, still: true, text: t("noWord", { word: `${whose === "me" ? "me:" : "boss."}${word}` }) });
    else if (whose === "moves" && who && !moves.includes(word)) found.push({ line, still: true, text: t("noMove", { word, moves: moves.join(", ") }) });
  if (who) for (const phase of said.phases) for (const { name: word, line } of phase.moves)
    if (!moves.includes(word)) found.push({ line, still: true, text: t("noMove", { word, moves: moves.join(", ") }) });
  return found;
}

export function scriptEditor(name, given = null) {
  const wrong = h("div.wrongs"), side = h("div.panel"), who = bossOf(name), known = movesOf(who?.code);
  const box = codeBox(name, { lua: true, changed: () => { told(); if (tab === "numbers") later(); } });
  let tab = given?.line || HIS_OWN_WAY.test(store.mod.texts[name]) ? "words" : "numbers", viewer = null, timer;
  const later = () => { clearTimeout(timer); timer = setTimeout(() => { if (!side.contains(document.activeElement)) panel(); }, 500); };

  function told() {
    fill(wrong, wrongList(name, box.goTo));
  }
  const text = () => store.mod.texts[name];
  function change(edits, label = "") {     // [[start, end, what goes there]], each where it is now.
    let now = text();
    for (const [start, end, put] of [...edits].sort((a, b) => b[0] - a[0])) now = now.slice(0, start) + put + now.slice(end);
    store.edit(name, now, label);
    box.take();
    told();
  }

  // ---- his numbers

  function numbers() {
    const said = outline(text()), moves = [...new Set([...said.moves, ...known.attacks, ...known.answers])];
    const value = (key, usual, given_) => {
      const now = said.values[key];
      const put = amount => { const one = outline(text()).values[key]; one ? change([[one.start, one.end, String(amount)]], key) : change([[lineStart(key), lineStart(key), `boss.${key} = ${amount}\n`]], key); };
      return field(t(`boss_${key}`), h("div.with", numeric(now?.value ?? "", put, { ...given_, placeholder: usual }), now ? null : h("span.quiet", t("hisOwn"))), t(`boss_${key}Help`));
    };
    const lineStart = () => { const first = /^(?!\s*--)[^\n]*\S/m.exec(text()); return first ? first.index : text().length; };
    const phase = (one, i) => {
      const total = one.moves.reduce((sum, move) => sum + (move.weight?.value ?? 1), 0) || 1;
      const now = () => outline(text()).phases[i], free = moves.filter(move => !one.moves.some(({ name: own }) => own === move) && /^[A-Za-z_]\w*$/.test(move));
      return h("div.phase", h("div.roundhead", h("h3", one.from.value >= 100 ? t("fromTheStart") : t("fromHealth", { health: one.from.value })), h("span.space"),
        one.from.value < 100 ? numeric(one.from.value, amount => { const { from } = now(); change([[from.start, from.end, String(amount)]], `phase ${i}`); }, { min: 1, max: 99, step: 1, title: t("phaseFrom") }) : null,
        said.phases.length > 1 ? button("×", () => { const own = now(); change([[own.start, own.end, ""]]); panel(); }, { kind: "close", title: t("takeAway") }) : null),
      one.simple ? one.moves.map((move, k) => {
        const share = h("span.count", `${Math.round((move.weight?.value ?? 1) / total * 100)}%`);
        return h("div.weight", h(`span${moves.includes(move.name) ? "" : ".bad"}`, move.name), move.weight ? h("input", { type: "range", min: 0, max: 10, step: 0.5, value: move.weight.value, oninput: event => {
          const { weight } = now().moves[k]; change([[weight.start, weight.end, event.target.value]], `weight ${i} ${k}`);
        }, onchange: panel }) : h("span.quiet", t("inCode")), share,
        button("×", () => { const own = now(), one_ = own.moves[k], next = own.moves[k + 1]; const from = next ? one_.start : k ? own.moves[k - 1].end : one_.start; change([[from, next ? next.start : one_.end, ""]]); panel(); }, { kind: "close", title: t("takeAway"), disabled: one.moves.length < 2 }));
      }) : h("p.quiet", t("phaseInCode")),
      one.simple ? select("", [["", `+ ${t("addMove")}`], ...free.map(move => [move, move])], move => { const own = now(), last = own.moves[own.moves.length - 1]; change([last ? [last.end, last.end, `, ${move} = 1`] : [own.open, own.open, ` ${move} = 1 `]]); panel(); }) : null,
      one.first ? h("p.quiet", t("startsWith", { move: one.first })) : null);
    };
    const newPhase = () => {
      const all = outline(text()).phases, last = all[all.length - 1], first = moves.find(move => /^[A-Za-z_]\w*$/.test(move)) ?? "combo";
      const health = last ? Math.max(5, Math.round(last.from.value / 10) * 5) : 100, at = last?.end ?? text().length;
      change([[at, at, `\nboss.phase(${health}, { ${first} = 1 })${last ? "" : "\n"}`]]);
      panel();
    };
    return [h("p.quiet", t("numbersHelp")), value("health", "2500", { min: 1, max: 1000000, step: 1 }), value("rest", "2", { min: 0, max: 60, step: 0.1 }),
      h("h2", t("whatHeDoes")), said.phases.length ? said.phases.map(phase) : h("p.quiet", t("noPhases")), button(`+ ${t("phase")}`, newPhase)];
  }

  // ---- the words, to put them where the cursor is

  function words() {
    const list = h("div.words"), spanish = language() === "es";
    const show = wanted => fill(list, GROUPS.map(([group, rows]) => {
      const found = rows.filter(row => !wanted || row.join(" ").toLowerCase().includes(wanted.toLowerCase()));
      return found.length ? [h("h3", t(`words_${group}`)), found.map(([put, english, own]) => h("button.wordrow", { type: "button", onclick: () => box.putLine(put), title: t("putIt") }, h("code", put.split("\n")[0] + (put.includes("\n") ? " …" : "")), h("span.quiet", spanish ? own : english)))] : null;
    }));
    show("");
    return [h("p.quiet", t("wordsHelp")), input("", show, { type: "search", placeholder: t("search"), "aria-label": t("search") }), list];
  }

  // ---- what he can do, and his animations seen

  function hisMoves() {
    if (!who) return [h("p.quiet", t("noBossYet"))];
    const chips = (label, names, put) => names.length ? [h("h3", label), h("div.row.wrap", names.map(one => button(one, () => box.put(put(one)), { title: t("putIt") })))] : null;
    const canvas = h("canvas.view", { tabIndex: 0 }), list = h("div.row.wrap.motions"), title = h("span.quiet");
    viewer = store.start.hasGame ? motionViewer(canvas, who, list, title, one => box.put(`"${one}"`)) : null;
    return [h("p.quiet", t("movesHelp", { who: who.name })), chips(t("attacks"), known.attacks, one => one), chips(t("answers"), known.answers, one => one), chips(t("shots"), known.shots, one => `me:shoot("${one}")`),
      chips(t("motions"), known.motions, one => `"${one}"`), viewer ? [h("h3", t("allMotions")), canvas, title, list] : h("p.quiet", t("needsGame"))];
  }

  function panel() {
    viewer?.end();
    viewer = null;
    const top = side.scrollTop;
    fill(side, h("div.tabs", [["numbers", t("hisNumbers")], ["words", t("words")], ["moves", t("hisMoves")]].map(([id, label]) => h(`button${id === tab ? ".on" : ""}`, { type: "button", onclick: () => { tab = id; panel(); } }, label))),
      { numbers, words, moves: hisMoves }[tab]());
    side.scrollTop = top;
  }
  panel();
  told();
  requestAnimationFrame(() => box.goTo(given?.line));
  return { element: h("div.editor.split", h("div.column.whole", box.element, wrong), side), end: () => { clearTimeout(timer); viewer?.end(); }, heard: what => { if (what === "wrong") { told(); box.draw(); } } };
}

// All the animations of a boss, one at a time.
export function motionViewer(canvas, who, list, title, choose) {
  const stage = new Stage(canvas), orbit = new Orbit({ far: 6, to: [0, 1.1, 0] });
  let motion = null, started = 0, going = true, frame = 0;
  orbit.follow(canvas, () => {});
  stage.setFigure("one", who.code).then(({ figure }) => {
    if (!figure) return tell(t("noModel", { who: who.name }), "bad");
    const called = Object.fromEntries(Object.entries(movesOf(who.code).numbers).map(([name, number]) => [number, name])), items = new Map();
    const play = one => {
      motion = readMotion(one);
      started = performance.now();
      title.textContent = `${called[one.name] ?? one.name} · ${t("frames", { number: one.frames })}`;
      for (const [other, item] of items) item.classList.toggle("main", other === one);
    };
    for (const one of figure.motions) items.set(one, button(called[one.name] ? `${one.name} ${called[one.name]}` : one.name, () => play(one), { ondblclick: () => choose(called[one.name] ?? one.name), title: t("doubleToPut") }));
    fill(list, [...items.values()]);
    if (items.size) play(figure.motions[0]);
  });
  const step = now => {
    if (!going) return;
    if (canvas.isConnected) {
      if (motion) { frame = (now - started) / 1000 * motion.rate % motion.frames; stage.pose("one", motion.name, frame); }
      stage.draw(orbit);
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return { end: () => { going = false; stage.painter.gl.getExtension("WEBGL_lose_context")?.loseContext(); } };
}
