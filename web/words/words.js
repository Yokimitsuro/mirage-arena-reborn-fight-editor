// What the page says, in the language of who uses it.
import { en } from "./en.js";
import { es } from "./es.js";
import { wrongs } from "./es-wrongs.js";

const LANGUAGES = { en, es };
let now = "en";

export const language = () => now;
export function setLanguage(code) {
  const short = code.slice(0, 2);          // "es-ES" is Spanish.
  now = short in LANGUAGES ? short : "en";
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
    const [, ...parts] = pattern.exec(text) ?? [];
    if (!pattern.test(text)) continue;
    const given = parts.map((part, i) => [i + 1, part && pattern.inner ? wrongIn(part) : part ?? ""]);
    return put(said, Object.fromEntries(given));
  }
  return text;
}
