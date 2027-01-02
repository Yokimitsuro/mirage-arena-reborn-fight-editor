// The motions of a boss or an enemy (.pam): how each of its bones moves.
import { text, view } from "./archive.js";

const TABLE = 16, ROW = 16, HEAD = 12;
const MOTION_STEPS = 30;                   // A second, unless the motion says another number.
const WAITING = ["010", "011", "001", "002"];        // By the numbers that they give it.
// In the order of the file: place, angles and size, each with its three ways. A bone has them as angles, place, size.
export const CHANNELS = [3, 4, 5, 0, 1, 2, 6, 7, 8];
const STILL = 0x8000;                      // Of a bone: it stays as it was made.

// [{name}]: each is read when it is needed (readMotion), into the same one.
export function readMotions(bytes) {
  const data = view(bytes), motions = [];
  for (let i = 0; i < data.getUint32(4, true); i++) {
    const row = TABLE + i * ROW, at = data.getUint32(row, true);
    if (at) motions.push({ name: text(bytes, row + 4, 12), at, bytes });
  }
  return motions;
}

// It puts in it {frames, rate, bones: [[nine channels: {times, values} or null] or null]}.
export function readMotion(motion) {
  if (motion.bones) return motion;
  const data = view(motion.bytes), { at } = motion, count = data.getUint16(at + 6, true);
  motion.rate = motion.bytes[at + 2] || MOTION_STEPS;
  motion.frames = data.getUint16(at + 8, true);
  const reader = new Channels(data, at + HEAD + 2 * count, motion.frames);
  motion.bones = Array.from({ length: count }, (_, i) => {
    const flags = data.getUint16(at + HEAD + 2 * i, true);
    const channels = CHANNELS.map((_, bit) => flags >> bit & 1 ? reader.next() : null);
    return flags & STILL ? null : channels;
  });
  return motion;
}

class Channels {                           // One after another, as long as each is.
  constructor(data, at, frames) {
    Object.assign(this, { data, at, frames, wide: frames > 255 ? 2 : 1 });
  }
  frame() {
    const found = this.wide === 2 ? this.data.getUint16(this.at, true) : this.data.getUint8(this.at);
    this.at += this.wide;
    return found;
  }
  next() {
    const { data, frames } = this, high = data.getFloat32(this.at, true), low = data.getFloat32(this.at + 4, true);
    this.at += 8;
    const keys = this.frame(), times = [], values = [];
    if (keys === 1) return { times: [0], values: [high] };
    for (let k = 0; k < keys; k++) {
      times.push(keys === frames ? k : this.frame());          // If there is one for each, it does not say which.
      values.push(low + (high - low) * data.getUint16(this.at, true) / 65535);
      this.at += 2;
    }
    return { times, values };
  }
}

export function valueAt({ times, values }, frame) {
  if (frame <= times[0]) return values[0];
  for (let i = 1; i < times.length; i++) {
    if (frame > times[i]) continue;
    const part = (frame - times[i - 1]) / (times[i] - times[i - 1] || 1);
    return values[i - 1] + (values[i] - values[i - 1]) * part;
  }
  return values[values.length - 1];
}

export function idleOf(motions) {          // The one of waiting, or null.
  const found = WAITING.map(name => motions.find(motion => motion.name === name)).find(Boolean);
  return found ? readMotion(found) : null;
}
