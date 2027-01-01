// What is wrong with a script, before the game says it: its Lua, and words that nobody has.
import { movesOf } from "../../core/names.js";
import { store } from "../../core/store.js";
import { mistakes } from "../../formats/lua-grammar.js";
import { outline } from "../../formats/lua-outline.js";
import { BOSS_WORDS, ME_WORDS } from "../../words/moves.js";
import { language, t } from "../../words/words.js";
import { bossOf, isHisOwnWay } from "./whose.js";

const known = new Map();                   // {name: what was found, and in which text}

// [{file, line, text, said, still}], as store.js has them.
export function scriptWrongs(name) {
  const text = store.mod.texts[name], who = bossOf(name), id = `${language()} ${who?.code}`, last = known.get(name);
  if (last?.text === text && last.id === id) return last.found;
  const found = lookIn(text, who).map(one => ({ file: name, said: true, ...one }));
  known.set(name, { text, id, found });
  return found;
}

function lookIn(text, who) {
  const wrong = mistakes(text).map(inWords);
  return wrong.length || isHisOwnWay(text) ? wrong : unknownWords(text, who);
}

function inWords({ line, code, given }) {
  const from = given.from && given.from !== line ? ` (${t("openedIn", { line: given.from })})` : "";
  return { line, text: t(`lua_${code}`, given) + from };
}

function unknownWords(text, who) {         // Advice: the author may have them in another way.
  const { uses, phases, moves: own } = outline(text), { attacks, answers } = movesOf(who?.code);
  const moves = [...attacks, ...answers, ...own], found = [];
  const noWord = (line, word) => found.push({ line, still: true, text: t("noWord", { word }) });
  const checkMove = (line, word) => {
    if (who && !moves.includes(word)) found.push({ line, still: true, text: t("noMove", { word, moves: moves.join(", ") }) });
  };
  for (const { line, name, whose } of uses) {
    if (whose === "me" && !ME_WORDS.has(name)) noWord(line, `me:${name}`);
    else if (whose === "boss" && !BOSS_WORDS.includes(name)) noWord(line, `boss.${name}`);
    else if (whose === "moves") checkMove(line, name);
  }
  for (const { line, name } of phases.flatMap(phase => phase.moves)) checkMove(line, name);
  return found;
}
