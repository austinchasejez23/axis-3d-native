import * as THREE from 'three';
import { createServer } from 'vite';
const server=await createServer({configFile:false,root:process.cwd(),resolve:{alias:{'@':process.cwd()+'/src'}},server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'silent'});
try {
  globalThis.window = { self: {}, top: {}, dispatchEvent() { return true; }, addEventListener() {}, removeEventListener() {} };
  const { createPrimitive } = await server.ssrLoadModule('/src/lib/primitives.js');
  const { EditableMesh } = await server.ssrLoadModule('/src/lib/EditableMesh.js');
  const { localBoolean, lastSkipReason } = await server.ssrLoadModule('/src/lib/booleanLocal.js');
  const { mergeHiddenDiagonals } = await server.ssrLoadModule('/src/lib/quadMerge.js');
  const mgr={getWorldMatrix(m){return new THREE.Matrix4().compose(m.position,new THREE.Quaternion().setFromEuler(m.rotation),m.scale)}};
  const bake = (m, sx, sy, sz) => { for (const v of m.vertices) { v.x *= sx; v.y *= sy; v.z *= sz; } m.invalidateCache(); return m; };
  const baseOf = (tri) => tri ? bake(EditableMesh.fromGeometry(new THREE.BoxGeometry(1, 1, 1), 'base'), 12, 1, 8) : bake(createPrimitive('cube'), 12, 1, 8);
  const toolOf = (tri) => tri ? EditableMesh.fromGeometry(new THREE.CylinderGeometry(0.5, 0.5, 1, 40), 'tool') : createPrimitive('cylinder', 40);
  const cases = [
    { name: 'triBase-quadTool', bt: true, tt: false }, { name: 'quadBase-triTool', bt: false, tt: true },
    { name: 'triBase-triTool', bt: true, tt: true }, { name: 'quadBase-quadTool', bt: false, tt: false },
  ];
  for (const c of cases) {
    const base = baseOf(c.bt); base.getEdges();
    const tool = toolOf(c.tt); tool.getEdges(); tool.scale.set(3, 0.6, 3); tool.position.set(1.3, 0.2, -0.7);
    const before = { tris: base.getTriangleCount(), faces: base.faces.length, hidden: base.hiddenEdges.length, toolFaces: tool.faces.length, toolHidden: tool.hiddenEdges.length };
    const work = base.clone();
    let ok = false, err = null;
    try { ok = localBoolean(mgr, work, tool, 'subtract'); } catch (e) { err = String(e.stack).slice(0, 300); }
    work.invalidateCache();
    mergeHiddenDiagonals(work);
    work.invalidateCache();
    const m = mgr.getWorldMatrix(work);
    const P = new Map(work.vertices.map(v => [v.id, new THREE.Vector3(v.x, v.y, v.z).applyMatrix4(m)]));
    const edges = work.getEdges().map(e => [P.get(e.v1), P.get(e.v2)]);
    const topY = 0.5;
    const top = edges.filter(([a, b]) => Math.abs(a.y - topY) < 1e-4 && Math.abs(b.y - topY) < 1e-4).map(([a, b]) => [a.x, a.z, b.x, b.z].map(n => +n.toFixed(4)));
    const inHole = (p) => Math.hypot(p.x - 1.3, p.z + 0.7) < 1.6;
    const wallDiag = edges.filter(([a, b]) => inHole(a) && inHole(b) && Math.abs(a.y - b.y) > 1e-4 && Math.hypot(a.x - b.x, a.z - b.z) > 1e-4).length;
    const sizes = {}; for (const f of work.faces) sizes[f.length] = (sizes[f.length] || 0) + 1;
    console.log('DIAG ' + JSON.stringify({ case: c.name, before, ok, err, why: lastSkipReason, faces: work.faces.length, tris: work.getTriangleCount(), sizes, wallDiag, hidden: work.hiddenEdges.length, top }));
  }
} finally { await server.close(); }
