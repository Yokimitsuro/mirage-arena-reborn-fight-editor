// A boss or an enemy of the mod's own, as they are: where they fight, how, and all that they can do.
import { filesOf, stemOf } from "../../core/files.js";
import { movesOf } from "../../core/names.js";
import { server } from "../../core/server.js";
import { store } from "../../core/store.js";
import { go } from "../../shell/navigation.js";
import { doing } from "../../ui/dialogs.js";
import { button, h, section } from "../../ui/elements.js";
import { figure } from "../../view/thumbs.js";
import { t } from "../../words/words.js";
import { motionViewer } from "../motions.js";

export const ownBoss = name => ownFighter("boss", name, store.mod.bosses[name]);
export const ownEnemy = name => ownFighter("enemy", name, store.mod.enemies[name]);

// folder: where his files are.
function ownFighter(folder, name, code) {
  const isBoss = folder === "boss";
  const { attacks } = movesOf(code), fights = fightsOf(name, code), script = scriptOf(name);
  const copy = one => navigator.clipboard?.writeText(`"${one}"`);
  const viewer = store.start.hasGame ? motionViewer({ name, code }, copy) : null;
  const write = () => doing(async () => {
    const { file, contents } = await server("new", { kind: "script", name });
    store.take(contents);
    go(file);
  });
  return {
    element: h("div.editor.split",
      h("div.column.whole", h("h1", name), viewer?.pieces ?? null),
      h("div.panel", section(t(isBoss ? "ownBoss" : "ownEnemy"),
        h("div.row.who", figure({ name, code }), h("div", h("b", name), h("p.quiet", code))),
        h("p", fights.length ? `${t("usedBy")} ${fights.map(stemOf).join(", ")}` : t(isBoss ? "bossNotUsed" : "enemyNotUsed")),
        attacks.length ? h("p.quiet", `${t("attacks")}: ${attacks.join(", ")}`) : null,
        isBoss
          ? h("div.row.wrap", script ? button(t("howHeFights"), () => go(script)) : button(t("writeScript"), write))
          : h("p.quiet", t("enemyScript", { code })),
        h("p.quiet", t("ownBossFiles", { folder, code }))))),
    end: () => viewer?.end(),
  };
}

function fightsOf(name, code) {
  const comes = new RegExp(`^\\s*round\\s*:.*\\b(${name}|${code})\\b`, "im");
  return filesOf(".txt").filter(file => comes.test(store.mod.texts[file]));
}
function scriptOf(name) {
  return filesOf(".lua").find(file => stemOf(file).replace(/_/g, " ").toLowerCase() === name.toLowerCase());
}
