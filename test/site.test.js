import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { createHeight } from '../src/height.js';
import { navigation } from '../src/navigation.js';
import { buildLandmarks } from '../src/landmarks.js';
import { buildTerrain } from '../src/terrain.js';
import { addFlora } from '../src/flora.js';
import { sideStep, waypoints } from '../src/itinerary.js';
import { cable, stairs, road, west, belts } from '../src/plan.js';

const b = readFileSync(new URL('../public/terrain.bin', import.meta.url));
const { height, raw } = createHeight(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const scene = new T.Scene(),
  site = buildLandmarks({ scene, height });
const nav = navigation({ ...site, height });
const stats = buildTerrain({ scene, height, raw, stone: new T.Texture() });
addFlora(scene, height);
scene.updateMatrixWorld(true);
test('Datum, 999 risers and a navigable natural opening', () => {
  assert.equal(b.length, 1537 ** 2 * 2);
  assert(raw(0, 0) > 30 && raw(0, 0) < 48);
  assert(stats.triangles > 380000);
  const steps = stairs.path.filter((p) => p.step !== undefined);
  assert.equal(steps.length, 999);
  assert.equal(stairs.path.filter((p) => p.id?.startsWith('rest')).length, 5);
  assert.equal(road.path.filter((p) => p.turn).length, 99);
  assert.equal(belts.path.length, 7 * 68 + 1);
  assert(Math.abs(west.path.filter((p) => p.glass).at(-1).s - west.at.glass.s - 60) < 1.3);
  const walls = scene.children.filter((o) => o.name.startsWith('天门洞 ·') && o.isMesh);
  const ray = new T.Raycaster(new T.Vector3(0, 52, -61), new T.Vector3(0, 0, 1), 0, 150);
  assert.equal(ray.intersectObjects(walls).length, 0);
  ray.ray.origin.x = 46;
  assert(ray.intersectObjects(walls).length > 0);
});
test('All viewpoints above footings, unique IDs and safe transfer paths', () => {
  assert(site.views.length >= 21);
  assert.equal(new Set(site.views.map((v) => v.id)).size, site.views.length);
  let last = new T.Vector3(...site.views.at(-1).eye);
  for (const v of site.views) {
    const p = new T.Vector3(...v.eye);
    assert(p.y >= nav.clearance(p.x, p.z), v.id + ' below surface');
    const f = nav.fly(last, p);
    for (let j = 0; j <= 40; j++) {
      const q = f(j / 40, new T.Vector3());
      assert(q.y >= nav.clearance(q.x, q.z));
    }
    last = p;
  }
});
test('Route stations, cabin and 99-turn road', () => {
  const paths = site.trails;
  assert.equal(paths.length, 6);
  assert(paths[0].length > 5410 && paths[0].length < 5480);
  assert.equal(Math.round(paths[5].length), 10770);
  for (const [i, t] of paths.entries()) {
    const route = navigation({ ...site, height, walk: t.walk });
    assert(Math.abs(t.length - route.length) < 1e-6);
    const marks = waypoints(t);
    assert.equal(marks[0].t, 0);
    assert.equal(marks.at(-1).t, 1);
    for (let j = 1; j < marks.length; j++) assert(marks[j].t > marks[j - 1].t);
    if (i === 0 || i === 3) {
      assert(t.exit > 2200 && t.exit < 2300);
      for (let d = 0; d < t.exit; d += 2.35) {
        const point = route.footing(d);
        site.ride(point);
        assert(point.distanceTo(scene.getObjectByName('快线 · 观景舱').position) < 0.001);
      }
    }
  }
  site.ride(null);
  scene.updateMatrixWorld(true);
});
test('Full headroom on both sides, in both directions, including upper transfer and cableway', (t) => {
  // Partition the actual generated triangles, including plants and terrain,
  // into a narrow corridor. Each test volume spans a walker from shin to head.
  const grid = new Map(),
    key = (i, j) => i + 4096 * j;
  const problems = new Map();
  let samples = 0,
    triangles = 0;
  function add(p, w, dy = 0.31, top = 1.98) {
    const box = new T.Box3(
      new T.Vector3(p.x - w, p.y + dy, p.z - w),
      new T.Vector3(p.x + w, p.y + top, p.z + w),
    );
    for (let i = Math.floor(box.min.x / 3); i <= Math.floor(box.max.x / 3); i++)
      for (let j = Math.floor(box.min.z / 3); j <= Math.floor(box.max.z / 3); j++) {
        const k = key(i, j);
        if (!grid.has(k)) grid.set(k, { lo: Infinity, hi: -Infinity, tests: [] });
        const cell = grid.get(k);
        cell.lo = Math.min(cell.lo, box.min.y);
        cell.hi = Math.max(cell.hi, box.max.y);
        cell.tests.push(box);
      }
    samples++;
  }
  for (const trail of [site.trails[0], site.trails[5]]) {
    const path = navigation({ ...site, height, walk: trail.walk });
    if (trail.entry !== null) {
      // The passenger hull, including the roof, passes beneath the hangers.
      for (let d = 0; d < trail.exit; d += 1.14) add(path.footing(d), 2.083, 0.047, 2.72);
    }
    for (let d = 0; d <= path.length; d += 0.28) {
      for (const offset of [-0.68, -0.34, 0, 0.34, 0.68])
        add(sideStep(path, d, offset, path.footing(d)), 0.228);
    }
  }

  const tri = new T.Triangle(),
    bounds = new T.Box3(),
    m = new T.Matrix4(),
    world = new T.Matrix4();
  const cabin = new T.Box3(new T.Vector3(-0.94, 0.27, -2.19), new T.Vector3(0.94, 2.1, 2.19));
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry,
      index = g.index.array,
      pos = g.attributes.position;
    const car = o.parent.name === '快线 · 观景舱';
    for (let j = 0; j < (o.isInstancedMesh ? o.count : 1); j++) {
      world.copy(o.matrixWorld);
      if (o.isInstancedMesh) {
        o.getMatrixAt(j, m);
        world.multiply(m);
      }
      if (car) world.identity();
      for (let k = 0; k < index.length; k += 3) {
        tri.a.fromBufferAttribute(pos, index[k]).applyMatrix4(world);
        tri.b.fromBufferAttribute(pos, index[k + 1]).applyMatrix4(world);
        tri.c.fromBufferAttribute(pos, index[k + 2]).applyMatrix4(world);
        if (car) {
          assert(!cabin.intersectsTriangle(tri), o.name);
          continue;
        }
        bounds.makeEmpty().expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c);
        triangles++;
        if (
          bounds.min.x > 200 ||
          bounds.max.x < -1254 ||
          bounds.min.z > 1000 ||
          bounds.max.z < -2630
        )
          continue;
        for (let a = Math.floor(bounds.min.x / 3); a <= Math.floor(bounds.max.x / 3); a++)
          for (let b = Math.floor(bounds.min.z / 3); b <= Math.floor(bounds.max.z / 3); b++) {
            const cell = grid.get(key(a, b));
            if (!cell || cell.lo > bounds.max.y || cell.hi < bounds.min.y) continue;
            for (const box of cell.tests) {
              if (!box.intersectsBox(bounds) || !box.intersectsTriangle(tri)) continue;
              const point = box.min.toArray().map(Math.round);
              const label = o.name + ' ' + point.map((v) => Math.floor(v / 4)).join(' ');
              if (!problems.has(label))
                problems.set(label, [o.name, point, tri.a.toArray().map((v) => v.toFixed(3))]);
            }
          }
      }
    }
  });
  t.diagnostic(
    samples + ' probe boxes, ' + triangles + ' triangles, ' + problems.size + ' conflicts',
  );

  assert.equal(problems.size, 0, JSON.stringify([...problems.values()].slice(0, 22)));
});

