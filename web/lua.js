// Lua, enough of it to say what is wrong with a script before the game does, and to change by
// hand what is only numbers: his health, and how often he does each thing.
const WORDS = new Set("and break do else elseif end false for function if in local nil not or repeat return then true until while".split(" "));
const TOKEN = /(\s+)|(--\[(=*)\[[\s\S]*?(?:\]\3\]|$)|--[^\n]*)|([A-Za-z_]\w*)|(0[xX][\da-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)|("(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?)|(\[(=*)\[[\s\S]*?(?:\]\8\]|$))|(\.\.\.|\.\.|==|~=|<=|>=|[-+*/%^#<>=(){}[\];:,.])|([\s\S])/g;

export function tokens(text) {             // [{kind, text, start, end, line}], the blanks and notes too.
  const found = [];
  let line = 1;
  for (const match of text.matchAll(TOKEN)) {
    const [whole, blank, note, , name, number, string, long, , sign] = match;
    const kind = blank ? "blank" : note !== undefined ? "note" : name ? (WORDS.has(name) ? "word" : "name") : number ? "number" : string || long ? "string" : sign ? "sign" : "strange";
    found.push({ kind, text: whole, start: match.index, end: match.index + whole.length, line });
    for (const letter of whole) if (letter === "\n") line++;
  }
  return found;
}

class Mistake extends Error {
  constructor(line, code, given) { super(code); Object.assign(this, { line, code, given }); }
}

const BEFORE = new Set(["-", "not", "#"]);
const POWER = { or: [1, 1], and: [2, 2], "<": [3, 3], ">": [3, 3], "<=": [3, 3], ">=": [3, 3], "~=": [3, 3], "==": [3, 3], "..": [5, 4], "+": [6, 6], "-": [6, 6], "*": [7, 7], "/": [7, 7], "%": [7, 7], "^": [10, 9] };

class Reader {                             // Lua 5.1's own grammar. Nothing comes of it but its mistakes.
  constructor(list) {
    this.list = list.filter(({ kind }) => kind !== "blank" && kind !== "note");
    this.at = 0;
    this.last = list.length ? list[list.length - 1].line : 1;
    for (const one of this.list)
      if (one.kind === "strange") throw new Mistake(one.line, "strange", { word: one.text });
      else if (one.kind === "string" && !/^(\[(=*)\[[\s\S]*\]\2\]|(["'])[\s\S]*\3)$/.test(one.text) || one.text === '"' || one.text === "'") throw new Mistake(one.line, "openString");
  }
  get now() { return this.list[this.at]; }
  is(text) { return this.now?.text === text && this.now.kind !== "string"; }
  take(text) { if (!this.is(text)) return false; this.at++; return true; }
  need(text, opened) {
    if (this.take(text)) return;
    const line = this.now?.line ?? this.last;
    throw new Mistake(line, opened ? "notClosed" : "expected", { word: text, found: this.now?.text ?? "", open: opened?.text, from: opened?.line });
  }
  name() {
    if (this.now?.kind !== "name") throw new Mistake(this.now?.line ?? this.last, "needsName", { found: this.now?.text ?? "" });
    this.at++;
  }

  all() {
    this.block();
    if (this.now) throw new Mistake(this.now.line, "leftOver", { found: this.now.text });
  }
  block() {
    while (this.now && !["end", "else", "elseif", "until"].some(word => this.is(word))) {
      const last = this.is("return") || this.is("break");
      this.statement();
      this.take(";");
      if (last) return;
    }
  }
  statement() {
    const first = this.now;
    if (this.take("if")) {
      do { this.expression(); this.need("then"); this.block(); } while (this.take("elseif"));
      if (this.take("else")) this.block();
      this.need("end", first);
    } else if (this.take("while")) { this.expression(); this.need("do"); this.block(); this.need("end", first); }
    else if (this.take("do")) { this.block(); this.need("end", first); }
    else if (this.take("repeat")) { this.block(); this.need("until", first); this.expression(); }
    else if (this.take("for")) {
      this.name();
      if (this.take("=")) { this.expression(); this.need(","); this.expression(); if (this.take(",")) this.expression(); }
      else { while (this.take(",")) this.name(); this.need("in"); this.expressions(); }
      this.need("do"); this.block(); this.need("end", first);
    } else if (this.take("function")) {
      this.name();
      while (this.take(".")) this.name();
      if (this.take(":")) this.name();
      this.body(first);
    } else if (this.take("local")) {
      if (this.take("function")) { this.name(); this.body(first); return; }
      do this.name(); while (this.take(","));
      if (this.take("=")) this.expressions();
    } else if (this.take("return")) { if (this.now && !["end", "else", "elseif", "until", ";"].some(word => this.is(word))) this.expressions(); }
    else if (!this.take("break")) {
      const calls = this.suffixed();
      if (this.is("=") || this.is(",")) {
        if (calls) throw new Mistake(first.line, "cannotGive");
        while (this.take(",")) if (this.suffixed()) throw new Mistake(first.line, "cannotGive");
        this.need("=");
        this.expressions();
      } else if (!calls) throw new Mistake(first.line, "doesNothing", { found: first.text });
    }
  }
  body(first) {
    const open = this.now;
    this.need("(");
    if (!this.is(")")) do { if (this.take("...")) break; this.name(); } while (this.take(","));
    this.need(")", open);
    this.block();
    this.need("end", first);
  }
  expressions() { do this.expression(); while (this.take(",")); }
  suffixed() {                             // Whether it ends in a call.
    const open = this.now;
    if (this.take("(")) { this.expression(); this.need(")", open); } else this.name();
    for (let calls = false; ;) {
      const next = this.now;
      if (this.take(".")) { this.name(); calls = false; }
      else if (this.take("[")) { this.expression(); this.need("]", next); calls = false; }
      else if (this.take(":")) { this.name(); this.given(true); calls = true; }
      else if (this.given(false)) calls = true;
      else return calls;
    }
  }
  given(must) {
    const open = this.now;
    if (open?.kind === "string") { this.at++; return true; }
    if (this.is("{")) { this.table(); return true; }
    if (this.take("(")) { if (!this.is(")")) this.expressions(); this.need(")", open); return true; }
    if (must) this.need("(");
    return false;
  }
  table() {
    const open = this.now;
    this.need("{");
    while (!this.is("}")) {
      const square = this.now;
      if (this.take("[")) { this.expression(); this.need("]", square); this.need("="); this.expression(); }
      else {
        const next = this.list[this.at + 1];
        if (this.now?.kind === "name" && next?.text === "=" && next.kind === "sign") this.at += 2;
        this.expression();
      }
      if (!this.take(",") && !this.take(";")) break;
    }
    this.need("}", open);
  }
  expression(least = 0) {
    const first = this.now;
    if (!first) throw new Mistake(this.last, "needsValue", { found: "" });
    if (first.kind !== "string" && BEFORE.has(first.text)) { this.at++; this.expression(8); }
    else if (["number", "string"].includes(first.kind) || ["nil", "true", "false", "..."].includes(first.text)) this.at++;
    else if (this.is("{")) this.table();
    else if (this.take("function")) this.body(first);
    else if (first.kind === "name" || first.text === "(") this.suffixed();
    else throw new Mistake(first.line, "needsValue", { found: first.text });
    for (let power; this.now && this.now.kind !== "string" && (power = POWER[this.now.text]) && power[0] > least;) { this.at++; this.expression(power[1]); }
  }
}

export function mistakes(text) {           // [{line, code, given}]: the first one, as Lua does.
  try { new Reader(tokens(text)).all(); } catch (wrong) {
    if (wrong instanceof Mistake) return [{ line: wrong.line, code: wrong.code, given: wrong.given ?? {} }];
    throw wrong;
  }
  return [];
}

// ---- what a script says without programming

// {values: {health, rest}: {value, start, end}, phases: [{from, open, close, moves: [{name, weight, start, end}], first}],
//  moves: [names of its own], uses: [{line, name}]}, each with where it is in the text.
export function outline(text) {
  const list = tokens(text).filter(({ kind }) => kind !== "blank" && kind !== "note");
  const found = { values: {}, phases: [], moves: [], uses: [] };
  const is = (at, ...texts) => texts.every((one, i) => list[at + i]?.text === one);
  const number = at => list[at]?.kind === "number" ? { value: Number(list[at].text), start: list[at].start, end: list[at].end } : null;
  const string = at => list[at]?.kind === "string" ? list[at].text.slice(1, -1) : null;
  for (let i = 0; i < list.length; i++) {
    if (is(i, "me", ":") && list[i + 2]?.kind === "name") found.uses.push({ line: list[i].line, name: list[i + 2].text, whose: "me" });
    if (is(i, "boss", ".") || is(i, "boss", ":")) {
      const word = list[i + 2]?.text;
      found.uses.push({ line: list[i].line, name: word, whose: "boss" });
      if (["health", "rest"].includes(word) && is(i + 3, "=") && number(i + 4)) found.values[word] = number(i + 4);
      if (word === "move" && is(i + 3, "(") && string(i + 4)) found.moves.push(string(i + 4));
      if (word === "at_health" && is(i + 3, "(") && string(i + 6)) found.uses.push({ line: list[i].line, name: string(i + 6), whose: "moves" });
      if (word === "phase" && is(i + 3, "(") && number(i + 4) && is(i + 5, ",", "{")) found.phases.push(phaseAt(list, i, number, string));
    }
  }
  return found;
}

function phaseAt(list, i, number, string) {
  const phase = { line: list[i].line, start: list[i].start, from: number(i + 4), open: list[i + 6].end, moves: [], simple: true };
  let at = i + 7;
  while (list[at] && list[at].text !== "}") {
    const [name, equal] = [list[at], list[at + 1]];
    if (name.kind !== "name" || equal?.text !== "=") { phase.simple = false; break; }
    let end = at + 2, weight = number(end);
    if (list[end]?.text === "{") {
      for (let deep = 0; list[end]; end++) {
        deep += list[end].text === "{" ? 1 : list[end].text === "}" ? -1 : 0;
        if (list[end].text === "weight" && deep === 1) weight = number(end + 2);
        if (!deep) break;
      }
    }
    if (name.text === "starts_with") phase.first = string(at + 2);
    else phase.moves.push({ name: name.text, line: name.line, weight, start: name.start, end: list[end]?.end ?? name.end });
    at = end + 1;
    if ([",", ";"].includes(list[at]?.text)) at++;
    else if (list[at]?.text !== "}") { phase.simple = false; break; }
  }
  phase.close = list[at]?.start ?? phase.open;
  phase.end = list[at + 1]?.end ?? phase.close;
  return phase;
}
