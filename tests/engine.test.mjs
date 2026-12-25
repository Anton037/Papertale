// The engine's shapes, matrices and buckets, checked without a graphics card.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as GFX from "../src/engine/index.js";

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const square = (x, y, s) => {
  const p = new GFX.Shape();
  p.moveTo(x, y);
  p.lineTo(x + s, y);
  p.lineTo(x + s, y + s);
  p.lineTo(x, y + s);
  return p;
};
/** The volume inside a closed surface: right only if every triangle faces outward and none is missing. */
function volume(g) {
  const p = g.attributes.position.array;
  let v = 0;
  for (let i = 0; i < g.index.length; i += 3) {
    const [a, b, c] = [g.index[i] * 3, g.index[i + 1] * 3, g.index[i + 2] * 3];
    v +=
      p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) -
      p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) +
      p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
  }
  return v / 6;
}
/** Every normal points to the side its triangle faces. */
function normalsFit(g) {
  const p = g.attributes.position.array,
    n = g.attributes.normal.array;
  for (let i = 0; i < g.index.length; i += 3) {
    const [a, b, c] = [g.index[i] * 3, g.index[i + 1] * 3, g.index[i + 2] * 3];
    const u = [0, 1, 2].map((k) => p[b + k] - p[a + k]),
      w = [0, 1, 2].map((k) => p[c + k] - p[a + k]);
    const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    for (const v of [a, b, c]) if (f[0] * n[v] + f[1] * n[v + 1] + f[2] * n[v + 2] < -1e-9) return false;
  }
  return true;
}

test("card is a closed body whichever way its outline is drawn, with holes cut out", () => {
  const s = square(0, 0, 4);
  s.holes.push(square(1, 1, 1));
  near(volume(new GFX.ExtrudeGeometry(s, { depth: 0.5 })), 7.5, 1e-5);
  const back = square(0, 0, 4);
  back.points.reverse();
  const hole = square(1, 1, 1);
  hole.points.reverse();
  back.holes.push(hole);
  const g = new GFX.ExtrudeGeometry(back, { depth: 0.5 });
  near(volume(g), 7.5, 1e-5);
  assert.ok(normalsFit(g));
  assert.equal(g.groups.length, 2);
  assert.equal(g.groups[0].count + g.groups[1].count, g.index.length);
});

test("a bevel makes card thicker and wider at its waist", () => {
  const g = new GFX.ExtrudeGeometry(square(0, 0, 1), { depth: 0.2, bevelThickness: 0.1, bevelSize: 0.05 });
  const { box } = g.bounds();
  near(box.min.z, -0.1);
  near(box.max.z, 0.3);
  near(box.min.x, -0.05);
  near(box.max.y, 1.05);
  assert.ok(volume(g) > 0.2 * 1.1 * 1.1);
  assert.ok(normalsFit(g));
});

test("the solids are closed and face outward", () => {
  near(volume(new GFX.BoxGeometry(1, 2, 3)), 6, 1e-5);
  near(volume(new GFX.OctahedronGeometry(1)), 4 / 3, 1e-5);
  const ball = volume(new GFX.IcosahedronGeometry(1, 1));
  assert.ok(ball > 3.4 && ball < 4.19, `${ball}`);
  const ring = volume(new GFX.TorusGeometry(2, 0.5, 12, 24));
  assert.ok(ring > 8.8 && ring < 9.87, `${ring}`);
  for (const g of [
    new GFX.BoxGeometry(1, 2, 3),
    new GFX.OctahedronGeometry(1),
    new GFX.IcosahedronGeometry(1, 1),
    new GFX.TorusGeometry(2, 0.5, 12, 24),
    new GFX.CylinderGeometry(1, 2, 3, 12),
    new GFX.PlaneGeometry(1, 1),
    new GFX.CircleGeometry(1, 12),
    new GFX.RingGeometry(0.5, 1, 12),
    new GFX.ShapeGeometry(square(0, 0, 1)),
  ])
    assert.ok(normalsFit(g), g.constructor.name);
});

test("things hang on each other, and only what moved is worked out again", () => {
  const a = new GFX.Group(),
    b = new GFX.Group(),
    v = new GFX.Vector3();
  a.add(b);
  a.position.set(1, 2, 3);
  a.rotation.z = Math.PI / 2;
  a.scale.setScalar(2);
  b.position.x = 1;
  b.getWorldPosition(v);
  near(v.x, 1);
  near(v.y, 4);
  near(v.z, 3);
  const { version } = b;
  b.updateWorldMatrix(true, false);
  assert.equal(b.version, version);
  a.position.x = 5;
  assert.equal(b.getWorldPosition(v).x.toFixed(6), "5.000000");
  assert.ok(b.version > version);
  // moved to another parent, it goes with that one
  const c = new GFX.Group();
  c.add(b);
  near(b.getWorldPosition(v).x, 1);
  assert.equal(a.children.length, 0);
});

test("a matrix turned round undoes itself, and turning by angles and by quaternion agree", () => {
  const e = new GFX.Euler(0.4, -1.1, 2.3),
    p = new GFX.Vector3(3, -2, 5),
    s = new GFX.Vector3(1.5, 0.5, -2);
  const m = new GFX.Matrix4().place(p, e, s),
    q = new GFX.Matrix4().compose(p, new GFX.Quaternion().setFromEuler(e), s),
    one = new GFX.Matrix4().multiplyAffine(new GFX.Matrix4().copy(m).invertAffine(), m);
  for (let i = 0; i < 16; i++) {
    near(m.elements[i], q.elements[i]);
    near(one.elements[i], i % 5 ? 0 : 1);
  }
});

