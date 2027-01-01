// Where the page is, and going elsewhere. Who shows each place is said by main.js, so that any
// page can send to another without knowing them all.
export const now = {
  name: null,                              // A file, "boss <his name>", "map <its name>" or a page's.
  given: null,                             // What the one who sends there says: a line, a map.
  asText: false,                           // Whether files are seen as they are written.
};

let show = () => {};
export function shownBy(action) {
  show = action;
}

export function go(name, given = null) {
  Object.assign(now, { name, given });
  show();
}
export function goAsText(asText) {
  now.asText = asText;
  show();
}

// All of the page again: another language, another mod or none.
export function startAgain(where = { name: null, asText: false }) {
  document.getElementById("page").replaceChildren();
  Object.assign(now, where);
  show();
}
