import * as THREE from 'three';
import { createServer } from 'vite';
const server=await createServer({configFile:false,root:process.cwd(),resolve:{alias:{'@':process.cwd()+'/src'}},server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'silent'});
try {
  globalThis.window = { self: {}, top: {}, dispatchEvent() { return true; }, addEventListener() {}, removeEventListener() {} };
  const { createPrimitive } = await server.ssrLoadModule('/src/lib/primitives.js');
  const { EditableMesh } = await server.ssrLoadModule('/src/lib/EditableMesh.js');
  const { localBoolean, lastSkipReason } = await server.ssrLoadModule('/src/lib/booleanLocal.js');
  const { mergeHiddenDiagonals } = await server.ssrLoadModule('/src/lib/quadMerge.js');
  const { closedTopologyProblem } = await server.ssrLoadModule('/src/lib/booleanTopology.js');
  const mgr={getWorldMatrix(m){return new THREE.Matrix4().compose(m.position,new THREE.Quaternion().setFromEuler(m.rotation),m.scale)}};
  const prism = (outline, y0, y1) => {
    const m = new EditableMesh('prism'); let id = 1;
    const bot = outline.map(([x, z]) => { m.vertices.push({ id, x, y: y0, z }); return id++; });
    const top = outline.map(([x, z]) => { m.vertices.push({ id, x, y: y1, z }); return id++; });
    // outline counter-clockwise seen from +y => top face wound [..] with normal +y
    m.faces.push([...top].reverse().reverse());
    m.faces.push([...bot].reverse());
    for (let i = 0; i < outline.length; i++) { const j = (i + 1) % outline.length; m.faces.push([bot[i], bot[j], top[j], top[i]]); }
    // fix winding outward by checking top normal
    m.invalidateCache();
    const n = m.getFaceNormal(0);
    if (n.y < 0) m.faces = m.faces.map((f) => [...f].reverse());
    m.invalidateCache();
    return m;
  };
  const bake = (m, sx, sy, sz) => { for (const v of m.vertices) { v.x *= sx; v.y *= sy; v.z *= sz; } m.invalidateCache(); return m; };
  const L = [[0,0],[2,0],[2,0.8],[0.8,0.8],[0.8,2],[0,2]].map(([x,z]) => [x + 0.3, z - 1.1]);
  const star = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.6 : 1.3; star.push([1 + r * Math.cos(a), -0.5 + r * Math.sin(a)]); }
  const cases = [
    { name: 'L-flush', tool: () => prism(L, -0.1, 0.5) },
    { name: 'star-flush', tool: () => prism(star, -0.1, 0.5) },
    { name: 'L-through', tool: () => prism(L, -1, 1) },
    { name: 'cyl-flush', tool: () => { const t = createPrimitive('cylinder', 40); t.scale.set(3, 0.6, 3); t.position.set(1.3, 0.2, -0.7); return t; } },
  ];
  for (const c of cases) {
    const base = bake(createPrimitive('cube'), 12, 1, 8); base.getEdges();
    const tool = c.tool(); tool.getEdges();
    const work = base.clone();
    let ok = false, err = null;
    try { ok = localBoolean(mgr, work, tool, 'subtract'); } catch (e) { err = String(e.stack).slice(0, 300); }
    work.invalidateCache(); mergeHiddenDiagonals(work); work.invalidateCache();
    const m = mgr.getWorldMatrix(work);
    const P = new Map(work.vertices.map(v => [v.id, new THREE.Vector3(v.x, v.y, v.z).applyMatrix4(m)]));
    const edges = work.getEdges().map(e => [P.get(e.v1), P.get(e.v2)]);
    const onBorder = (p) => Math.abs(Math.abs(p.x) - 6) < 1e-4 || Math.abs(Math.abs(p.z) - 4) < 1e-4;
    const top = edges.filter(([a, b]) => Math.abs(a.y - 0.5) < 1e-4 && Math.abs(b.y - 0.5) < 1e-4);
    const stray = top.filter(([a, b]) => !(onBorder(a) && onBorder(b) && (Math.abs(a.x - b.x) < 1e-4 || Math.abs(a.z - b.z) < 1e-4)));
    const inside = (p) => Math.abs(p.x) < 5.9 && Math.abs(p.z) < 3.9;
    const wallDiag = edges.filter(([a, b]) => inside(a) && inside(b) && Math.abs(a.y - b.y) > 1e-4 && Math.hypot(a.x - b.x, a.z - b.z) > 1e-4).length;
    console.log('DIAG ' + JSON.stringify({ case: c.name, ok, err, why: lastSkipReason, faces: work.faces.length, topo: closedTopologyProblem(work), wallDiag, stray: stray.length, top: top.map(([a, b]) => [a.x, a.z, b.x, b.z].map(n => +n.toFixed(4))) }));
  }
} finally { await server.close(); }
