// The effects that a wall can show: the author's own and the ones that the mod brings.
import { effectsOwn } from "../../core/files.js";
import { asOptions } from "../../ui/elements.js";
import { t } from "../../words/words.js";

const GOLD_RING = "he00_05 0";

export function effectChoices() {
  return { [t("yours")]: asOptions(effectsOwn()), [t("ofTheMod")]: [[GOLD_RING, t("goldRing")]] };
}
