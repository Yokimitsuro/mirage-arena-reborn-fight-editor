// What the page says, in the language of who uses it.
import { en } from "./en.js";
import { es, wrongs } from "./es.js";

const LANGUAGES = { en, es };
let now = "en";

export const language = () => now;
export function setLanguage(code) {
  now = code in LANGUAGES ? code : "en";
  document.documentElement.lang = now;
}

const put = (text, given) => text.replace(/\{(\w+)\}/g, (whole, name) => given?.[name] ?? whole);
export function t(key, given) {
  return put(LANGUAGES[now][key] ?? en[key] ?? key, given);
}

// What FightKit says is wrong, which it says in English. What has no words here stays as it is.
export function wrongIn(text) {
  if (text?.said) return text.text;        // One that the page itself has found.
  text = text?.text ?? text;
  if (now === "en") return text;
  for (const [pattern, said] of wrongs) {
    const found = pattern.exec(text);
    if (found) return put(said, Object.fromEntries(found.slice(1).map((part, i) => [i + 1, part && pattern.inner ? wrongIn(part) : part ?? ""])));
  }
  return text;
}
