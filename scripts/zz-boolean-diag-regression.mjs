import * as THREE from 'three';
import { createServer } from 'vite';
const server=await createServer({configFile:false,root:process.cwd(),resolve:{alias:{'@':process.cwd()+'/src'}},server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'silent'});
try {
  const { EditableMesh } = await server.ssrLoadModule('/src/lib/EditableMesh.js');
  const { localBoolean } = await server.ssrLoadModule('/src/lib/booleanLocal.js');
  const manager = {getWorldMatrix(mesh){return new THREE.Matrix4().compose(mesh.position, new THREE.Quaternion().setFromEuler(mesh.rotation), mesh.scale);}};
  for (const [name, bg, cg, p] of [
    ['through-hole', new THREE.BoxGeometry(6,1,4,1,1,1), new THREE.CylinderGeometry(.65,.65,3,12), [0,0,0]],
    ['offset-hole', new THREE.BoxGeometry(6,1,4,1,1,1), new THREE.CylinderGeometry(.65,.65,3,12), [1.2,0,.3]],
    ['shallow-pocket',new THREE.BoxGeometry(6,1,4,1,1,1),new THREE.CylinderGeometry(.65,.65,1.5,12),[0,.5,0]],
  ]) {
    const base = EditableMesh.fromGeometry(bg,'base'); const cutter = EditableMesh.fromGeometry(cg,'cutter'); cutter.position.set(...p);
    const work = base.clone(); localBoolean(manager, work, cutter, 'subtract');
    const V = (id) => { const v = work.getVertex(id); return [v.x, v.y, v.z].map(n => +n.toFixed(3)); };
    const ef = new Map();
    work.faces.forEach((f, fi) => f.forEach((a, i) => { const b = f[(i + 1) % f.length], k = a < b ? a + ',' + b : b + ',' + a; if (!ef.has(k)) ef.set(k, []); ef.get(k).push(fi); }));
    const hid = work.hiddenEdges.filter(e => !e.user).map(e => { const k = Math.min(e.v1, e.v2) + ',' + Math.max(e.v1, e.v2); const fs = ef.get(k) || []; return { a: V(e.v1), b: V(e.v2), sizes: fs.map(fi => work.faces[fi].length) }; }).filter(h => h.sizes.some(n => n > 3));
    console.log('DIAG ' + JSON.stringify({ name, hiddenPolygonEdges: hid }));
  }
} finally { await server.close(); }
