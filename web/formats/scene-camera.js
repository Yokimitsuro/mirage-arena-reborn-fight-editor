// What the cameras of a scene see at each frame, and places said about somebody.

const VALUES = 8;                          // Of a view: where it is, what it sees, the angle and the tilt.

export function cameraAt(scene, frame) {
  return scene.cameras.filter(camera => camera.keys[0].frame <= frame).pop() ?? scene.cameras[0] ?? null;
}

export function viewAt(camera, frame) {
  const times = camera.keys.map(key => key.frame);
  const rows = camera.keys.map(key => [...key.from, ...key.sees, key.angle, key.tilt]);
  const now = Array.from({ length: VALUES }, (_, k) => curve(times, rows.map(row => row[k]), frame));
  return { from: now.slice(0, 3), sees: now.slice(3, 6), angle: now[6], tilt: now[7] };
}

// Between two keys, as the game goes (BossSceneFile.h, PutCurve): it neither stops at one nor goes past it.
export function curve(times, points, time) {
  const last = times.length - 1;
  if (last < 1 || time <= times[0]) return points[0];
  if (time >= times[last]) return points[last];
  const pace = i => (points[i + 1] - points[i]) / (times[i + 1] - times[i]);
  const slope = i => {
    if (i === 0) return pace(0);
    if (i === last) return pace(last - 1);
    const before = pace(i - 1), after = pace(i);
    if (before * after <= 0) return 0;
    const most = 3 * Math.min(Math.abs(before), Math.abs(after));
    const whole = (points[i + 1] - points[i - 1]) / (times[i + 1] - times[i - 1]);
    return Math.max(-most, Math.min(most, whole));
  };
  let i = 0;
  while (time > times[i + 1]) i++;
  const long = times[i + 1] - times[i], u = (time - times[i]) / long, v = 1 - u;
  const a = points[i], d = points[i + 1];            // Its handles are at a third of the way.
  const b = a + slope(i) * long / 3, c = d - slope(i + 1) * long / 3;
  return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d;
}

// Places about somebody, and back. who: [x, y, z, turn]
export function toMap([px, py, pz, turn], [x, y, z]) {
  const c = Math.cos(turn), s = Math.sin(turn);
  return [px + c * x + s * z, py + y, pz - s * x + c * z];
}
export function fromMap([px, py, pz, turn], [x, y, z]) {
  const c = Math.cos(turn), s = Math.sin(turn), [dx, dy, dz] = [x - px, y - py, z - pz];
  return [c * dx - s * dz, dy, s * dx + c * dz];
}
