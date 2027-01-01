// Lua 5.1's own grammar, to say what is wrong with a script before the game does.
import { code, tokens } from "./lua.js";

const ENDS_BLOCK = ["end", "else", "elseif", "until"];
const BEFORE = new Set(["-", "not", "#"]);           // What goes before only one value.
const BEFORE_POWER = 8;
const POWER = {                                      // How strongly each holds what it has before and after.
  or: [1, 1], and: [2, 2],
  "<": [3, 3], ">": [3, 3], "<=": [3, 3], ">=": [3, 3], "~=": [3, 3], "==": [3, 3],
  "..": [5, 4], "+": [6, 6], "-": [6, 6], "*": [7, 7], "/": [7, 7], "%": [7, 7], "^": [10, 9],
};
const WHOLE_STRING = /^(\[(=*)\[[\s\S]*\]\2\]|(["'])[\s\S]*\3)$/;

// [{line, code, given}]: the first one, as Lua does. Each code has its words in words/: lua_<code>.
export function mistakes(text) {
  try {
    new Reader(text).all();
  } catch (wrong) {
    if (wrong instanceof Mistake) return [{ line: wrong.line, code: wrong.code, given: wrong.given ?? {} }];
    throw wrong;
  }
  return [];
}

class Mistake extends Error {
  constructor(line, code, given) {
    super(code);
    Object.assign(this, { line, code, given });
  }
}

class Reader {                             // Nothing comes of it but its mistakes.
  constructor(text) {
    this.list = code(text);
    this.at = 0;
    this.lastLine = tokens(text).at(-1)?.line ?? 1;
    for (const { kind, line, text: word } of this.list) {
      if (kind === "strange") throw new Mistake(line, "strange", { word });
      if (kind === "string" && !WHOLE_STRING.test(word) || word === '"' || word === "'") throw new Mistake(line, "openString");
    }
  }

  // ---- what comes now

  get now() {
    return this.list[this.at];
  }
  is(text) {
    return this.now?.text === text && this.now.kind !== "string";
  }
  take(text) {
    if (!this.is(text)) return false;
    this.at++;
    return true;
  }
  need(text, opened) {                     // opened: what it closes.
    if (this.take(text)) return;
    const given = { word: text, found: this.now?.text ?? "", open: opened?.text, from: opened?.line };
    throw new Mistake(this.now?.line ?? this.lastLine, opened ? "notClosed" : "expected", given);
  }
  name() {
    if (this.now?.kind !== "name") throw new Mistake(this.now?.line ?? this.lastLine, "needsName", { found: this.now?.text ?? "" });
    this.at++;
  }
  endsBlock() {
    return ENDS_BLOCK.some(word => this.is(word));
  }

  // ---- what is done

  all() {
    this.block();
    if (this.now) throw new Mistake(this.now.line, "leftOver", { found: this.now.text });
  }
  block() {
    while (this.now && !this.endsBlock()) {
      const isLast = this.is("return") || this.is("break");
      this.statement();
      this.take(";");
      if (isLast) return;
    }
  }
  blockUntil(word, first) {
    this.block();
    this.need(word, first);
  }

  statement() {
    const first = this.now;
    if (this.take("if")) return this.branches(first);
    if (this.take("while")) {
      this.expression();
      this.need("do");
      return this.blockUntil("end", first);
    }
    if (this.take("do")) return this.blockUntil("end", first);
    if (this.take("repeat")) {
      this.blockUntil("until", first);
      return this.expression();
    }
    if (this.take("for")) return this.loop(first);
    if (this.take("function")) return this.named(first);
    if (this.take("local")) return this.local(first);
    if (this.take("return")) return this.now && !this.endsBlock() && !this.is(";") ? this.expressions() : undefined;
    return this.take("break") ? undefined : this.giveOrCall(first);
  }
  branches(first) {
    do {
      this.expression();
      this.need("then");
      this.block();
    } while (this.take("elseif"));
    if (this.take("else")) this.block();
    this.need("end", first);
  }
  loop(first) {
    this.name();
    if (this.take("=")) {                  // for i = 1, 10, 2 do
      this.expression();
      this.need(",");
      this.expression();
      if (this.take(",")) this.expression();
    } else {                               // for name, one in pairs(all) do
      while (this.take(",")) this.name();
      this.need("in");
      this.expressions();
    }
    this.need("do");
    this.blockUntil("end", first);
  }
  named(first) {                           // function boss.sub:name(given)
    this.name();
    while (this.take(".")) this.name();
    if (this.take(":")) this.name();
    this.body(first);
  }
  local(first) {
    if (this.take("function")) {
      this.name();
      return this.body(first);
    }
    do this.name(); while (this.take(","));
    return this.take("=") ? this.expressions() : undefined;
  }
  giveOrCall(first) {
    const calls = this.suffixed();
    if (!this.is("=") && !this.is(",")) {
      if (!calls) throw new Mistake(first.line, "doesNothing", { found: first.text });
      return;
    }
    if (calls) throw new Mistake(first.line, "cannotGive");
    while (this.take(",")) if (this.suffixed()) throw new Mistake(first.line, "cannotGive");
    this.need("=");
    this.expressions();
  }

  // ---- what has a value

  body(first) {                            // (given, ...) what it does end
    const open = this.now;
    this.need("(");
    if (!this.is(")")) {
      do {
        if (this.take("...")) break;
        this.name();
      } while (this.take(","));
    }
    this.need(")", open);
    this.blockUntil("end", first);
  }
  expressions() {
    do this.expression(); while (this.take(","));
  }
  expression(least = 0) {
    this.value();
    for (;;) {
      const power = this.now && this.now.kind !== "string" ? POWER[this.now.text] : null;
      if (!power || power[0] <= least) return;
      this.at++;
      this.expression(power[1]);
    }
  }
  value() {
    const first = this.now;
    if (!first) throw new Mistake(this.lastLine, "needsValue", { found: "" });
    if (first.kind !== "string" && BEFORE.has(first.text)) {
      this.at++;
      this.expression(BEFORE_POWER);
    } else if (["number", "string"].includes(first.kind) || ["nil", "true", "false", "..."].includes(first.text)) {
      this.at++;
    } else if (this.is("{")) {
      this.table();
    } else if (this.take("function")) {
      this.body(first);
    } else if (first.kind === "name" || first.text === "(") {
      this.suffixed();
    } else {
      throw new Mistake(first.line, "needsValue", { found: first.text });
    }
  }
  suffixed() {                             // one.other[1]:third(4). It gives whether it ends in a call.
    const open = this.now;
    if (this.take("(")) {
      this.expression();
      this.need(")", open);
    } else {
      this.name();
    }
    for (let calls = false; ;) {
      const next = this.now;
      if (this.take(".")) {
        this.name();
        calls = false;
      } else if (this.take("[")) {
        this.expression();
        this.need("]", next);
        calls = false;
      } else if (this.take(":")) {
        this.name();
        if (!this.given()) this.need("(");
        calls = true;
      } else if (this.given()) {
        calls = true;
      } else {
        return calls;
      }
    }
  }
  given() {                                // What a call is given: f(1), f"text" or f{}. Whether there is any.
    const open = this.now;
    if (open?.kind === "string") {
      this.at++;
      return true;
    }
    if (this.is("{")) {
      this.table();
      return true;
    }
    if (!this.take("(")) return false;
    if (!this.is(")")) this.expressions();
    this.need(")", open);
    return true;
  }
  table() {
    const open = this.now;
    this.need("{");
    while (!this.is("}")) {
      const square = this.now, next = this.list[this.at + 1];
      if (this.take("[")) {
        this.expression();
        this.need("]", square);
        this.need("=");
      } else if (square?.kind === "name" && next?.text === "=" && next.kind === "sign") {
        this.at += 2;
      }
      this.expression();
      if (!this.take(",") && !this.take(";")) break;
    }
    this.need("}", open);
  }
}
