// What several of these tests need.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const library = fs.readFileSync(path.join(ROOT, "fightkit/Library.lua"), "utf8");
export const near = (one, other) =>
  one.forEach((value, i) => assert.ok(Math.abs(value - other[i]) < 1e-9, `${one} / ${other}`));
