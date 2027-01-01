// What is open: the mod's texts, saved as they change, with all their changes to go back to, and
// what is wrong with them.
import { server } from "./server.js";

const SAVE_AFTER = 350;          // Milliseconds without a change.
const SAME_CHANGE = 900;         // Two that are this near are undone together.
const MOST_CHANGES = 300;

export const store = {
  start: null,                   // What the server said when the page was opened.
  tables: null,                  // What FightKit knows by its name.
  mod: null,
  wrong: [],
  failed: "",                    // Why the last save was not done.
  finished: null,                // What the last finish said, until something changes.
  unsaved: new Set(),
  onItsWay: 0,                   // How many saves have no answer yet.
  past: [],
  future: [],
  heard: new Set(),

  // ---- who wants to know: action(what, name), with what: edit, undo, saving, wrong or files

  listen(action) {
    this.heard.add(action);
    return () => this.heard.delete(action);
  },
  said(what, name) {
    for (const action of [...this.heard]) action(what, name);
  },

  // ---- the mod

  take(contents) {
    this.mod = contents;
    this.finished = null;
    this.said("files");
  },
  openMod(contents) {
    this.forgetChanges();
    this.wrong = [];
    this.unsaved.clear();
    this.take(contents);
    this.check();
  },

  // ---- changes. Those with the same label, one after the other, are undone together.

  edit(name, text, label = "") {
    const before = this.mod.texts[name];
    if (before === text) return;
    const last = this.past[this.past.length - 1];
    const now = Date.now();
    if (label && last?.name === name && last.label === label && now - last.when < SAME_CHANGE) {
      last.after = text;
      last.when = now;
    } else {
      this.past.push({ name, before, after: text, label, when: now });
    }
    if (this.past.length > MOST_CHANGES) this.past.shift();
    this.future = [];
    this.put(name, text, "edit");
  },
  put(name, text, what) {
    this.mod.texts[name] = text;
    this.finished = null;
    this.unsaved.add(name);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.save(), SAVE_AFTER);
    this.said(what, name);
  },
  undo() {
    return this.step("past", "future", "before");
  },
  redo() {
    return this.step("future", "past", "after");
  },
  step(from, to, side) {         // It gives the text that has changed.
    const change = this[from].pop();
    if (!change) return null;
    this[to].push({ ...change, when: 0 });
    if (change.name in this.mod.texts) this.put(change.name, change[side], "undo");
    return change.name;
  },
  forgetChanges() {
    this.past = [];
    this.future = [];
  },

  // ---- saving, and what the server finds wrong

  async save() {
    clearTimeout(this.timer);
    const names = [...this.unsaved].filter(name => name in this.mod.texts);
    const texts = Object.fromEntries(names.map(name => [name, this.mod.texts[name]]));
    this.unsaved.clear();
    if (!names.length) return;
    this.onItsWay++;
    this.said("saving");
    try {
      this.wrong = await server("save", { texts });
      this.failed = "";
    } catch (wrong) {
      this.failed = wrong.message;
      for (const name of names) this.unsaved.add(name);
    }
    this.onItsWay--;
    this.said("wrong");
  },
  saved() {
    return !this.unsaved.size && !this.onItsWay && !this.failed;
  },
  async check() {
    this.wrong = await server("check");
    this.said("wrong");
  },

  // What the page itself finds in a text: {file, line, text, said, still}. Those with "still" are
  // advice: the mod can be made.
  alsoWrong: () => [],
  wrongOf(name) {
    return [...this.wrong.filter(one => one.file === name), ...this.alsoWrong(name)];
  },
  allWrong() {
    return [...this.wrong, ...Object.keys(this.mod?.texts ?? {}).flatMap(name => this.alsoWrong(name))];
  },
};
