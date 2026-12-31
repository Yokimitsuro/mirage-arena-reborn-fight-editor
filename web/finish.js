// The last step: the mod made for the four platforms, and how it is installed in each one.
import { t } from "./words/words.js";
import { button, fill, h, section } from "./ui.js";
import { server, store } from "./store.js";
import { doing, problemRow } from "./app.js";

const PLATFORMS = [["steam", "Steam"], ["epic", "Epic Games"], ["switch", "Nintendo Switch"], ["switch2", "Nintendo Switch 2"]];
const size = bytes => bytes < 1048576 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1048576).toFixed(bytes < 10485760 ? 1 : 0)} MB`;

export function finishPage() {
  const root = h("div.editor");
  let going = false;
  async function run() {
    going = true;
    render();
    await doing(async () => {
      await store.save();
      const result = await server("finish");
      if (result.contents) store.take(result.contents);
      store.finished = result;
      if (result.wrong) { store.wrong = result.wrong; store.said("wrong"); }
    });
    going = false;
    render();
  }
  function platform([id, name], { ready, missing, needs, warnings }) {
    return h(`div.platform${ready ? ".ready" : ""}`, h("h3", h("span.mark_", ready ? "✓" : "…"), name), h("p", ready ? t(`install_${needs}`) : t("notYet", { number: missing.length })),
      warnings.map(one => h("p.bad", t(`warning_${one.kind}`, { files: one.files.slice(0, 4).join(", ") }))));
  }
  function render() {
    const done = store.finished, wrong = store.allWrong().filter(one => !one.still);
    fill(root, section(t("finish"), h("p", t("finishHelp")),
      wrong.length ? [h("p.bad", t("fixFirst")), wrong.map(problemRow)] : null,
      button(going ? t("making") : t("makeIt"), run, { kind: "main big", disabled: going || wrong.length > 0 })),
    section(t("platforms"), h("p.quiet", t("platformsHelp")), h("div.platforms", PLATFORMS.map(one => platform(one, (done?.platforms ?? now ?? {})[one[0]] ?? { ready: false, missing: [], needs: "manager", warnings: [] })))),
    done?.package ? section(t("theFile"), h("p", h("b", done.package.file.split(/[\\/]/).pop()), ` · ${size(done.package.bytes)}`), h("p.quiet", done.package.file), h("p", t("theFileHelp")), h("p", t("everybodyNeedsIt")), button(t("openFolder"), () => doing(() => server("show_package")), { kind: "main" })) : null);
  }
  let now = null;
  doing(() => server("platforms")).then(answer => { now = answer; render(); });
  render();
  return { element: root, heard: what => { if (what === "wrong" && !going) render(); } };
}
