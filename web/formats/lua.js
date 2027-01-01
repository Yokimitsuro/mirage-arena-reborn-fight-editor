// Lua by its words: enough for the page to color a script, to say what is wrong with it
// (lua-grammar.js) and to change by hand what is only numbers (lua-outline.js).
const WORDS = new Set([
  "and", "break", "do", "else", "elseif", "end", "false", "for", "function", "if", "in", "local", "nil", "not", "or", "repeat",
  "return", "then", "true", "until", "while",
]);
// What there can be, in the order in which it is tried.
const KINDS = {
  blank: /\s+/,
  note: /--\[(?<n>=*)\[[\s\S]*?(?:\]\k<n>\]|$)|--[^\n]*/,
  name: /[A-Za-z_]\w*/,
  number: /0[xX][\da-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/,
  string: /"(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?/,
  long: /\[(?<s>=*)\[[\s\S]*?(?:\]\k<s>\]|$)/,
  sign: /\.\.\.|\.\.|==|~=|<=|>=|[-+*/%^#<>=(){}[\];:,.]/,
  strange: /[\s\S]/,
};
const TOKEN = new RegExp(Object.entries(KINDS).map(([kind, { source }]) => `(?<${kind}>${source})`).join("|"), "g");

export function tokens(text) {             // [{kind, text, start, end, line}], the blanks and notes too.
  const found = [];
  let line = 1;
  for (const { 0: whole, index, groups } of text.matchAll(TOKEN)) {
    let kind = Object.keys(KINDS).find(one => groups[one] !== undefined);
    if (kind === "name" && WORDS.has(whole)) kind = "word";
    else if (kind === "long") kind = "string";
    found.push({ kind, text: whole, start: index, end: index + whole.length, line });
    line += whole.split("\n").length - 1;
  }
  return found;
}

export function code(text) {               // The same without what it does nothing with.
  return tokens(text).filter(({ kind }) => kind !== "blank" && kind !== "note");
}
