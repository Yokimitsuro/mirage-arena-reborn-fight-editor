// A new boss of the mod's: one of the story's under another name, or one that another mod brings.
import { forgetGame } from "../../core/forget.js";
import { bossesOwn } from "../../core/names.js";
import { server } from "../../core/server.js";
import { store } from "../../core/store.js";
import { go } from "../../shell/navigation.js";
import { doing } from "../../ui/dialogs.js";
import { asOptions, button, field, fill, h, input, section, select } from "../../ui/elements.js";
import { t } from "../../words/words.js";

const CODE = "b\\d\\dex\\d\\d";
const LONGEST_NAME = 40;

export function newBoss() {
  const root = h("div.editor");
  // like: who he is a copy of, or his code if he comes from another mod. source: the folder of his files.
  const made = { name: "", like: store.tables.copied[0], source: "", isOther: false };

  const create = () => doing(async () => {
    const name = made.name.trim();
    const { contents } = await server("new", { kind: "boss", name, like: made.like.trim(), source: made.source.trim() || null });
    store.take(contents);
    forgetGame();
    go(`boss ${bossesOwn().map(([one]) => one).find(one => one.toLowerCase() === name.toLowerCase()) ?? name}`);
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
    const code = input(made.like, value => { made.like = value; }, { pattern: CODE, placeholder: "b80ex02" });
    return [
      field(t("itsAssets"), h("div.with", source, button(t("choose"), chooseSource)), t("itsAssetsHelp")),
      field(t("itsCode"), code, t("itsCodeHelp")),
      h("p.quiet", t("anotherModRule")),
    ];
  }
  function render() {
    const name = input(made.name, value => { made.name = value; }, { placeholder: t("hisNameExample"), maxLength: LONGEST_NAME });
    const options = { [t("storyBosses")]: asOptions(store.tables.copied), [t("another_")]: [["other", t("fromAnotherMod")]] };
    fill(root, section(t("newBoss"),
      h("p", t("newBossHelp")),
      h("p.quiet", t("newBossRule")),
      field(t("hisName"), name, t("hisNameHelp")),
      field(t("comesFrom"), select(made.isOther ? "other" : made.like, options, setLike)),
      made.isOther ? fromAnotherMod() : null,
      store.start.hasGame ? button(t("create"), create, { kind: "main" }) : h("p.bad", t("needsGame"))));
  }
  render();
  return { element: root };
}
