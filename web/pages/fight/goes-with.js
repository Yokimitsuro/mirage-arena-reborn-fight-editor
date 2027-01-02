// What goes with the rounds of a fight: how each one fights, how they come in, and what is seen.
import { fighter, isBoss, isPresented, takesScript } from "../../core/names.js";
import { effectsOwn, filesOf } from "../../core/files.js";
import { server } from "../../core/server.js";
import { store } from "../../core/store.js";
import { effectsOf, setFileOf } from "../../formats/fight.js";
import { newEffect } from "../../shell/create.js";
import { go } from "../../shell/navigation.js";
import { tell } from "../../ui/dialogs.js";
import { asOptions, button, check, field, fields, h, section, select } from "../../ui/elements.js";
import { figure } from "../../view/thumbs.js";
import { t } from "../../words/words.js";
import { bossWithoutScene } from "./advice.js";
import { fightersIn, inRoom, lineAbout, startLast } from "./fighters.js";

export function goesWith(fight, text) {
  return [
    howTheyFight(fight, text),
    howTheyComeIn(fight, text),
    section(t("whatIsSeen"), h("p.quiet", t("whatIsSeenHelp")), effects(fight, text), walls(fight, text)),
  ];
}

function howTheyFight(fight, text) {
  const scripted = fightersIn(text).filter(takesScript);
  if (!scripted.length) return null;
  return section(t("howTheyFight"), h("p.quiet", t("howTheyFightHelp")),
    scripted.map(who => fileRow(fight, text, "script", who, t("hisOwnWay"))));
}

// A scene is for somebody of the last round, and there is only one.
function howTheyComeIn(fight, text) {
  if (inRoom(text)) return section(t("howTheyComeIn"), h("p.quiet", t("roomScene")));
  const last = startLast(text), lacking = bossWithoutScene(text);
  const staged = fightersIn(text).filter(who => last.some(one => one.code === who.code));
  if (!staged.length) return null;
  const withScene = staged.find(who => lineAbout(text, "scene", who));
  const canGoWithout = !withScene && staged.some(isBoss);
  return section(t("howTheyComeIn"), h("p.quiet", t("howTheyComeInHelp")),
    lacking ? h("p.advice", t("bossWithoutScene", { boss: lacking.name })) : null,
    (withScene ? [withScene] : staged).map(who =>
      fileRow(fight, text, "scene", who, isPresented(who) ? t("hisScene") : t("noScene"))),
    canGoWithout
      ? check(t("withoutScene"), text.get("scene") === "no", fight.again(yes => fight.set("scene", yes ? "no" : "")))
      : null);
}

// Somebody, and the file of a kind ("script" or "scene") that they have. usual: what it is without one.
function fileRow(fight, text, kind, who, usual) {
  const line = lineAbout(text, kind, who), files = filesOf(kind === "script" ? ".lua" : ".scene");
  const set = file => {
    fight.change(text => setFileOf(text, kind, who, file, fighter));
    fight.render();
  };
  const make = async () => {
    try {
      const { file, contents } = await server("new", { kind, name: who.name });
      store.take(contents);
      set(file);
      go(file);
    } catch (wrong) {
      tell(wrong.message, "bad");
    }
  };
  return h("div.filerow", figure(who), h("strong", who.name),
    select(line?.value ?? "", [["", usual], ...asOptions(files)], set),
    line ? button(t("open"), () => go(line.value)) : button(t("write"), make, { kind: "main" }));
}

function effects(fight, text) {
  const used = effectsOf(text).map(one => one.toLowerCase()), all = [...new Set([...effectsOwn(), ...used])];
  const toggle = fight.again((name, yes) =>
    fight.set("effects", (yes ? [...used, name] : used.filter(other => other !== name)).join(", ")));
  return fields(t("effects"), t("effectsHelp"), h("div.row.wrap",
    all.map(name => check(name, used.includes(name), yes => toggle(name, yes))),
    button(`+ ${t("newEffect")}`, newEffect),
    all.length ? null : h("span.quiet", t("noEffects"))));
}

function walls(fight, text) {
  const now = text.get("walls");
  return field(t("walls"), h("div.with",
    select(now, [["", t("noWalls")], ...asOptions(filesOf(".walls"))], fight.again(file => fight.set("walls", file))),
    now
      ? button(t("open"), () => go(now))
      : button(t("newOnes"), () => go("new walls", { map: text.get("map"), fight: fight.name }))), t("wallsHelp"));
}
