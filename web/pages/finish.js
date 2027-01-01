// The last step: the mod made for the four platforms, and how it is installed in each one.
import { server } from "../core/server.js";
import { store } from "../core/store.js";
import { problemRow } from "../shell/problems.js";
import { doing } from "../ui/dialogs.js";
import { button, fill, h, section } from "../ui/elements.js";
import { t } from "../words/words.js";

const PLATFORMS = { steam: "Steam", epic: "Epic Games", switch: "Nintendo Switch", switch2: "Nintendo Switch 2" };
const UNKNOWN = { ready: false, missing: [], needs: "manager", warnings: [] };
const KB = 1024, MB = 1024 * KB;
const MOST_FILES = 4;

function size(bytes) {
  return bytes < MB ? `${Math.ceil(bytes / KB)} KB` : `${(bytes / MB).toFixed(bytes < 10 * MB ? 1 : 0)} MB`;
}

export function finishPage() {
  const root = h("div.editor");
  let going = false, before = {};          // before: how each platform is without finishing it again.

  async function finish() {
    going = true;
    render();
    await doing(async () => {
      await store.save();
      const result = await server("finish");
      if (result.contents) store.take(result.contents);
      store.finished = result;
      if (!result.wrong) return;
      store.wrong = result.wrong;
      store.said("wrong");
    });
    going = false;
    render();
  }

  function render() {
    const done = store.finished, wrong = store.allWrong().filter(one => !one.still), platforms = done?.platforms ?? before;
    fill(root,
      section(t("finish"),
        h("p", t("finishHelp")),
        wrong.length ? [h("p.bad", t("fixFirst")), wrong.map(problemRow)] : null,
        button(going ? t("making") : t("makeIt"), finish, { kind: "main big", disabled: going || wrong.length > 0 })),
      section(t("platforms"),
        h("p.quiet", t("platformsHelp")),
        h("div.platforms", Object.entries(PLATFORMS).map(([id, name]) => platform(name, platforms[id] ?? UNKNOWN)))),
      done?.package ? thePackage(done.package) : null);
  }

  doing(() => server("platforms")).then(answer => {
    before = answer ?? {};
    render();
  });
  render();
  return { element: root, heard: what => { if (what === "wrong" && !going) render(); } };
}

function platform(name, { ready, missing, needs, warnings }) {
  return h(`div.platform${ready ? ".ready" : ""}`,
    h("h3", h("span.mark_", ready ? "✓" : "…"), name),
    h("p", ready ? t(`install_${needs}`) : t("notYet", { number: missing.length })),
    warnings.map(({ kind, files }) => h("p.bad", t(`warning_${kind}`, { files: files.slice(0, MOST_FILES).join(", ") }))));
}

function thePackage({ file, bytes }) {
  return section(t("theFile"),
    h("p", h("b", file.split(/[\\/]/).pop()), ` · ${size(bytes)}`),
    h("p.quiet", file),
    h("p", t("theFileHelp")),
    h("p", t("everybodyNeedsIt")),
    button(t("openFolder"), () => doing(() => server("show_package")), { kind: "main" }));
}