test('Treads support both sides of every footpath and the full road', (t) => {
  const parse = new Map(),
    key = (a, b) => a + 4096 * b;
  const pt = new T.Vector3(),
    a = new T.Vector3(),
    b = a.clone(),
    c = a.clone();
  scene.traverse((o) => {
    if (!o.isMesh || !/· 路面/.test(o.name)) return;
    const g = o.geometry,
      p = g.attributes.position,
      index = g.index.array,
      n = g.attributes.normal;
    for (let k = 0; k < index.length; k += 3) {
      if (n.getY(index[k]) < 0.71) continue;
      a.fromBufferAttribute(p, index[k]);
      b.fromBufferAttribute(p, index[k + 1]);
      c.fromBufferAttribute(p, index[k + 2]);
      for (
        let i = Math.floor(Math.min(a.x, b.x, c.x) / 3);
        i <= Math.floor(Math.max(a.x, b.x, c.x) / 3);
        i++
      ) {
        for (
          let j = Math.floor(Math.min(a.z, b.z, c.z) / 3);
          j <= Math.floor(Math.max(a.z, b.z, c.z) / 3);
          j++
        ) {
          const id = key(i, j);
          if (!parse.has(id)) parse.set(id, []);
          parse.get(id).push(new T.Triangle(a.clone(), b.clone(), c.clone()));
        }
      }
    }
  });
  const ray = new T.Ray(new T.Vector3(), new T.Vector3(0, -1, 0));
  let samples = 0,
    missing = [];
  for (const trail of [site.trails[0], site.trails[5]]) {
    const path = navigation({ ...site, height, walk: trail.walk });
    for (let d = 0.09; d < path.length - 0.09; d += 0.27)
      for (const shift of [-0.68, 0, 0.68]) {
        const q = sideStep(path, d, shift, path.footing(d));
        if (trail.entry != null && d <= trail.exit) continue;
        const cell = parse.get(key(Math.floor(q.x / 3), Math.floor(q.z / 3))) ?? [];
        ray.origin.copy(q);
        ray.origin.y += 0.27;
        const found = cell.some(
          ({ a, b, c }) =>
            ray.intersectTriangle(a, b, c, false, pt) && Math.abs(pt.y - q.y) < 0.235,
        );
        samples++;
        if (!found) missing.push([d, shift, q.toArray()]);
      }
  }
  t.diagnostic(samples + ' floor probes, ' + missing.length + ' gaps');
  assert.equal(missing.length, 0, JSON.stringify(missing.slice(0, 5)));
});