test("a camera sees what is in front of it where it should", () => {
  const cam = new GFX.Camera(90, 2, 0.5, 100);
  cam.position.set(0, 0, 10);
  cam.lookAt(0, 0, 0);
  const v = new GFX.Vector3(10, 5, 0).project(cam);
  near(v.x, 0.5);
  near(v.y, 0.5);
});

test("colours read and write the hex they are given, and refuse nonsense", () => {
  for (const h of ["ffffff", "000000", "8fae78", "2b2140"]) assert.equal(new GFX.Color("#" + h).getHexString(), h);
  assert.equal(new GFX.Color("#abc").getHexString(), "aabbcc");
  assert.throws(() => new GFX.Color("reddish"));
  assert.throws(() => new GFX.LitMaterial({ colour: "#fff" }));
});

test("a bucket shares corners, bakes colours in and joins others with their triangles intact", () => {
  const geo = new GFX.PlaneGeometry(2, 2),
    mat = new GFX.LitMaterial({ color: "#808080", emissive: "#ffffff", emissiveIntensity: 0.5, side: GFX.DOUBLE }),
    a = new GFX.Bucket(1, 1),
    b = new GFX.Bucket(1, 1);
  GFX.pour(a, geo, 0, 6, mat, 7, { baked: true, shaded: true });
  assert.equal(a.n, 4);
  assert.equal(a.ni, 6);
  assert.equal(a.u32[3], 7);
  assert.equal(a.i8[3], GFX.flagsOf(mat, true));
  near(a.u16[8] / 65535, mat.color.r, 1e-4);
  near((a.u8[4] / 255) * 2, 0.5, 0.01);
  GFX.pour(b, geo, 0, 6, mat, 9);
  assert.equal(a.append(b), 6);
  assert.equal(a.n, 8);
  assert.deepEqual(
    [...a.ix.slice(6, 12)],
    [...b.ix.slice(0, 6)].map((i) => i + 4),
  );
  // faces lit flat don't share their corners
  const c = new GFX.Bucket();
  GFX.pour(c, geo, 0, 6, new GFX.LitMaterial({ flatShading: true }), 0);
  assert.equal(c.n, 6);
});

test("corners that only moved or changed colour are written again just as if they were poured afresh", () => {
  const g = new GFX.Geometry();
  const pos = [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 5, 5, 5];
  g.setAttribute("position", new GFX.Attribute(pos, 3));
  g.setAttribute("color", new GFX.Attribute(new Array(20).fill(0.5), 4));
  g.setIndex([3, 1, 2, 2, 1, 0]);
  const mat = new GFX.UnlitMaterial({ vertexColors: true, transparent: true });
  const kept = new GFX.Bucket(4, 6),
    from = [];
  GFX.pour(kept, g, 0, 6, mat, 7, { from });
  assert.deepEqual(from, [3, 1, 2, 0]);
  g.attributes.position.array.set([9, 8, 7], 9);
  g.attributes.color.array.set([1, 0, 0.25, 0.75], 4);
  GFX.repour(kept, from, g.attributes.position.array, g.attributes.color.array, 4);
  const fresh = new GFX.Bucket(4, 6);
  GFX.pour(fresh, g, 0, 6, mat, 7);
  assert.deepEqual(kept.u32, fresh.u32);
  assert.deepEqual(kept.u8, fresh.u8);
  assert.deepEqual(kept.ix, fresh.ix);
});

test("the game stands on its own engine: nothing brings another one in", () => {
  const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.deepEqual(Object.keys(pkg.dependencies), ["earcut"]);
});

test("snipped paper faces the reader, shares its corners and keeps the light of its folds when pressed flat", async () => {
  // (its paper is drawn on a canvas, which there is none of here)
  const context = new Proxy(
    { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) },
    {
      get: (o, k) => o[k] ?? (() => {}),
      set: () => true,
    },
  );
  globalThis.document ??= { createElement: () => ({ getContext: () => context }) };
  const { Snip } = await import("../src/render/snip.js");
  const quad = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  const s = new Snip().flat(quad, "#ffffff").flat([...quad].reverse(), "#ffffff", 0.1);
  assert.equal(s.count, 8);
  assert.equal(s.ix.length, 12);
  s.leaf(0, 0, 1, 2, "#40a040").cut(quad, "#ffffff", 0.2);
  s.lump(quad, "#808080", 0.3, 0.5, () => 0.5, 0.5, 0.5, 0.01);
  const g = s.mesh().geometry,
    p = g.attributes.position.array,
    n = g.attributes.normal.array;
  for (let i = 0; i < g.index.length; i += 3) {
    const [a, b, c] = [g.index[i] * 3, g.index[i + 1] * 3, g.index[i + 2] * 3];
    const up = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a]);
    assert.ok(up > 0, `triangle ${i / 3} shows its back`);
    near(Math.hypot(n[a], n[a + 1], n[a + 2]), 1, 1e-5);
  }
  const last = p.length - 3;
  assert.ok(p[last + 2] < 0.31, "pressed flat");
  assert.ok(n[last + 2] < 0.8, "but lit as a fold");
});
