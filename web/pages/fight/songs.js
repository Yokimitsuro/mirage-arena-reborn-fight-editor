// The songs of a fight: each is the one of its map or of its boss, one of the game's or one of the author's.
import { hear, isHeard, silence, songOf, songsOfBosses, songsOwn } from "../../core/songs.js";
import { store } from "../../core/store.js";
import { setWord } from "../../formats/fight.js";
import { tell } from "../../ui/dialogs.js";
import { asOptions, button, field, h, select } from "../../ui/elements.js";
import { chooseSong } from "../../ui/take.js";
import { t } from "../../words/words.js";

export function songs(fight, text) {
  const set = key => value => fight.change(text => setWord(text, key, value));
  return [
    field(t("music"), songChoice(fight, text, text.get("music"), [["", t("musicOfMap")]], set("music")), t("musicHelp")),
    field(t("bossMusic"), songChoice(fight, text, text.get("boss music"),
      [["", t("musicOfBoss")], ["map", t("musicMapToo")]], set("boss music")), t("bossMusicHelp")),
  ];
}

// The controls to choose one. usual: [[value, text]] of what there is without one. set(value)
export function songChoice(fight, text, value, usual, set) {
  const { songs: known } = store.tables;
  const isUsual = usual.some(([one]) => one === value), song = isUsual ? null : songOf(text, value);
  const options = { [t("usual")]: usual, [t("songsOwn")]: songsOwn(text) };
  for (const [where, titles] of Object.entries(known)) options[t(`songs_${where}`)] = asOptions(Object.keys(titles));
  options[t("musicOf")] = asOptions(songsOfBosses());
  // One that the game does not know by a title: another mod's, by its number, or a mistake.
  const other = /^\d+$/.test(value) ? t("songNumber", { number: value }) : value;
  if (!isUsual && !song) options[t("usual")] = [...usual, [value, other]];
  const change = now => {
    silence();
    set(now);
    fight.render();
  };
  const bring = async () => {
    const file = await chooseSong();
    if (file) change(file);
  };
  return h("div.with.song",
    select(song?.value ?? value, options, change), song ? listen(song.sound) : null,
    button(`+ ${t("songOwn")}`, bring, { kind: "soft", title: t("songOwnHelp") }));
}

function listen(sound) {
  const draw = () => {
    const isOn = isHeard(sound);
    made.textContent = isOn ? "■" : "▶";
    made.title = t(isOn ? "stop" : "listen");
  };
  const press = async () => {
    if (isHeard(sound)) return silence();
    const heard = hear(sound, draw);
    draw();
    try {
      await heard;
    } catch {
      tell(t("songNotHeard"), "bad");
    }
  };
  const made = button("", press);
  draw();
  return made;
}
