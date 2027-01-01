// A map of the mod's own, as it is.
import { mapFile } from "../../core/names.js";
import { placesOf } from "../../core/places.js";
import { store } from "../../core/store.js";
import { go } from "../../shell/navigation.js";
import { button, h, section } from "../../ui/elements.js";
import { everyFrame } from "../../view/loop.js";
import { Orbit } from "../../view/orbit.js";
import { Stage } from "../../view/stage.js";
import { t } from "../../words/words.js";
import { legend } from "./legend.js";

export function ownMap(name) {
  const number = Number(store.mod.maps[name]), canvas = h("canvas.view", { tabIndex: 0 }), info = h("p.quiet");
  let stage = null, stop = () => {};
  const show = async () => {
    const orbit = new Orbit({ far: 22, high: 0.5 });
    stage = new Stage(canvas);
    orbit.follow(canvas, () => {});
    stage.setMap(mapFile(number));
    stop = everyFrame(canvas, () => stage.draw(orbit));
    const places = await placesOf({ number });
    orbit.to = places.boss.slice(0, 3);
    info.textContent = t("mapHas", { players: places.players.length, enemies: places.enemies.length });
    stage.setPlaces(places);
  };
  requestAnimationFrame(show);
  return {
    element: h("div.editor.split",
      h("div.column.whole", h("h1", name), canvas, h("p.quiet", t("viewHelp"))),
      h("div.panel", section(t("ownMap"),
        h("p", h("b", name), ` · ${mapFile(number)}`), info, legend(),
        button(t("newWalls"), () => go("new walls", { map: name }))))),
    end: () => {
      stop();
      stage?.end();
    },
  };
}
