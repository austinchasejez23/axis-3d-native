import * as THREE from 'three';
import { createServer } from 'vite';
const server=await createServer({configFile:false,root:process.cwd(),resolve:{alias:{'@':process.cwd()+'/src'}},server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'silent'});
try {
  globalThis.window = { self: {}, top: {}, dispatchEvent() { return true; }, addEventListener() {}, removeEventListener() {} };
  const { createPrimitive } = await server.ssrLoadModule('/src/lib/primitives.js');
  const { localBoolean, lastSkipReason } = await server.ssrLoadModule('/src/lib/booleanLocal.js');
  const { mergeHiddenDiagonals } = await server.ssrLoadModule('/src/lib/quadMerge.js');
  const mgr={getWorldMatrix(m){return new THREE.Matrix4().compose(m.position,new THREE.Quaternion().setFromEuler(m.rotation),m.scale)}};
  const cases = [
    { name: 'flush-pocket', x: 1.3, z: -0.7, h: 0.6, cy: 0.2, segs: 32 },
    { name: 'flush-pocket-center', x: 0, z: 0, h: 0.6, cy: 0.2, segs: 32 },
    { name: 'through', x: 1.3, z: -0.7, h: 2, cy: 0, segs: 32 },
    { name: 'above-pocket', x: 1.3, z: -0.7, h: 1, cy: 0.5, segs: 32 },
  ];
  for (const c of cases) {
    const base = createPrimitive('cube'); base.scale.set(12, 1, 8);
    const tool = createPrimitive('cylinder', c.segs); tool.scale.set(3, c.h, 3); tool.position.set(c.x, c.cy, c.z);
    const work = base.clone();
    const ok = localBoolean(mgr, work, tool, 'subtract');
    work.invalidateCache();
    mergeHiddenDiagonals(work);
    const m = mgr.getWorldMatrix(work);
    const P = new Map(work.vertices.map(v => [v.id, new THREE.Vector3(v.x, v.y, v.z).applyMatrix4(m)]));
    const edges = work.getEdges().map(e => [P.get(e.v1), P.get(e.v2)]);
    const top = edges.filter(([a, b]) => Math.abs(a.y - 0.5) < 1e-4 && Math.abs(b.y - 0.5) < 1e-4).map(([a, b]) => [a.x, a.z, b.x, b.z].map(n => +n.toFixed(4)));
    const wallDiag = edges.filter(([a, b]) => Math.abs(a.y - b.y) > 1e-4 && Math.hypot(a.x - b.x, a.z - b.z) > 1e-4).length;
    const sizes = {}; for (const f of work.faces) sizes[f.length] = (sizes[f.length] || 0) + 1;
    console.log('DIAG ' + JSON.stringify({ case: c.name, ok, why: lastSkipReason, faces: work.faces.length, tris: work.getTriangleCount(), sizes, wallDiag, hidden: work.hiddenEdges.length, top }));
  }
} finally { await server.close(); }
