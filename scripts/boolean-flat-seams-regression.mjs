// Subtract: where the cut has to store a flat face as pieces (a face can't
// hold a hole), the seams between those pieces are not lines on the surface.
// They used to show as diagonal lines from the hole out to the edge (and a
// zig-zag where one bent). The top keeps only its border and the hole's own
// outline; the pieces stay joined (the seams are hidden, not opened). The ring
// of faces built around a round hole keeps its spokes as before.
import * as THREE from 'three';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false, root: process.cwd(), resolve: { alias: { '@': process.cwd() + '/src' } },
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true, entries: [] }, appType: 'custom', logLevel: 'silent',
});
try {
  globalThis.window = { self: {}, top: {}, dispatchEvent() { return true; }, addEventListener() {}, removeEventListener() {} };
  const { createPrimitive } = await server.ssrLoadModule('/src/lib/primitives.js');
  const { EditableMesh } = await server.ssrLoadModule('/src/lib/EditableMesh.js');
  const { localBoolean } = await server.ssrLoadModule('/src/lib/booleanLocal.js');
  const { mergeHiddenDiagonals } = await server.ssrLoadModule('/src/lib/quadMerge.js');
  const { closedTopologyProblem } = await server.ssrLoadModule('/src/lib/booleanTopology.js');
  const mgr = { getWorldMatrix: (m) => new THREE.Matrix4().compose(m.position, new THREE.Quaternion().setFromEuler(m.rotation), m.scale) };

  // A straight-sided cutter from an outline seen from above.
  const prism = (outline, y0, y1) => {
    const m = new EditableMesh('cutter');
    let id = 1;
    const bottom = outline.map(([x, z]) => { m.vertices.push({ id, x, y: y0, z }); return id++; });
    const top = outline.map(([x, z]) => { m.vertices.push({ id, x, y: y1, z }); return id++; });
    m.faces.push([...top], [...bottom].reverse());
    for (let i = 0; i < outline.length; i++) {
      const j = (i + 1) % outline.length;
      m.faces.push([bottom[i], bottom[j], top[j], top[i]]);
    }
    m.invalidateCache();
    if (m.getFaceNormal(0).y < 0) m.faces = m.faces.map((f) => [...f].reverse());
    m.invalidateCache();
    return m;
  };
  const slab = () => {
    const m = createPrimitive('cube');
    for (const v of m.vertices) { v.x *= 12; v.z *= 8; }
    m.invalidateCache();
    m.getEdges();
    return m;
  };
  const L = [[0, 0], [2, 0], [2, 0.8], [0.8, 0.8], [0.8, 2], [0, 2]].map(([x, z]) => [x + 0.3, z - 1.1]);
  const star = [];
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5, r = i % 2 ? 0.6 : 1.3;
    star.push([1 + r * Math.cos(a), -0.5 + r * Math.sin(a)]);
  }

  const subtract = (tool) => {
    const work = slab();
    tool.getEdges();
    assert.ok(localBoolean(mgr, work, tool, 'subtract'), 'the cut runs');
    work.invalidateCache();
    mergeHiddenDiagonals(work);
    work.invalidateCache();
    return work;
  };
  // Distance from a point on the top to an outline (the hole's own edges).
  const outlineDistance = (outline, p) => {
    let best = Infinity;
    for (let i = 0; i < outline.length; i++) {
      const [ax, az] = outline[i], [bx, bz] = outline[(i + 1) % outline.length];
      const dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz)));
      best = Math.min(best, Math.hypot(p.x - ax - t * dx, p.z - az - t * dz));
    }
    return best;
  };
  const topLines = (work, outline) => {
    const at = (id) => { const v = work.getVertex(id); return new THREE.Vector3(v.x, v.y, v.z); };
    const border = (a, b) => (Math.abs(a.x - b.x) < 1e-6 && Math.abs(Math.abs(a.x) - 6) < 1e-6) || (Math.abs(a.z - b.z) < 1e-6 && Math.abs(Math.abs(a.z) - 4) < 1e-6);
    const lines = work.getEdges().map((e) => [at(e.v1), at(e.v2)]).filter(([a, b]) => Math.abs(a.y - 0.5) < 1e-6 && Math.abs(b.y - 0.5) < 1e-6);
    return {
      all: lines,
      stray: lines.filter(([a, b]) => !border(a, b) && !(outline && outlineDistance(outline, a) < 1e-5 && outlineDistance(outline, b) < 1e-5)),
    };
  };
  const topFaces = (work) => work.faces.filter((f) => f.every((id) => Math.abs(work.getVertex(id).y - 0.5) < 1e-6)).length;

  for (const [name, outline, y0, y1] of [
    ['L-shaped pocket', L, -0.1, 0.5],
    ['star pocket', star, -0.1, 0.5],
    ['L-shaped hole through', L, -1, 1],
  ]) {
    const work = subtract(prism(outline, y0, y1));
    assert.equal(closedTopologyProblem(work), null, `${name}: still a closed solid`);
    const lines = topLines(work, outline);
    assert.equal(lines.stray.length, 0, `${name}: no lines across the top besides its border and the hole (${lines.stray.length} stray)`);
    assert.ok(topFaces(work) >= 2, `${name}: the top is still stored as pieces around the hole`);
    console.log(`PASS: ${name} leaves no stray lines on the top`);
  }

  // A round hole still gets its ring of faces, spokes included.
  const cylinder = createPrimitive('cylinder', 40);
  cylinder.scale.set(3, 0.6, 3);
  cylinder.position.set(1.3, 0.2, -0.7);
  const ring = subtract(cylinder);
  assert.equal(closedTopologyProblem(ring), null);
  assert.ok(topLines(ring, null).stray.length > 20, 'the ring around a round hole keeps its spokes');
  console.log('PASS: a round hole keeps its ring of faces');
} finally {
  await server.close();
}
