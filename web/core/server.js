// What the page asks of the editor's server, with the key that it was opened with.
let key = "";

export function takeKey() {
  key = location.hash.slice(1) || sessionStorage.getItem("key") || "";
  if (!key) return false;
  sessionStorage.setItem("key", key);
  history.replaceState(null, "", location.pathname);
  return true;
}

class Refused extends Error {}

export async function request(path, given = {}) {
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

// One of the things that desk/desk.py does, by its name.
export async function server(action, given = {}) {
  const answer = await request(`/do/${action}`, { method: "POST", body: JSON.stringify(given) });
  return answer.json();
}

export async function gameFile(name) {
  const answer = await request(`/file?name=${encodeURIComponent(name)}`);
  return new Uint8Array(await answer.arrayBuffer());
}
