// What several of these tests need.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const kit = file => fs.readFileSync(path.join(ROOT, "fightkit", file), "utf8");
export const library = kit("Library.lua").replace(/^--@part (\S+)$/gm, (_, part) => kit(`lua/${part}.lua`));
export const near = (one, other) =>
  one.forEach((value, i) => assert.ok(Math.abs(value - other[i]) < 1e-9, `${one} / ${other}`));
