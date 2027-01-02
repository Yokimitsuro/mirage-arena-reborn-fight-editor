// A fight as the list of missions shows it: its name, in each language, and its two pictures.
import { pictureAddress } from "../../core/pictures.js";
import { fighter, isBoss, isOwn, mapNamed, mapPictured } from "../../core/names.js";
import { store } from "../../core/store.js";
import { everybodyIn, roundsOf } from "../../formats/fight.js";
import { plain } from "../../formats/text.js";
import { asOptions, button, field, h, input, select } from "../../ui/elements.js";
import { choosePicture } from "../../ui/take.js";
import { face, place } from "../../view/thumbs.js";
import { t } from "../../words/words.js";
import { fighterOf, lineAbout } from "./fighters.js";

const LANGUAGES = { es: "Español", en: "English", fr: "Français", it: "Italiano", de: "Deutsch", ja: "日本語" };
const MOST_STARS = 5;
// What the game shows when it has nothing of what is asked for: its first ones.
const FIRST_FACE = { name: "Iron Imprisoner I", code: "b10", kind: "arena" };
const FIRST_MAP = { name: "Arena", number: 3, own: false };

const bytes = text => new TextEncoder().encode(text).length;
const isPng = name => name.toLowerCase().endsWith(".png");
const shownName = text =>
  text.get(`name ${t("code")}`) || text.get("name") || text.get("name en") || text.get("name ja") || "—";

// {names, card, pictures}, pieces of the page.
export function asListed(fight, text) {
  const title = h("strong.missionname");
  return { names: names(fight, text, title), card: card(text, title), pictures: pictures(fight, text) };
}

function names(fight, text, title) {
  const { name: most } = store.tables.limits;
  const box = (key, label) => {
    const count = h("span.count");
    const told = value => {
      count.textContent = `${bytes(value)}/${most}`;
      count.classList.toggle("bad", bytes(value) > most);
    };
    const changed = value => {
      told(value);
      fight.set(key, value.replace(/[#\n]/g, ""), key);
      title.textContent = shownName(fight.read());
    };
    told(text.get(key));
    return field(label, h("div.with.one", input(text.get(key), changed), count));
  };
  const others = Object.entries(LANGUAGES), used = others.map(([code]) => code).filter(code => text.get(`name ${code}`));
  return [
    box("name", t("name")),
    h("details.more", { open: used.length > 0 },
      h("summary", t("otherLanguages"), used.length ? h("span.quiet", `(${used.join(", ")})`) : null),
      h("p.quiet", t("otherLanguagesHelp")),
      h("div.columns", others.map(([code, label]) => box(`name ${code}`, label)))),
  ];
}

// ---- the card, as the list has it, more or less

// Who it shows by itself: who comes in with a scene or, else, the last boss, or the last enemy.
// The game has no picture of the author's own ones.
function usualFace(text) {
  const there = roundsOf(text).reverse().flatMap(everybodyIn).map(fighterOf).filter(who => who && !isOwn(who));
  const comesIn = there.find(who => lineAbout(text, "scene", who));
  return (comesIn && isBoss(comesIn) ? comesIn : there.find(isBoss)) ?? there[0] ?? FIRST_FACE;
}

function card(text, title) {
  const who = fighter(text.get("boss picture")) ?? usualFace(text);
  const said = mapPictured(text.get("map picture")) ?? mapNamed(text.get("map")), map = said?.own ? FIRST_MAP : said;
  const back = h("div.back"), front = h("div.front"), stars = Math.min(MOST_STARS, Number(text.get("stars", 0)) || 0);
  put(back, text.get("map picture"), () => place(map));
  put(front, text.get("boss picture"), () => face(who));
  title.textContent = shownName(text);
  return h("div.mission", back, front, h("div.told", title,
    h("span.stars", "★".repeat(stars), h("i", "★".repeat(MOST_STARS - stars)))));
}

// A picture of the author's own or, if there is none, the one of the game's.
async function put(element, name, ofTheGame) {
  const address = isPng(name) ? await pictureAddress(name).catch(() => null) : null;
  if (address) element.style.backgroundImage = `url("${address}")`;
  else element.append(ofTheGame());
}

// ---- choosing its pictures

function pictures(fight, text) {
  const { maps, rooms, storyRooms, enemies, arenaBosses, storyBosses, otherFaces } = store.tables;
  const faces = Object.keys({ ...enemies, ...arenaBosses, ...storyBosses, ...otherFaces });
  const everybody = roundsOf(text).flatMap(everybodyIn);
  const lacksPlace = !text.get("map picture") && mapNamed(text.get("map"))?.own;
  const lacksFace = !text.get("boss picture") && everybody.some(one => isOwn(fighterOf(one)));
  return [
    choice(fight, text, "boss picture", faces, t("bossPicture"), t("bossPictureHelp")),
    choice(fight, text, "map picture", Object.keys({ ...maps, ...rooms, ...storyRooms }), t("mapPicture"), t("mapPictureHelp")),
    lacksPlace || lacksFace ? h("p.quiet", t("ownWithoutPicture")) : null,
  ];
}

function choice(fight, text, key, names, label, help) {
  const value = text.get(key), known = names.find(one => plain(one) === plain(value));
  const ofTheGame = [["", t("automatic")], ...asOptions(names)];
  if (value && !isPng(value) && !known) ofTheGame.push([value, value]);
  const options = { [t("picturesOfGame")]: ofTheGame, [t("picturesOwn")]: asOptions(Object.keys(store.mod.pictures)) };
  const upload = async () => {
    const file = await choosePicture();
    if (!file) return;
    fight.set(key, file);
    fight.render();
  };
  return field(label, h("div.with",
    select(known ?? value, options, fight.again(now => fight.set(key, now))), button(t("upload"), upload)), help);
}
