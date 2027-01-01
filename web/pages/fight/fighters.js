// Who is in a fight, and choosing who comes.
import { bossesOwn, fighter, fillsRound, mapNamed, roomOf } from "../../core/names.js";
import { store } from "../../core/store.js";
import { everybodyIn, lineOf, roundsOf } from "../../formats/fight.js";
import { ask } from "../../ui/dialogs.js";
import { h } from "../../ui/elements.js";
import { figure } from "../../view/thumbs.js";
import { t } from "../../words/words.js";

// one: {name, count}, of a round.
export const fighterOf = one => fighter(one.name);

// Each one once: {name, code, kind, said: how the text calls them}.
export function fightersIn(text) {
  const found = new Map();
  for (const one of roundsOf(text).flatMap(everybodyIn)) {
    const who = fighterOf(one);
    if (who) found.set(who.code, { ...who, said: one.name });
  }
  return [...found.values()];
}

// The line of a kind ("script" or "scene") that is about somebody.
export const lineAbout = (text, kind, who) => lineOf(text, kind, who, fighter);

// Whether its map is the one of a boss who fights in no other.
export function inRoom(text) {
  return Object.values(store.tables.rooms).includes(mapNamed(text.get("map"))?.number);
}

// The name of who is chosen, or null.
// room: {full: whether only those that are in the round already can come,
//        has: name → whether that one is, alone: whether nobody is}
export function pickFighter(room) {
  const { enemies, arenaBosses, storyBosses, limits } = store.tables;
  const cannot = (name, who) => room.full && !room.has(name) || !room.alone && fillsRound(who) && !roomOf(who);
  const isOfRoom = name => Boolean(roomOf(fighter(name)));
  return ask(t("whoComes"), close => {
    const card = name => {
      const who = fighter(name);
      return h("button.card", { type: "button", onclick: () => close(name), disabled: cannot(name, who) }, figure(who), h("span", name));
    };
    const list = (label, names, note) => names.length
      ? [h("h3", label), note ? h("p.quiet", note) : null, h("div.cards", names.map(card))]
      : null;
    return h("div.scroll",
      room.full ? h("p.quiet", t("kindsFull", { most: limits.kinds })) : null,
      list(t("ownBosses"), bossesOwn().map(([name]) => name)),
      list(t("enemies"), Object.keys(enemies)),
      list(t("arenaBosses"), Object.keys(arenaBosses).filter(name => !isOfRoom(name)), t("arenaBossesHelp")),
      list(t("roomBosses"), Object.keys(arenaBosses).filter(isOfRoom), t("roomBossesHelp")),
      list(t("storyBosses"), Object.keys(storyBosses), t("storyBossesHelp")));
  }, { wide: true });
}
