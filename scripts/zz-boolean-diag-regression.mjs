import * as THREE from 'three';
import { createServer } from 'vite';
const server=await createServer({configFile:false,root:process.cwd(),resolve:{alias:{'@':process.cwd()+'/src'}},server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'silent'});
try {
  globalThis.window = { self: {}, top: {}, dispatchEvent() { return true; }, addEventListener() {}, removeEventListener() {} };
  const { createPrimitive } = await server.ssrLoadModule('/src/lib/primitives.js');
  const { localBoolean, lastSkipReason } = await server.ssrLoadModule('/src/lib/booleanLocal.js');
  const { mergeHiddenDiagonals } = await server.ssrLoadModule('/src/lib/quadMerge.js');
  const { bevelEdge } = await server.ssrLoadModule('/src/lib/meshTools.js');
  const mgr={getWorldMatrix(m){return new THREE.Matrix4().compose(m.position,new THREE.Quaternion().setFromEuler(m.rotation),m.scale)}};
  const makeBase = (segments, radius) => {
    const m = createPrimitive('cube');
    for (const v of m.vertices) { v.x *= 12; v.y *= 1; v.z *= 8; }
    m.invalidateCache();
    if (segments) {
      const sm = { selection: { meshId: m.id, type: 'edge', indices: m.getEdges().map((_, i) => i) }, meshes: [m], getMesh: () => m,
        setSelection(sel) { this.selection = sel; }, clearSelection() {}, rebuildThreeMesh() {}, updateStats() {}, pushUndo() {} };
      bevelEdge(sm, { radius, segments, smooth: true, sweep: false, skipUndo: true });
    }
    return m;
  };
  const cases = [
    { name: 'bevel1', bs: 1, r: 0.05 }, { name: 'bevel2', bs: 2, r: 0.05 }, { name: 'bevel3', bs: 3, r: 0.05 },
    { name: 'bevel1-tri', bs: 1, r: 0.05, tri: true },
  ];
  for (const c of cases) {
    const base = makeBase(c.bs, c.r);
    const tool = createPrimitive('cylinder', 40); tool.scale.set(3, 0.6, 3); tool.position.set(1.3, 0.2, -0.7);
    const before = { tris: base.getTriangleCount(), faces: base.faces.length };
    const work = base.clone();
    let ok = false, err = null;
    try { ok = localBoolean(mgr, work, tool, 'subtract'); } catch (e) { err = String(e.stack).slice(0, 300); }
    work.invalidateCache();
    mergeHiddenDiagonals(work);
    const m = mgr.getWorldMatrix(work);
    const P = new Map(work.vertices.map(v => [v.id, new THREE.Vector3(v.x, v.y, v.z).applyMatrix4(m)]));
    const edges = work.getEdges().map(e => [P.get(e.v1), P.get(e.v2)]);
    const topY = Math.max(...[...P.values()].map(p => p.y));
    const top = edges.filter(([a, b]) => Math.abs(a.y - topY) < 1e-4 && Math.abs(b.y - topY) < 1e-4).map(([a, b]) => [a.x, a.z, b.x, b.z].map(n => +n.toFixed(4)));
    const inHole = (p) => Math.hypot(p.x - 1.3, p.z + 0.7) < 1.6;
    const wallDiag = edges.filter(([a, b]) => inHole(a) && inHole(b) && Math.abs(a.y - b.y) > 1e-4 && Math.hypot(a.x - b.x, a.z - b.z) > 1e-4).length;
    const sizes = {}; for (const f of work.faces) sizes[f.length] = (sizes[f.length] || 0) + 1;
    console.log('DIAG ' + JSON.stringify({ case: c.name, before, ok, err, why: lastSkipReason, faces: work.faces.length, tris: work.getTriangleCount(), sizes, wallDiag, hidden: work.hiddenEdges.length, topY, top }));
  }
} finally { await server.close(); }
