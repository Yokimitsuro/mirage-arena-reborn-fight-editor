// An archive of the game (.arc): a table of entries and what they hold. An entry that holds
// nothing is the name of another file, which the game loads too.
const HEAD = 16, ENTRY = 32, SCRIPT = 0xC0000000;
const FOLDERS = { 0x53534F42: "arc/boss/", 0x45464645: "arc/effect/", 0x4D454E45: "arc/enemy/" };

export function text(bytes, at, most) {
  let end = at;
  while (end < at + most && bytes[end]) end++;
  return String.fromCharCode(...bytes.subarray(at, end));
}

export function view(bytes) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

export function readArchive(bytes) {
  if (text(bytes, 0, 4) !== "ARC") throw new Error("it is not an archive of the game");
  const data = view(bytes), entries = [];
  for (let i = 0; i < data.getUint16(6, true); i++) {
    const at = HEAD + i * ENTRY;
    const kind = data.getUint32(at, true), start = data.getUint32(at + 4, true), size = data.getUint32(at + 8, true);
    const name = text(bytes, at + 16, 16);
    const names = size ? null : kind === SCRIPT ? `lua/${name}` : FOLDERS[kind] ? `${FOLDERS[kind]}${name}.arc` : null;
    entries.push({ name, names, data: bytes.subarray(start, start + size) });
  }
  return entries;
}
