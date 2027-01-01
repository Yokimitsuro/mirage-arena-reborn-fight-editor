// What it says is in both languages, and the help has what there is.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { mistakes } from "../../web/formats/lua-grammar.js";
import { en } from "../../web/words/en.js";
import { es } from "../../web/words/es.js";
import { GROUPS, ME_WORDS } from "../../web/words/moves.js";
import { ROOT, library } from "./parts.mjs";

// All the code of the page but its words.
function code(folder = path.join(ROOT, "web")) {
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap(one => {
    const file = path.join(folder, one.name);
    if (one.isDirectory()) return one.name === "words" ? [] : code(file);
    return one.name.endsWith(".js") ? [fs.readFileSync(file, "utf8")] : [];
  });
}

test("everything it says is in both languages", () => {
  const all = code().join("\n"), used = new Set([...all.matchAll(/\bt\(\s*"([^"]+)"/g)].map(found => found[1]));
  for (const [, choice] of all.matchAll(/\bt\(([^()]*\?[^()]*)/g)) {
    for (const [, word] of choice.matchAll(/[?:]\s*"(\w+)"/g)) used.add(word);
  }
  assert.deepEqual([...used].filter(key => !(key in en) || !(key in es)), []);
  assert.deepEqual(Object.keys(en).sort(), Object.keys(es).sort());
  const gaps = text => [...new Set(String(text).match(/\{\w+\}/g) ?? [])].sort();
  for (const key of Object.keys(en)) assert.deepEqual(gaps(es[key]), gaps(en[key]), key);
});

test("the help has what a script can ask for, and nothing else", () => {
  const there = new Set([...library.matchAll(/^function Me:([a-z]\w*)/gm)].map(found => found[1]));
  assert.deepEqual([...ME_WORDS].filter(word => !there.has(word)), []);
  assert.deepEqual([...there].filter(word => !ME_WORDS.has(word)), []);
  for (const [put] of GROUPS.flatMap(([, rows]) => rows)) assert.deepEqual(mistakes(`${put.trim()}\n`), [], put);
});
