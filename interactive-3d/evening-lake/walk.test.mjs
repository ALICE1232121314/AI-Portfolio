import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
assert(existsSync('./walk.mjs'), 'need first-person controls');
const { move, solar, clock, poses, valid } = await import('./walk.mjs');
assert.equal(clock(0), '00:00');
assert.equal(clock(1439.9), '23:59');
assert.equal(clock(1440), '00:00');
assert.equal(solar(0).day, 0);
assert.equal(solar(12).day, 1);
assert(solar(8).x < 0 && solar(17).x > 0);
for (let pose of poses) assert(valid(pose[0], pose[2]), 'unsafe ' + pose);
let a = { x: 0, z: poses[0][2] };
for (let i = 0; i < 95; i++) move(a, 0, -0.02);
assert(a.z < 4.1 && Math.hypot(a.x + 0.12, a.z - 3.21) > 0.69);
let p = { x: 1.317, z: poses[0][2] };
for (let i = 0; i < 132; i++) move(p, 0, -0.02);
assert(p.z < 2.42);
for (let i = 0; i < 67; i++) move(p, -0.02, 0);
for (let i = 0; i < 110; i++) move(p, 0, -0.02);
assert(p.z >= 0.3 && p.z < 1);
for (let i = 0; i < 8000; i++) {
  move(p, 0.05 * Math.sin(i / 120), 0.035 * Math.cos(i / 71));
  assert(valid(p.x, p.z), 'invalid ' + JSON.stringify(p));
}
console.log('walk / clock / sun / collisions valid');
