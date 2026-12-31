// The texts of a fight, changed a line at a time: what their author wrote in the others, the
// blanks and the notes stay as they were.
const NOTE = /^(.*?)(\s*#.*)?$/s;

export function plain(text) {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

// {key, value, note, at} of a line "word: value   # a note", or null.
export function reading(line, at = 0) {
  const [, body, note = ""] = NOTE.exec(line.replace(/\r$/, ""));
  const colon = body.indexOf(":");
  if (colon < 0 || !body.trim()) return null;
  return { key: plain(body.slice(0, colon)), value: body.slice(colon + 1).trim(), note, at };
}

export class Text {
  constructor(text) {
    this.end = text.includes("\r\n") ? "\r\n" : "\n";
    this.lines = text.replace(/\r\n/g, "\n").split("\n");
  }

  toString() {
    return this.lines.join(this.end);
  }

  all(from = 0, to = this.lines.length) {
    return this.lines.map((line, at) => at >= from && at < to ? reading(line, at) : null).filter(Boolean);
  }

  find(key, from, to) {
    return this.all(from, to).find(line => line.key === plain(key)) ?? null;
  }

  get(key, other = "") {
    return this.find(key)?.value ?? other;
  }

  // The line of key, or a new one after the last of those in after. An empty value takes it away.
  set(key, value, after = [], from = 0, to = this.lines.length) {
    const line = this.find(key, from, to);
    if (value === "" || value === null) {
      if (line) this.lines.splice(line.at, 1);
    } else if (line) this.write(line.at, `${this.wordOf(line.at)}: ${value}`, line.note);
    else {
      const near = this.all(from, to).filter(one => after.includes(one.key)).pop();
      this.insert(near ? near.at + 1 : from ? to : this.last(), `${key}: ${value}`);
    }
    return this;
  }

  wordOf(at) {
    return this.lines[at].slice(0, this.lines[at].indexOf(":")).trimEnd();
  }

  // The note stays where it was, if there is room.
  write(at, text, note = "") {
    const column = note ? this.lines[at].length - note.trimStart().length : 0;
    this.lines[at] = note ? `${text.padEnd(Math.max(column, text.length + 2))}${note.trim()}` : text;
  }

  insert(at, line) {
    this.lines.splice(at, 0, line);
  }

  remove(at) {
    this.lines.splice(at, 1);
  }

  last() {                     // Before the blanks at its end.
    let at = this.lines.length;
    while (at && !this.lines[at - 1].trim()) at--;
    return at;
  }
}

// ---- The rounds of a fight: [[{name, count}] of each group].
export function readRound(value) {
  return value.split(/\s+then\s+|\//i).map(group => group.split(",").map(one => {
    const times = /^(.*?)\s+x\s*(\d+)\s*$/i.exec(one);
    return times ? { name: times[1].trim(), count: Number(times[2]) } : { name: one.trim(), count: 1 };
  }).filter(one => one.name));
}

export function writeRound(groups) {
  return groups.filter(group => group.length)
    .map(group => group.map(one => one.count > 1 ? `${one.name} x${one.count}` : one.name).join(", ")).join(" then ");
}

// ---- A line of a scene: {frame, words, note, at}. frame is null in those that are of all of it.
export function sceneLine(line, at = 0) {
  const [, body, note = ""] = NOTE.exec(line.replace(/\r$/, ""));
  const words = body.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const frame = /^\d+$/.test(words[0]) ? Number(words.shift()) : null;
  return { frame, words, note, at };
}

export function number(value) {      // As a person writes it.
  return String(Math.round(value * 100) / 100 + 0);
}
