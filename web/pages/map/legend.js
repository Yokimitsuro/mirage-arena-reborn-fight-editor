import { h } from "../../ui/elements.js";
import { t } from "../../words/words.js";

export const legend = () => h("div.legend", h("span.player", t("players_")), h("span.enemy", t("enemies")));
