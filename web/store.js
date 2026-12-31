// What is open: the mod's texts, saved as they change, with all their changes to go back to, and
// what is wrong with them.
let key = "";

export function takeKey() {
  key = location.hash.slice(1) || sessionStorage.getItem("key") || "";
  if (!key) return false;
  sessionStorage.setItem("key", key);
  history.replaceState(null, "", location.pathname);
  return true;
}

export class Refused extends Error {}

async function request(path, given = {}) {
  let answer;
  try {
    answer = await fetch(path, { ...given, headers: { "X-Key": key } });
  } catch {
    throw new Refused("the editor's window is closed: open it again");
  }
  if (answer.ok) return answer;
  const said = await answer.json().catch(() => ({}));
  throw new Refused(said.wrong ?? `${path}: ${answer.status}`);
}

export async function server(action, given = {}) {
  return (await request(`/do/${action}`, { method: "POST", body: JSON.stringify(given) })).json();
}

export async function gameFile(name) {
  return new Uint8Array(await (await request(`/file?name=${encodeURIComponent(name)}`)).arrayBuffer());
}

export async function sendPicture(name, bytes) {
  await request(`/picture?name=${encodeURIComponent(name)}`, { method: "POST", body: bytes });
}

const pictures = new Map();      // The author's: {name: the promise of an address}
export function pictureAddress(name, stamp = store.mod?.pictures[name]) {
  const id = `${store.mod?.folder} ${name} ${stamp}`;
  if (!pictures.has(id)) pictures.set(id, request(`/picture?name=${encodeURIComponent(name)}`).then(answer => answer.blob()).then(URL.createObjectURL));
  return pictures.get(id);
}

const SAVE_AFTER = 350, SAME_CHANGE = 900, MOST_CHANGES = 300;

export const store = {
  tables: null, start: null, mod: null, wrong: [], unsaved: new Set(), past: [], future: [], heard: new Set(),
  finished: null,                // What the last finish said, until something changes.

  listen(action) {
    this.heard.add(action);
    return () => this.heard.delete(action);
  },
  said(what, name) {
    for (const action of [...this.heard]) action(what, name);
  },

  take(contents) {
    [this.mod, this.finished] = [contents, null];
    this.said("files");
  },
  openMod(contents) {
    Object.assign(this, { past: [], future: [], wrong: [] });
    this.unsaved.clear();
    this.take(contents);
    this.check();
  },

  // label: changes with the same one, one after the other, are undone together.
  edit(name, text, label = "") {
    const before = this.mod.texts[name];
    if (before === text) return;
    const last = this.past[this.past.length - 1], now = Date.now();
    if (label && last?.name === name && last.label === label && now - last.when < SAME_CHANGE) Object.assign(last, { after: text, when: now });
    else this.past.push({ name, before, after: text, label, when: now });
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
  step(from, to, side) {
    const change = this[from].pop();
    if (!change) return null;
    this[to].push({ ...change, when: 0 });
    if (change.name in this.mod.texts) this.put(change.name, change[side], "undo");
    return change.name;
  },
  undo() { return this.step("past", "future", "before"); },
  redo() { return this.step("future", "past", "after"); },

  async save() {
    clearTimeout(this.timer);
    const texts = Object.fromEntries([...this.unsaved].filter(name => name in this.mod.texts).map(name => [name, this.mod.texts[name]]));
    this.unsaved.clear();
    if (!Object.keys(texts).length) return;
    this.said("saving");
    try {
      this.wrong = await server("save", { texts });
      this.failed = "";
    } catch (wrong) {
      this.failed = wrong.message;
      for (const name of Object.keys(texts)) this.unsaved.add(name);
    }
    this.said("wrong");
  },
  async check() {
    this.wrong = await server("check");
    this.said("wrong");
  },
  alsoWrong: () => [],           // What the page itself finds in a text: {file, line, text, said, still}.
  wrongOf(name) {
    return [...this.wrong.filter(one => one.file === name), ...this.alsoWrong(name)];
  },
  allWrong() {                   // Those with "still" are advice: the mod can be made.
    return [...this.wrong, ...Object.keys(this.mod?.texts ?? {}).flatMap(name => this.alsoWrong(name))];
  },
  saved() {
    return !this.unsaved.size && !this.failed;
  },
};

addEventListener("beforeunload", event => { if (store.mod && !store.saved()) { store.save(); event.preventDefault(); } });
