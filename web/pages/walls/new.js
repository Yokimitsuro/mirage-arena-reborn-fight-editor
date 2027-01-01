// Some new walls: those of a map that stop who plays and are not seen, to start from.
import { effectsOwn } from "../../core/files.js";
import { mapNames } from "../../core/names.js";
import { server } from "../../core/server.js";
import { store } from "../../core/store.js";
import { addEffects, effectsOf } from "../../formats/fight.js";
import { Text } from "../../formats/text.js";
import { go } from "../../shell/navigation.js";
import { doing } from "../../ui/dialogs.js";
import { asOptions, button, field, h, section, select } from "../../ui/elements.js";
import { t } from "../../words/words.js";
import { effectChoices } from "./effects.js";

// given: {map, fight}: the fight that asks for them, which will have them.
export function newWalls(given) {
  const choices = effectChoices(), [[first]] = Object.values(choices).flat();
  const made = { map: given?.map || "Arena", effect: first };
  const maps = asOptions(mapNames());
  const create = () => doing(async () => {
    const file = `${made.map.trim().toLowerCase().replace(/\s+/g, "_")}.walls`;
    if (store.start.hasGame) store.take((await server("new", { kind: "walls", name: made.map, effect: made.effect })).contents);
    else if (!(file in store.mod.texts)) store.edit(file, `effect: ${made.effect}\nlasts: 1\n`);
    if (given?.fight) giveTo(given.fight, file, made.effect);
    go(file);
  });
  return {
    element: h("div.editor", section(t("newWalls"),
      h("p", t("newWallsHelp")),
      field(t("map"), select(made.map, maps, one => { made.map = one; })),
      field(t("effect"), select(made.effect, choices, one => { made.effect = one; }), t("wallsEffectHelp")),
      button(t("create"), create, { kind: "main" }))),
  };
}

function giveTo(fight, file, effect) {
  const text = new Text(store.mod.texts[fight]), [own] = effect.split(" ");
  text.set("walls", file, ["effects", "level", "map"]);
  if (effectsOwn().includes(own) && !effectsOf(text).includes(own)) addEffects(text, [own]);
  store.edit(fight, text.toString());
}
