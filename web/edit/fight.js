// A fight: what the list shows of it, where it is, its rounds and what goes with them.
import { t } from "../words/words.js";
import { ask, button, check, confirmed, field, fill, h, input, numeric, section, select, tell, tip } from "../ui.js";
import { pictureAddress, server, store } from "../store.js";
import { Text, plain, readRound, writeRound } from "../text.js";
import { bossesOwn, fighter, filesOf, fillsRound, isBoss, mapNamed, mapPictured, mapsOwn, roomOf, takesScript } from "../names.js";
import { face, figure, place } from "../thumb.js";
import { choosePicture } from "../picture.js";
import { go } from "../app.js";

const ORDER = ["name", "name en", "name es", "name fr", "name it", "name de", "name ja", "map", "stars", "level", "arena level",
  "boss picture", "map picture", "music", "boss music", "effects", "walls", "scene", "round"];
const LANGUAGES = { es: "Español", en: "English", fr: "Français", it: "Italiano", de: "Deutsch", ja: "日本語" };
const bytes = text => new TextEncoder().encode(text).length;

// What the game shows when it has nothing of what is asked for: its first ones.
const FIRST = { who: { name: "Iron Imprisoner I", code: "b10", kind: "arena" }, map: { name: "Arena", number: 3, own: false } };

