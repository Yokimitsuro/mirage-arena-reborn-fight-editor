// A new boss or enemy of the mod's: one of the game's under another name, or one that another mod brings.
import { forgetGame } from "../../core/forget.js";
import { bossesOwn, enemiesOwn } from "../../core/names.js";
import { server } from "../../core/server.js";
import { store } from "../../core/store.js";
import { go } from "../../shell/navigation.js";
import { doing } from "../../ui/dialogs.js";
import { asOptions, button, field, fill, h, input, section, select } from "../../ui/elements.js";
import { t } from "../../words/words.js";

const LONGEST_NAME = 40;
// What changes from one to the other: who there are, who can be copied, and what the files of one are called.
const KINDS = {
  boss: {
    there: bossesOwn, copied: () => store.tables.copied, game: "storyBosses", code: "b\\d\\dex\\d\\d", likeThis: "b80ex02",
    title: "newBoss", help: "newBossHelp", rule: "newBossRule", example: "hisNameExample",
  },
  enemy: {
    there: enemiesOwn, copied: () => store.tables.copiedEnemies, game: "enemies", code: "m\\d\\dex\\d\\d", likeThis: "m61ex00",
    title: "newEnemy", help: "newEnemyHelp", rule: "newEnemyRule", example: "itsNameExample",
  },
};

export const newBoss = () => newFighter("boss");
export const newEnemy = () => newFighter("enemy");

function newFighter(kind) {
  const root = h("div.editor"), { there, copied, game, code, likeThis, title, help, rule, example } = KINDS[kind];
  // like: who he is a copy of, or his code if he comes from another mod. source: the folder of his files.
  const made = { name: "", like: copied()[0], source: "", isOther: false };

  const create = () => doing(async () => {
    const name = made.name.trim();
    const { contents } = await server("new", { kind, name, like: made.like.trim(), source: made.source.trim() || null });
    store.take(contents);
    forgetGame();
    go(`${kind} ${there().map(([one]) => one).find(one => one.toLowerCase() === name.toLowerCase()) ?? name}`);
  });
  const setLike = value => {
    Object.assign(made, value === "other" ? { isOther: true, like: "" } : { isOther: false, like: value, source: "" });
    render();
  };
  const chooseSource = async () => {
    const path = await server("ask_folder", { title: t("itsAssets") });
    if (!path) return;
    made.source = path;
    render();
  };

  function fromAnotherMod() {
    const source = input(made.source, value => { made.source = value; }, { placeholder: "C:\\Mods\\...\\assets" });
    const itsCode = input(made.like, value => { made.like = value; }, { pattern: code, placeholder: likeThis });
    return [
      field(t("itsAssets"), h("div.with", source, button(t("choose"), chooseSource)), t("itsAssetsHelp")),
      field(t("itsCode"), itsCode, t("itsCodeHelp", { folder: kind, code: likeThis })),
      h("p.quiet", t("anotherModRule")),
    ];
  }
  function render() {
    const name = input(made.name, value => { made.name = value; }, { placeholder: t(example), maxLength: LONGEST_NAME });
    const options = { [t(game)]: asOptions(copied()), [t("another_")]: [["other", t("fromAnotherMod")]] };
    fill(root, section(t(title),
      h("p", t(help)),
      h("p.quiet", t(rule)),
      field(t("hisName"), name, t("hisNameHelp")),
      field(t("comesFrom"), select(made.isOther ? "other" : made.like, options, setLike)),
      made.isOther ? fromAnotherMod() : null,
      store.start.hasGame ? button(t("create"), create, { kind: "main" }) : h("p.bad", t("needsGame"))));
  }
  render();
  return { element: root };
}
