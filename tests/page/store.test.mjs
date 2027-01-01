// What is open, and when it counts as saved. The server is one made here.
import assert from "node:assert/strict";
import { test } from "node:test";
import { store } from "../../web/core/store.js";

const asked = [];                          // [what, its answer(ok, said)]
globalThis.fetch = path => new Promise(done => {
  asked.push([path, (ok, said) => done({ ok, status: 409, json: async () => said })]);
});
const answer = async (ok, said) => {
  asked.shift()[1](ok, said);
  await new Promise(setImmediate);
};

test("a change is saved when the server says so, and not before", async () => {
  store.openMod({ texts: { "one.txt": "name: One\n" } });
  await answer(true, []);
  store.edit("one.txt", "name: Two\n");
  assert.equal(store.saved(), false);
  const saving = store.save();
  assert.deepEqual([store.saved(), asked[0][0]], [false, "/do/save"]);
  await answer(true, [{ file: "one.txt", line: 1, text: "wrong" }]);
  await saving;
  assert.deepEqual([store.saved(), store.wrong.length], [true, 1]);
});

test("what could not be saved is tried again with the next one", async () => {
  store.edit("one.txt", "name: Three\n");
  const saving = store.save();
  await answer(false, { wrong: "the disk is full" });
  await saving;
  assert.deepEqual([store.saved(), store.failed], [false, "the disk is full"]);
  const again = store.save();
  await answer(true, []);
  await again;
  assert.deepEqual([store.saved(), store.failed], [true, ""]);
});

test("changes of the same thing that come together go back together", () => {
  store.forgetChanges();
  const before = store.mod.texts["one.txt"];
  for (const text of ["name: F\n", "name: Fo\n"]) store.edit("one.txt", text, "name");
  store.edit("one.txt", "name: Fo\nlevel: 3\n");
  store.undo();
  assert.equal(store.mod.texts["one.txt"], "name: Fo\n");
  store.undo();
  assert.equal(store.mod.texts["one.txt"], before);
  store.redo();
  assert.equal(store.mod.texts["one.txt"], "name: Fo\n");
  clearTimeout(store.timer);
});
