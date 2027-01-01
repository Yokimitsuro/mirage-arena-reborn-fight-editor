// Places on the floor of a map.
const LEVEL = 1e-6;                        // A floor that is flatter than this, seen from above, is a wall.

// As fightkit's new_places puts them: the players at one side, the enemies in two circles.
export function placesRound([x, y, z], radius, height = 0) {
  const ring = (share, count) => Array.from({ length: count }, (_, i) => {
    const turn = 2 * Math.PI * i / count + Math.PI / 2;
    return [x + radius * share * Math.sin(turn), y + height, z + radius * share * Math.cos(turn), turn];
  });
  return {
    players: [0, -3, 3].map(aside => [x + aside, y + height, z + radius * 0.8, Math.PI]),
    enemies: [...ring(0.4, 4), ...ring(0.8, 6)],
  };
}

// The height of the floor there: the highest, up to near. null if there is none.
export function floorUnder(floors, x, z, near = Infinity) {
  let best = null;
  for (const points of floors) {
    if (points.length < 3 || !isInside(points, x, z)) continue;
    const y = heightAt(points, x, z);
    if (y !== null && y <= near && (best === null || y > best)) best = y;
  }
  return best;
}

function isInside(points, x, z) {
  let inside = false;
  points.forEach(([ax, , az], i) => {
    const [bx, , bz] = points.at(i - 1);
    if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
  });
  return inside;
}

function heightAt([a, b, c], x, z) {       // Of the plane of its first three corners.
  const [ux, uy, uz] = [0, 1, 2].map(k => b[k] - a[k]), [vx, vy, vz] = [0, 1, 2].map(k => c[k] - a[k]);
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  return Math.abs(ny) < LEVEL ? null : a[1] - (nx * (x - a[0]) + nz * (z - a[2])) / ny;
}
