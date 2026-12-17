// Y-up; a positive heading turns right from the window.
export const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
const smooth = (a, b, x) => {
  let t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export function clock(t) {
  let m = Math.floor(((t % 1440) + 1440) % 1440);
  return [Math.floor(m / 60), m % 60].map((x) => String(x).padStart(2, '0')).join(':');
}
export function solar(t) {
  let angle = ((t - 12) * Math.PI) / 13.6,
    alt = Math.cos(angle),
    day = smooth(-0.12, 0.19, alt);
  return { day, golden: 1 - smooth(0.2, 0.72, alt), x: 0.149 * Math.sin(angle), y: alt * 0.812, alt };
}
export const poses = [
  [0, 1.39, 5.01, 0, -0.105, 1], // room
  [0.09, 1.48, 0.9, 0.033, 0.078, 1.08], // window
  [0.86, 1.14, 3.32, -1.49, -0.62, 0.94], // table
  [-0.182, 1.157, 2.39, 1.005, -0.458, 1.05], // vinyl
  [-0.04, 1.54, 0.67, 3.14159, -0.175, 1.1], // entry
];
const obstacles = [
  [-1.124, 1.861, 0.5, 1.08, 0.19],
  [1.553, 0.985, 0.7, 0.26, 0.18],
  [2.24, 1.33, 0.18, 1.02, 0],
  [2.15, 3.83, 0.265, 0.76, 0],
  [-2.27, 4.63, 0.19, 0.676, 0],
  [-2.27, 1.5, 0.178, 1.36, 0],
  [0.815, 5.42, 0.99, 0.23, 0],
];
const discs = [
  [-0.12, 3.21, 0.558],
  [0.791, 3.735, 0.176],
  [0.822, 1.802, 0.259],
  [-0.818, 0.415, 0.22],
  [-1.995, 3.481, 0.255],
];
const R = 0.154;
export function valid(x, z) {
  if (x < -2.18 || x > 2.18 || z < 0.38 || z > 5.24 || (Math.abs(x) > 0.935 && z < 0.958)) return false;
  for (const [cx, cz, r] of discs) if ((x - cx) ** 2 + (z - cz) ** 2 < (r + R) ** 2 - 1e-9) return false;
  for (const [cx, cz, w, d, a] of obstacles) {
    const c = Math.cos(a),
      s = Math.sin(a),
      dx = x - cx,
      dz = z - cz;
    if (
      Math.max(0, Math.abs(c * dx + s * dz) - w) ** 2 + Math.max(0, Math.abs(-s * dx + c * dz) - d) ** 2 <
      R * R
    )
      return false;
  }
  return true;
}
export function move(p, dx, dz) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.022));
  dx /= n;
  dz /= n;
  for (let i = 0; i < n; i++) {
    if (valid(p.x + dx, p.z + dz)) {
      p.x += dx;
      p.z += dz;
      continue;
    }
    let slid = false;
    for (const [cx, cz, r] of discs) {
      const a = p.x + dx - cx,
        b = p.z + dz - cz,
        disc = Math.hypot(a, b);
      if (disc >= r + R || disc < 0.0001) continue;
      const x = cx + ((r + R + 0.00001) * a) / disc,
        z = cz + ((r + R + 0.00001) * b) / disc;
      if (valid(x, z)) {
        p.x = x;
        p.z = z;
        slid = true;
        break;
      }
    }
    if (slid) continue;
    if (valid(p.x + dx, p.z)) p.x += dx;
    if (valid(p.x, p.z + dz)) p.z += dz;
  }
}
