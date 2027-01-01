// What it reads of a script.
import assert from "node:assert/strict";
import { test } from "node:test";
import { mistakes } from "../../web/formats/lua-grammar.js";
import { outline } from "../../web/formats/lua-outline.js";
import { library } from "./parts.mjs";

test("mistakes of a script", () => {
  assert.deepEqual(mistakes(library), []);
  const right = [
    "", "return", "return 1,2;", 'x = a and not b or -c^2 .. "d"', "(f or g)(1)", "for i = 1, 3 do f(i) end",
    "a.b[1]:d{1,2;x=3}.e = function(...) return ... end", "--[[ a\nb ]] x = [==[ ]] ]==]",
  ];
  for (const text of right) assert.deepEqual(mistakes(text), [], text);
  const wrong = [
    ['boss.move("a", function(me)\n me:wait(1)\n', 2], ["x = = 3", 1], ["if a then b() else c() end end", 1], ["me.wait", 1],
    ["f() = 3", 1], ["\nlocal a = \"abc\nx=1", 2], ["boss.phase(100, { a = 1 b = 2 })", 1], ["x = @", 1],
  ];
  for (const [text, line] of wrong) assert.equal(mistakes(text)[0]?.line, line, text);
});

test("the numbers of a script are found where they are", () => {
  const said = outline(`boss.health = 2500
boss.phase(50, { combo = 2, Mine = 1 })
boss.move("Mine", function(me) me:wait(1) end)
`);
  assert.deepEqual(said.moves, ["Mine"]);
  assert.deepEqual(said.phases.map(phase => phase.moves.map(move => move.name)), [["combo", "Mine"]]);
  assert.ok(said.uses.some(use => use.whose === "me" && use.name === "wait" && use.line === 3));
});
