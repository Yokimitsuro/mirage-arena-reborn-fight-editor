// A fight: what the list shows of it, where it is, its rounds and what goes with them.
import { documentOf } from "../../core/document.js";
import { mapNamed, mapsOwn, roomOf } from "../../core/names.js";
import { silence } from "../../core/songs.js";
import { store } from "../../core/store.js";
import { everybodyIn, removeRounds, setWord } from "../../formats/fight.js";
import { go } from "../../shell/navigation.js";
import { button, field, fields, fill, h, section } from "../../ui/elements.js";
import { place } from "../../view/thumbs.js";
import { t } from "../../words/words.js";
import { putAtHome } from "./at-home.js";
import { fighterOf, inRoom } from "./fighters.js";
import { goesWith } from "./goes-with.js";
import { asListed } from "./listed.js";
import { roundsSection } from "./rounds.js";
import { songs } from "./songs.js";

const HIGH_LEVEL = 19;                     // From here on the enemies are as in the game's hardest ones.

export function fightEditor(name) {
  const root = h("div.editor");
  const fight = {
    ...documentOf(name),
    render,
    set(key, value, label = "") {
      fight.change(text => setWord(text, key, value), label);
    },
    // An action that changes what the page has, and not only the text.
    again: action => (...given) => {
      action(...given);
      render();
    },
  };

  function render() {
    const text = fight.read(), top = root.scrollTop;
    const listed = asListed(fight, text);
    fill(root,
      h("div.two",
        h("div.column", section(t("theFight"), listed.names, stars(fight, text), levels(fight, text))),
        h("div.column", section(t("inTheList"), listed.card, listed.pictures))),
      section(t("map"), maps(fight, text)),
      roundsSection(fight, text),
      section(t("songs"), h("div.columns", songs(fight, text))),
      goesWith(fight, text));
    root.scrollTop = top;
  }
  render();
  return { element: root, end: silence };
}

function stars(fight, text) {
  const many = Number(text.get("stars", 0)) || 0;
  const star = one => h(`button${one <= many ? ".on" : ""}`, {
    type: "button", title: `${one}`, onclick: fight.again(() => fight.set("stars", String(one))),
  }, "★");
  return fields(t("stars"), t("starsHelp"), h("div.starpick", [1, 2, 3, 4, 5].map(star)));
}

function levels(fight, text) {
  const { limits } = store.tables;
  const slide = (key, [low, high], help) => {
    const none = low === 0 ? "0" : "", value = text.get(key, none), said = h("b", value || "—");
    const oninput = ({ target }) => {
      said.textContent = target.value;
      fight.set(key, low === 0 && target.value === "0" ? "" : target.value, key);
    };
    // One that is out of the bar's reach shows at its end, where a click is no change for the browser.
    const onclick = event => event.target.value !== said.textContent && oninput(event);
    const bar = h("input", { type: "range", min: low, max: high, value: value || low, oninput, onclick });
    return field(t(key), h("div.with", bar, said), help);
  };
  return [
    slide("level", limits.level, t("levelHelp")),
    Number(text.get("level")) > HIGH_LEVEL ? h("p.quiet", t("levelHigh")) : null,
    slide("arena level", limits["arena level"], t("arenaLevelHelp")),
  ];
}

function maps(fight, text) {
  const now = mapNamed(text.get("map")), room = inRoom(text);
  // The boss of the room that it leaves stays there.
  const change = fight.again(name => fight.change(text => {
    removeRounds(text, round => everybodyIn(round).some(one => roomOf(fighterOf(one))));
    setWord(text, "map", name);
    putAtHome(text);
  }));
  const card = own => ([name, code]) => {
    const number = Number(code), chosen = now?.number === number;
    const given = { type: "button", onclick: () => change(name), "aria-pressed": chosen };
    return h(`button.card.map${chosen ? ".chosen" : ""}`, given, place({ name, number, own }), h("span", name));
  };
  const newOne = h("button.card.map.new", { type: "button", onclick: () => go("new map") }, h("span.plus", "+"), h("span", t("ownMap")));
  const ofTheGame = { ...store.tables.maps, ...(room ? { [now.name]: now.number } : {}) };
  return [
    room ? h("p.quiet", t("isRoom")) : null,
    h("div.cards.maps", Object.entries(ofTheGame).map(card(false)), mapsOwn().map(card(true)), newOne),
    h("h3", t("storyRooms")), h("p.quiet", t("storyRoomsHelp")),
    h("div.cards.maps", Object.entries(store.tables.storyRooms).map(card(false))),
  ];
}
