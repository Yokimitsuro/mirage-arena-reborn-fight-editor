// All the animations of a boss, one at a time.
import { movesOf } from "../core/names.js";
import { readMotion } from "../game/motion.js";
import { tell } from "../ui/dialogs.js";
import { button, fill, h } from "../ui/elements.js";
import { everyFrame } from "../view/loop.js";
import { Orbit } from "../view/orbit.js";
import { Stage } from "../view/stage.js";
import { t } from "../words/words.js";

const WHO = "one";

// choose(name): one has been pressed twice. It gives {pieces: [the view, its title, the list], end}.
export function motionViewer(who, choose) {
  const canvas = h("canvas.view", { tabIndex: 0 }), list = h("div.row.wrap.motions"), title = h("span.quiet");
  const stage = new Stage(canvas), orbit = new Orbit({ far: 6, to: [0, 1.1, 0] });
  let motion = null, started = 0;
  orbit.follow(canvas, () => {});
  listMotions();

  async function listMotions() {
    const { figure } = await stage.setFigure(WHO, who.code);
    if (!figure) return tell(t("noModel", { who: who.name }), "bad");
    const called = new Map(Object.entries(movesOf(who.code).numbers).map(([name, number]) => [number, name])), items = new Map();
    const play = one => {
      motion = readMotion(one);
      started = performance.now();
      title.textContent = `${called.get(one.name) ?? one.name} · ${t("frames", { number: one.frames })}`;
      for (const [other, item] of items) item.classList.toggle("main", other === one);
    };
    for (const one of figure.motions) {
      const name = called.get(one.name), ondblclick = () => choose(name ?? one.name);
      items.set(one, button(name ? `${one.name} ${name}` : one.name, () => play(one), { ondblclick, title: t("doubleToPut") }));
    }
    fill(list, [...items.values()]);
    if (items.size) play(figure.motions[0]);
  }

  const stop = everyFrame(canvas, now => {
    if (motion) stage.pose(WHO, motion.name, (now - started) / 1000 * motion.rate % motion.frames);
    stage.draw(orbit);
  });
  return {
    pieces: [canvas, title, list],
    end: () => {
      stop();
      stage.end();
    },
  };
}
