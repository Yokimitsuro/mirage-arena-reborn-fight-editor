// Bosses of the mod's own: one of the story's under another name, or one that another mod brings.
import { t } from "../words/words.js";
import { button, field, fill, h, input, section, select } from "../ui.js";
import { server, store } from "../store.js";
import { bossesOwn, filesOf, movesOf } from "../names.js";
import { figure, forgetThumbs } from "../thumb.js";
import { forgetFiles } from "../game/load.js";
import { motionViewer } from "./script.js";
import { doing, go } from "../app.js";

const CODE = "b\\d\\dex\\d\\d";

export function newBoss() {
  const made = { name: "", like: store.tables.copied[0], source: "", script: true }, root = h("div.editor");
  const create = () => doing(async () => {
    const { contents } = await server("new", { kind: "boss", name: made.name.trim(), like: made.like.trim(), source: made.source.trim() || null });
    store.take(contents);
    forgetFiles(); forgetThumbs();
    go(`boss ${bossesOwn().map(([name]) => name).find(name => name.toLowerCase() === made.name.trim().toLowerCase()) ?? made.name.trim()}`);
  });
  function render() {
    const other = made.source !== "" || made.other;
    fill(root, section(t("newBoss"), h("p", t("newBossHelp")), h("p.quiet", t("newBossRule")),
      field(t("hisName"), input(made.name, value => { made.name = value; }, { placeholder: t("hisNameExample"), maxLength: 40 }), t("hisNameHelp")),
      field(t("comesFrom"), select(other ? "other" : made.like, { [t("storyBosses")]: store.tables.copied.map(one => [one, one]), [t("another_")]: [["other", t("fromAnotherMod")]] }, value => {
        Object.assign(made, value === "other" ? { other: true, like: "" } : { other: false, like: value, source: "" });
        render();
      })),
      other ? [field(t("itsAssets"), h("div.with", input(made.source, value => { made.source = value; }, { placeholder: "C:\\Mods\\...\\assets" }), button(t("choose"), async () => { const path = await server("ask_folder", { title: t("itsAssets") }); if (path) { made.source = path; render(); } })), t("itsAssetsHelp")),
        field(t("itsCode"), input(made.like, value => { made.like = value; }, { pattern: CODE, placeholder: "b80ex02" }), t("itsCodeHelp")), h("p.quiet", t("anotherModRule"))] : null,
      store.start.hasGame ? button(t("create"), create, { kind: "main" }) : h("p.bad", t("needsGame"))));
  }
  render();
  return { element: root };
}

export function ownBoss(name) {
  const code = store.mod.bosses[name], known = movesOf(code), canvas = h("canvas.view", { tabIndex: 0 }), list = h("div.row.wrap.motions"), title = h("span.quiet");
  const fights = filesOf(".txt").filter(file => new RegExp(`^\\s*round\\s*:.*\\b(${name}|${code})\\b`, "im").test(store.mod.texts[file]));
  const viewer = store.start.hasGame ? motionViewer(canvas, { name, code }, list, title, one => navigator.clipboard?.writeText(`"${one}"`)) : null;
  const script = filesOf(".lua").find(file => file.slice(0, -4).replace(/_/g, " ").toLowerCase() === name.toLowerCase());
  return { element: h("div.editor.split", h("div.column.whole", h("h1", name), canvas, title, list), h("div.panel", section(t("ownBoss"), h("div.row.who", figure({ name, code }), h("div", h("b", name), h("p.quiet", code))),
    h("p", fights.length ? `${t("usedBy")} ${fights.map(file => file.slice(0, -4)).join(", ")}` : t("bossNotUsed")),
    known.attacks.length ? h("p.quiet", `${t("attacks")}: ${known.attacks.join(", ")}`) : null,
    h("div.row.wrap", script ? button(t("howHeFights"), () => go(script)) : button(t("writeScript"), () => doing(async () => { const { file, contents } = await server("new", { kind: "script", name }); store.take(contents); go(file); })), ),
    h("p.quiet", t("ownBossFiles", { code }))))), end: () => viewer?.end() };
}