export function fightEditor(name) {
  const root = h("div.editor");
  const read = () => new Text(store.mod.texts[name]);
  const change = (action, label) => { const text = read(); action(text); store.edit(name, text.toString(), label); };
  const set = (key, value, label = "") => change(text => text.set(key, value, ORDER.slice(0, ORDER.indexOf(key) + 1)), label);
  const again = action => (...given) => { action(...given); render(); };

  function rounds(text) {
    return text.all().filter(line => line.key === "round").map(line => ({ at: line.at, note: line.note, groups: readRound(line.value) }));
  }
  const setRound = (index, groups) => change(text => {
    const line = rounds(text)[index];
    if (groups.some(group => group.length)) text.write(line.at, `${text.wordOf(line.at)}: ${writeRound(groups)}`, line.note);
    else text.remove(line.at);
  });
  const moveRound = (index, way) => change(text => {
    const list = rounds(text), [a, b] = [list[index].at, list[index + way].at];
    [text.lines[a], text.lines[b]] = [text.lines[b], text.lines[a]];
  });
  const addRound = (value, after) => change(text => {
    const list = rounds(text), last = after ?? list.length - 1;
    text.insert(list.length ? list[last].at + 1 : text.last(), `round: ${value}`);
  });

  // ---- what the list shows

  function names(text) {
    const box = (key, label) => {
      const count = h("span.count"), told = value => { count.textContent = `${bytes(value)}/${store.tables.limits.name}`; count.classList.toggle("bad", bytes(value) > store.tables.limits.name); };
      told(text.get(key));
      return field(label, h("div.with.one", input(text.get(key), value => { told(value); set(key, value.replace(/[#\n]/g, ""), key); title.textContent = shownName(read()); }), count));
    };
    const others = Object.entries(LANGUAGES), used = others.filter(([code]) => text.get(`name ${code}`));
    return [box("name", t("name")), h("details.more", { open: used.length > 0 }, h("summary", t("otherLanguages"), used.length ? h("span.quiet", `(${used.map(([code]) => code).join(", ")})`) : null),
      h("p.quiet", t("otherLanguagesHelp")), h("div.columns", others.map(([code, label]) => box(`name ${code}`, label))))];
  }
  const shownName = text => text.get(`name ${t("code")}`) || text.get("name") || text.get("name en") || text.get("name ja") || "—";
  const title = h("strong.missionname");

  function mission(text) {               // As the list of missions has it, more or less.
    // By itself: who comes in with a scene or, else, the last boss, or the last enemy. The game has no picture of the author's own.
    const there = rounds(text).reverse().flatMap(round => round.groups.flat()).map(one => fighter(one.name)).filter(who => who && who.kind !== "own");
    const comes = there.find(who => lineOf(text, "scene", who)), who = fighter(text.get("boss picture")) ?? (comes && isBoss(comes) ? comes : there.find(isBoss)) ?? there[0] ?? FIRST.who;
    const said = mapPictured(text.get("map picture")) ?? mapNamed(text.get("map")), map = said?.own ? FIRST.map : said;
    const card = h("div.mission"), back = h("div.back"), front = h("div.front");
    const own = key => text.get(key).toLowerCase().endsWith(".png") ? pictureAddress(text.get(key)).catch(() => null) : null;
    const put = (element, address) => { if (address) element.style.backgroundImage = `url("${address}")`; };
    (own("map picture") ?? Promise.resolve(null)).then(address => address ? put(back, address) : back.append(place(map)));
    (own("boss picture") ?? Promise.resolve(null)).then(address => address ? put(front, address) : front.append(face(who)));
    title.textContent = shownName(text);
    const stars = Math.min(5, Number(text.get("stars", 0)) || 0);
    return fill(card, back, front, h("div.told", title, h("span.stars", "★".repeat(stars), h("i", "★".repeat(5 - stars)))));
  }

  function pictureChoice(text, key, label, list) {
    const value = text.get(key), own = value.toLowerCase().endsWith(".png"), known = list.some(([one]) => plain(one) === plain(value));
    const pngs = Object.keys(store.mod.pictures);
    const options = { [t("picturesOfGame")]: [["", t("automatic")], ...list], [t("picturesOwn")]: pngs.map(one => [one, one]) };
    if (value && !own && !known) options[t("picturesOfGame")].push([value, value]);
    return field(label, h("div.with", select(known ? list.find(([one]) => plain(one) === plain(value))[0] : value, options, again(now => set(key, now))),
      button(t("upload"), async () => { const file = await choosePicture(); if (file) { set(key, file); render(); } })), t(key === "boss picture" ? "bossPictureHelp" : "mapPictureHelp"));
  }

  // ---- songs

  function song(text, key) {
    const value = text.get(key), who = store.tables.songs.find(one => plain(one) === plain(value) || store.tables.arenaBosses[one] === value || store.tables.storyBosses[one] === value);
    const kind = !value ? "" : value === "map" ? "map" : who ? "who" : "number";
    const first = [["", t(key === "music" ? "musicOfMap" : "musicOfBoss")], ...(key === "boss music" ? [["map", t("musicMapToo")]] : []), ["number", t("musicNumber")]];
    const control = select(kind === "who" ? who : kind, { [t("usual")]: first, [t("musicOf")]: store.tables.songs.map(one => [one, one]) },
      again(now => set(key, now === "number" ? "1" : now)));
    return field(t(key === "music" ? "music" : "bossMusic"), h("div.with", control,
      kind === "number" ? numeric(value, now => set(key, String(now), key), { min: 1, max: store.tables.limits.song, step: 1 }) : null), t(key === "music" ? "musicHelp" : "bossMusicHelp"));
  }

  // ---- rounds

  // A boss who only fights in his room: the fight is that, with nothing else. Whether it was done.
  async function toRoom(boss) {
    const who = fighter(boss), map = roomOf(who), text = read(), said = mapNamed(text.get("map"));
    const others = rounds(text).some(round => round.groups.flat().some(one => fighter(one.name)?.code !== who.code));
    if ((others || said && said.number !== mapNamed(map).number) && !await confirmed(boss, t("toRoom", { boss, map }), t("goAhead"))) return false;
    change(text => {
      for (const line of text.all().filter(line => line.key === "round" || line.key === "scene" || line.key.startsWith("scene ")).reverse()) text.remove(line.at);
      text.set("map", map, ORDER.slice(0, ORDER.indexOf("map") + 1));
      text.insert(text.last(), `round: ${boss}`);
    });
    render();
    return true;
  }
  // Another map, and the boss of the room where it was stays there.
  const toMap = again(one => change(text => {
    for (const line of text.all().filter(line => line.key === "round" && readRound(line.value).flat().some(one => roomOf(fighter(one.name)))).reverse()) text.remove(line.at);
    text.set("map", one, ORDER.slice(0, ORDER.indexOf("map") + 1));
  }));

  // room: {kinds: whether there is none for another kind, has: whether that one is there, alone: whether nobody else is}
  function pickFighter(room) {
    const { enemies, arenaBosses, storyBosses } = store.tables;
    const list = (close, label, rows, note) => rows.length ? [h("h3", label), note ? h("p.quiet", note) : null, h("div.cards", rows.map(([one]) => {
      const who = fighter(one);
      return h("button.card", { type: "button", onclick: () => close(one), disabled: room.kinds && !room.has(one) || !room.alone && fillsRound(who) && !roomOf(who) }, figure(who), h("span", one));
    }))] : null;
    return ask(t("whoComes"), close => h("div.scroll", room.kinds ? h("p.quiet", t("kindsFull", { most: store.tables.limits.kinds })) : null,
      list(close, t("ownBosses"), bossesOwn()), list(close, t("enemies"), Object.entries(enemies)),
      list(close, t("arenaBosses"), Object.entries(arenaBosses).filter(([one]) => !roomOf(fighter(one))), t("arenaBossesHelp")),
      list(close, t("roomBosses"), Object.entries(arenaBosses).filter(([one]) => roomOf(fighter(one))), t("roomBossesHelp")),
      list(close, t("storyBosses"), Object.entries(storyBosses), t("storyBossesHelp"))), { wide: true });
  }

  function roundCard({ groups }, index, all) {
    const { limits } = store.tables, copy = () => groups.map(group => group.map(one => ({ ...one })));
    const kinds = new Set(groups.flat().map(one => plain(one.name)));
    const changed = action => again(() => { const now = copy(); action(now); setRound(index, now); });
    const add = async at => {
      const chosen = await pickFighter({ kinds: kinds.size >= limits.kinds, has: one => kinds.has(plain(one)), alone: !kinds.size });
      if (!chosen || roomOf(fighter(chosen)) && (await toRoom(chosen), true)) return;
      const now = copy(), group = now[at] ?? (now[at] = []), same = group.find(one => plain(one.name) === plain(chosen));
      if (same) same.count++; else group.push({ name: chosen, count: 1 });
      setRound(index, now);
      render();
    };
    const total = group => group.reduce((sum, one) => sum + one.count, 0), filled = groups.flat().some(one => fillsRound(fighter(one.name)));
    const enemy = (one, g, i) => {
      const who = fighter(one.name), full = filled || total(groups[g]) >= limits.together;
      return h(`div.enemy${who ? "" : ".bad"}${isBoss(who) ? ".boss" : ""}`, figure(who), h("span.who", one.name),
        h("span.steps", button("−", changed(now => { if (--now[g][i].count < 1) now[g].splice(i, 1); }), { title: t("fewer") }), h("b", `×${one.count}`),
          button("+", changed(now => { now[g][i].count++; }), { disabled: full, title: filled ? t("fillsRound") : full ? t("groupFull", { most: limits.together }) : t("more") })),
        button("×", changed(now => now[g].splice(i, 1)), { kind: "close", title: t("takeAway") }));
    };
    const group = (list, g) => h("div.group", h("div.grouphead", g ? t("thenComes") : t("comesFirst"), h("span.count", `${total(list)}/${limits.together}`)),
      list.map((one, i) => enemy(one, g, i)), filled ? h("p.quiet", t("fillsRound")) : button(`+ ${t("enemy")}`, () => add(g), { disabled: total(list) >= limits.together, kind: "soft" }));
    return h("div.round", h("div.roundhead", h("h3", t("roundNumber", { number: index + 1 })), index === all - 1 ? h("span.badge", t("lastRound")) : null, h("span.space"),
      button("↑", again(() => moveRound(index, -1)), { disabled: !index, title: t("up") }), button("↓", again(() => moveRound(index, 1)), { disabled: index === all - 1, title: t("down") }),
      button(t("copy"), again(() => addRound(writeRound(groups), index)), { disabled: all >= limits.rounds || inRoom(read()) }),
      button(t("takeAway"), again(() => setRound(index, [])), { kind: "soft" })),
      h("div.groups", groups.map(group), groups.length < limits.groups && !filled ? button(`+ ${t("group")}`, () => add(groups.length), { kind: "soft", title: t("groupHelp") }) : null));
  }

  async function newRound() {
    const chosen = await pickFighter({ kinds: false, alone: true });
    if (chosen && roomOf(fighter(chosen))) await toRoom(chosen);
    else if (chosen) { addRound(chosen); render(); }
  }
  const inRoom = text => Object.values(store.tables.rooms).includes(mapNamed(text.get("map"))?.number);

  // ---- how they fight, how they come in, and what is seen

  function fighters(text) {
    const found = new Map();
    for (const { groups } of rounds(text)) for (const one of groups.flat()) { const who = fighter(one.name); if (who) found.set(who.code, { ...who, said: one.name }); }
    return [...found.values()];
  }
  function lineOf(text, kind, who) {      // "script Master Eraqus: his.lua", however it names him.
    return text.all().find(line => line.key.startsWith(`${kind} `) && fighter(line.key.slice(kind.length + 1))?.code === who.code);
  }
  function setLine(kind, who, file) {
    change(text => {
      const line = lineOf(text, kind, who);
      if (line && file) text.write(line.at, `${text.wordOf(line.at)}: ${file}`, line.note);
      else if (line) text.remove(line.at);
      else if (file) text.insert(text.last(), `${kind} ${who.said}: ${file}`);
    });
    render();
  }
  async function make(kind, who) {
    try {
      const { file, contents } = await server("new", { kind, name: who.name });
      store.take(contents);
      setLine(kind, who, file);
      go(file);
    } catch (wrong) { tell(wrong.message, "bad"); }
  }
  function fileRow(text, kind, who, ending, usual) {
    const line = lineOf(text, kind, who), files = filesOf(ending);
    return h("div.filerow", figure(who), h("strong", who.name), select(line?.value ?? "", [["", usual], ...files.map(one => [one, one])], now => setLine(kind, who, now)),
      line ? button(t("open"), () => go(line.value)) : button(t("write"), () => make(kind, who), { kind: "main" }));
  }
  function goesWith(text) {
    const everybody = fighters(text), scripted = everybody.filter(takesScript), first = (rounds(text).pop()?.groups[0] ?? []).map(one => fighter(one.name)).filter(Boolean);
    const staged = everybody.filter(who => first.some(one => one.code === who.code)), scene = text.get("scene");
    const sceneOf = staged.find(who => lineOf(text, "scene", who));
    return [
      scripted.length ? section(t("howTheyFight"), h("p.quiet", t("howTheyFightHelp")), scripted.map(who => fileRow(text, "script", who, ".lua", t("hisOwnWay")))) : null,
      inRoom(text) ? section(t("howTheyComeIn"), h("p.quiet", t("roomScene"))) : staged.length ? section(t("howTheyComeIn"), h("p.quiet", t("howTheyComeInHelp")),
        staged.filter(who => !sceneOf || sceneOf === who).map(who => fileRow(text, "scene", who, ".scene", isBoss(who) ? t("hisScene") : t("noScene"))),
        !sceneOf && staged.some(isBoss) ? check(t("withoutScene"), scene === "no", again(yes => set("scene", yes ? "no" : ""))) : null) : null,
      section(t("whatIsSeen"), h("p.quiet", t("whatIsSeenHelp")), effectsOf(text), wallsOf(text)),
    ];
  }
  function effectsOf(text) {
    const used = text.get("effects").split(",").map(one => one.trim().toLowerCase()).filter(Boolean), own = filesOf(".effect").map(one => one.slice(0, -7));
    const all = [...new Set([...own, ...used])];
    const toggle = again((one, yes) => set("effects", (yes ? [...used, one] : used.filter(other => other !== one)).join(", ")));
    return h("div.field", h("span.label", t("effects"), tip(t("effectsHelp"))), h("div.row.wrap", all.map(one => check(one, used.includes(one), yes => toggle(one, yes))),
      button(`+ ${t("newEffect")}`, () => go("new effect")), !all.length ? h("span.quiet", t("noEffects")) : null));
  }
  function wallsOf(text) {
    return field(t("walls"), h("div.with", select(text.get("walls"), [["", t("noWalls")], ...filesOf(".walls").map(one => [one, one])], again(now => set("walls", now))),
      text.get("walls") ? button(t("open"), () => go(text.get("walls"))) : button(t("newOnes"), () => go("new walls", { map: text.get("map"), fight: name }))), t("wallsHelp"));
  }

  // ---- all of it

  function render() {
    const text = read(), map = mapNamed(text.get("map")), { maps, rooms, limits, enemies, arenaBosses, storyBosses, otherFaces } = store.tables;
    const mapCard = ([one, code], own) => h(`button.card.map${map?.number === Number(code) ? ".chosen" : ""}`, { type: "button", onclick: () => toMap(one), "aria-pressed": map?.number === Number(code) }, place({ name: one, number: Number(code), own }), h("span", one));
    const stars = Number(text.get("stars", 0)) || 0, level = text.get("level"), list = rounds(text), top = root.scrollTop;
    const slide = (key, low, high, help) => {
      const value = text.get(key, low === 0 ? "0" : ""), said = h("b", value || "—");
      return field(t(key), h("div.with", h("input", { type: "range", min: low, max: high, value: value || low, oninput: event => { said.textContent = event.target.value; set(key, low === 0 && event.target.value === "0" ? "" : event.target.value, key); } }), said), help);
    };
    fill(root,
      h("div.two", h("div.column", section(t("theFight"), names(text),
        h("div.field", h("span.label", t("stars"), tip(t("starsHelp"))), h("div.starpick", [1, 2, 3, 4, 5].map(one => h(`button${one <= stars ? ".on" : ""}`, { type: "button", onclick: again(() => set("stars", String(one))), title: `${one}` }, "★")))),
        slide("level", ...limits.level, t("levelHelp")), Number(level) > 19 ? h("p.quiet", t("levelHigh")) : null, slide("arena level", ...limits["arena level"], t("arenaLevelHelp")))),
      h("div.column", section(t("inTheList"), mission(text),
        pictureChoice(text, "boss picture", t("bossPicture"), [...Object.keys(enemies), ...Object.keys(arenaBosses), ...Object.keys(storyBosses), ...Object.keys(otherFaces)].map(one => [one, one])),
        pictureChoice(text, "map picture", t("mapPicture"), Object.keys({ ...maps, ...rooms }).map(one => [one, one])),
        !text.get("map picture") && map?.own || !text.get("boss picture") && rounds(text).some(round => round.groups.flat().some(one => fighter(one.name)?.kind === "own")) ? h("p.quiet", t("ownWithoutPicture")) : null))),
      section(t("map"), inRoom(text) ? h("p.quiet", t("isRoom")) : null, h("div.cards.maps", Object.entries({ ...maps, ...(inRoom(text) ? { [map.name]: map.number } : {}) }).map(one => mapCard(one, false)), mapsOwn().map(one => mapCard(one, true)), h("button.card.map.new", { type: "button", onclick: () => go("new map") }, h("span.plus", "+"), h("span", t("ownMap"))))),
      section(t("rounds"), h("p.quiet", t("roundsHelp", { rounds: limits.rounds, groups: limits.groups, together: limits.together })), list.map((one, i) => roundCard(one, i, list.length)),
        list.length < limits.rounds && !(inRoom(text) && list.length) ? button(`+ ${t("round")}`, newRound, { kind: "main" }) : null),
      section(t("songs"), h("div.columns", song(text, "music"), song(text, "boss music"))),
      goesWith(text));
    root.scrollTop = top;
  }
  render();
  return { element: root, again: render };
}
