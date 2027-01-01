"""The first lines of mod.yml: what the mod manager shows. The rest of it stays as it is."""
import json
import re

HEAD = ("title", "originalAuthor", "description")


def read_head(path):
    found = dict.fromkeys(HEAD, "")
    for line in path.read_text("utf-8-sig").splitlines() if path.exists() else []:
        key, colon, value = line.partition(":")
        if colon and key in found:
            found[key] = unquoted(value.strip())
    return found


def unquoted(value):
    if not value.startswith('"'):
        return value.strip("'")
    try:
        return json.loads(value)
    except ValueError:
        return value.strip('"')


def write_head(path, given):
    old = path.read_text("utf-8-sig") if path.exists() else ""
    listed = re.search(r"(?m)^assets:", old)
    before, after = (old[:listed.start()], old[listed.start():]) if listed else (old, "")
    kept = [line for line in before.splitlines() if line.partition(":")[0] not in (*HEAD, "game") and line.strip()]
    lines = [f"{key}: {json.dumps(' '.join(str(given.get(key, '')).split()), ensure_ascii=False)}" for key in HEAD]
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(lines + ["game: bbs"] + kept) + "\n" + after, encoding="utf-8", newline="\n")
