// Choosing who comes to a round.
import { bossesOwn, enemiesOwn, fighter, fillsRound, goesOnce, roomOf, storyRoomOf } from "../../core/names.js";
import { store } from "../../core/store.js";
import { ask } from "../../ui/dialogs.js";
import { h } from "../../ui/elements.js";
import { figure } from "../../view/thumbs.js";
import { t } from "../../words/words.js";

// The name of who is chosen, or null.
// round: {full: whether only those that are in it already can come,
//         has: name → whether that one is, alone: whether nobody is, home: the room of a boss who is in his}
export function pickFighter(round) {
  const { enemies, arenaBosses, storyBosses, limits } = store.tables;
  const isOfRoom = name => Boolean(roomOf(fighter(name))), isAtHome = name => Boolean(storyRoomOf(fighter(name)));
  return ask(t("whoComes"), close => {
    const card = name => {
      const who = fighter(name), disabled = !canCome(who, round), title = storyRoomOf(who) ?? "";
      return h("button.card", { type: "button", onclick: () => close(name), disabled, title }, figure(who), h("span", name));
    };
    const list = (label, names, note) => names.length
      ? [h("h3", label), note ? h("p.quiet", note) : null, h("div.cards", names.map(card))]
      : null;
    return h("div.scroll",
      round.full ? h("p.quiet", t("kindsFull", { most: limits.kinds })) : null,
      list(t("ownBosses"), bossesOwn().map(([name]) => name)),
      list(t("ownEnemies"), enemiesOwn().map(([name]) => name)),
      list(t("enemies"), Object.keys(enemies)),
      list(t("arenaBosses"), Object.keys(arenaBosses).filter(name => !isOfRoom(name)), t("arenaBossesHelp")),
      list(t("roomBosses"), Object.keys(arenaBosses).filter(isOfRoom), t("roomBossesHelp")),
      list(t("storyBosses"), Object.keys(storyBosses).filter(name => !isAtHome(name)), t("storyBossesHelp")),
      list(t("homeBosses"), Object.keys(storyBosses).filter(isAtHome), t("homeBossesHelp")));
  }, { wide: true });
}

function canCome(who, round) {
  const isThere = Boolean(round.has?.(who.name)), home = storyRoomOf(who);
  if (round.full && !isThere) return false;                             // Another kind does not fit.
  if (!round.alone && fillsRound(who) && !roomOf(who)) return false;    // (One with a room in the Arena takes the fight there.)
  if (isThere && goesOnce(who)) return false;
  return !home || !round.home || home === round.home;
}
