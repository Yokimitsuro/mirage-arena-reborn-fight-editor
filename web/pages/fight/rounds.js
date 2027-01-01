// The rounds of a fight, each with its groups: one comes when the one before has fallen.
import { fighter, fillsRound, isBoss, mapNamed, roomOf } from "../../core/names.js";
import { store } from "../../core/store.js";
import { addRound, everybodyIn, moveRound, removeLines, roundsOf, setRound, setWord } from "../../formats/fight.js";
import { plain, writeRound } from "../../formats/text.js";
import { confirmed } from "../../ui/dialogs.js";
import { button, h, section } from "../../ui/elements.js";
import { figure } from "../../view/thumbs.js";
import { t } from "../../words/words.js";
import { fighterOf, inRoom, pickFighter } from "./fighters.js";

const totalOf = group => group.reduce((sum, one) => sum + one.count, 0);

export function roundsSection(fight, text) {
  const { rounds: most, groups, together } = store.tables.limits, rounds = roundsOf(text);
  const canHaveMore = rounds.length < most && !(inRoom(text) && rounds.length);
  return section(t("rounds"),
    h("p.quiet", t("roundsHelp", { rounds: most, groups, together })),
    rounds.map((round, index) => roundCard(fight, round, index, rounds.length)),
    canHaveMore ? button(`+ ${t("round")}`, () => newRound(fight), { kind: "main" }) : null);
}

async function newRound(fight) {
  const chosen = await pickFighter({ full: false, alone: true });
  if (!chosen) return;
  if (roomOf(fighter(chosen))) {
    await toRoom(fight, chosen);
  } else {
    fight.change(text => addRound(text, chosen));
    fight.render();
  }
}

// A boss who only fights in his room: the fight becomes that, with nothing else, if they agree.
async function toRoom(fight, boss) {
  const { code } = fighter(boss), room = roomOf(fighter(boss)), text = fight.read(), map = mapNamed(text.get("map"));
  const others = roundsOf(text).flatMap(everybodyIn).some(one => fighterOf(one)?.code !== code);
  const elsewhere = map && map.number !== mapNamed(room).number;
  if ((others || elsewhere) && !await confirmed(boss, t("toRoom", { boss, map: room }), t("goAhead"))) return;
  fight.change(text => {
    removeLines(text, ({ key }) => key === "round" || key === "scene" || key.startsWith("scene "));
    setWord(text, "map", room);
    text.insert(text.last(), `round: ${boss}`);
  });
  fight.render();
}

function roundCard(fight, { groups }, index, all) {
  const { limits } = store.tables;
  const kinds = new Set(groups.flat().map(one => plain(one.name)));
  const filled = groups.flat().some(one => fillsRound(fighterOf(one)));       // By one who has to be alone.
  const copied = () => groups.map(group => group.map(one => ({ ...one })));
  const write = now => {
    fight.change(text => setRound(text, index, now));
    fight.render();
  };
  const changed = action => () => {
    const now = copied();
    action(now);
    write(now);
  };
  const byText = action => fight.again(() => fight.change(action));

  async function add(at) {
    const chosen = await pickFighter({ full: kinds.size >= limits.kinds, has: name => kinds.has(plain(name)), alone: !kinds.size });
    if (!chosen) return;
    if (roomOf(fighter(chosen))) return void await toRoom(fight, chosen);
    const now = copied(), group = now[at] ??= [], same = group.find(one => plain(one.name) === plain(chosen));
    if (same) same.count++;
    else group.push({ name: chosen, count: 1 });
    write(now);
  }

  function enemyRow(one, g, i) {
    const who = fighterOf(one), full = filled || totalOf(groups[g]) >= limits.together;
    const why = filled ? t("fillsRound") : full ? t("groupFull", { most: limits.together }) : t("more");
    const fewer = changed(now => { if (--now[g][i].count < 1) now[g].splice(i, 1); });
    const more = changed(now => { now[g][i].count++; });
    return h(`div.enemy${who ? "" : ".bad"}${isBoss(who) ? ".boss" : ""}`, figure(who), h("span.who", one.name),
      h("span.steps",
        button("−", fewer, { title: t("fewer") }), h("b", `×${one.count}`), button("+", more, { disabled: full, title: why })),
      button("×", changed(now => now[g].splice(i, 1)), { kind: "close", title: t("takeAway") }));
  }
  function groupCard(group, g) {
    return h("div.group",
      h("div.grouphead", g ? t("thenComes") : t("comesFirst"), h("span.count", `${totalOf(group)}/${limits.together}`)),
      group.map((one, i) => enemyRow(one, g, i)),
      filled
        ? h("p.quiet", t("fillsRound"))
        : button(`+ ${t("enemy")}`, () => add(g), { disabled: totalOf(group) >= limits.together, kind: "soft" }));
  }

  const isLast = index === all - 1, isFull = all >= limits.rounds || inRoom(fight.read());
  const canHaveMore = groups.length < limits.groups && !filled;
  return h("div.round",
    h("div.roundhead",
      h("h3", t("roundNumber", { number: index + 1 })), isLast ? h("span.badge", t("lastRound")) : null, h("span.space"),
      button("↑", byText(text => moveRound(text, index, -1)), { disabled: !index, title: t("up") }),
      button("↓", byText(text => moveRound(text, index, 1)), { disabled: isLast, title: t("down") }),
      button(t("copy"), byText(text => addRound(text, writeRound(groups), index)), { disabled: isFull }),
      button(t("takeAway"), () => write([]), { kind: "soft" })),
    h("div.groups", groups.map(groupCard),
      canHaveMore ? button(`+ ${t("group")}`, () => add(groups.length), { kind: "soft", title: t("groupHelp") }) : null));
}
