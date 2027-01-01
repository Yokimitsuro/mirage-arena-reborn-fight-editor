// What a boss can do, by its name, and his animations seen.
import { store } from "../../core/store.js";
import { button, h } from "../../ui/elements.js";
import { t } from "../../words/words.js";
import { motionViewer } from "../motions.js";

export function drawMoves(editor) {
  const { who, known, box } = editor;
  if (!who) return [h("p.quiet", t("noBossYet"))];
  const quoted = name => `"${name}"`;
  // put(name): how it is written in the code.
  const chips = (label, names, put) => names.length
    ? [h("h3", label), h("div.row.wrap", names.map(name => button(name, () => box.put(put(name)), { title: t("putIt") })))]
    : null;
  editor.viewer = store.start.hasGame ? motionViewer(who, name => box.put(quoted(name))) : null;
  return [
    h("p.quiet", t("movesHelp", { who: who.name })),
    chips(t("attacks"), known.attacks, name => name),
    chips(t("answers"), known.answers, name => name),
    chips(t("shots"), known.shots, name => `me:shoot(${quoted(name)})`),
    chips(t("motions"), known.motions, quoted),
    editor.viewer ? [h("h3", t("allMotions")), editor.viewer.pieces] : h("p.quiet", t("needsGame")),
  ];
}
