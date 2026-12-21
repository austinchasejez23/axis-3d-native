// Regression: W, H and D show the size of what is selected (a face's own
// size, not the whole object's); nothing selected shows 0; object size labels
// only use the object's real edges; and a new shape in an empty scene is sized
// to the view like any other new shape.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false, root: process.cwd(), resolve: { alias: { '@': process.cwd() + '/src' } },
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true, entries: [] }, appType: 'custom', logLevel: 'silent',
});
try {
  globalThis.window = { self: {}, top: {} };
  const THREE = await server.ssrLoadModule('three');
  const { SceneManager } = await server.ssrLoadModule('/src/lib/SceneManager.js');
  const { createPrimitive } = await server.ssrLoadModule('/src/lib/primitives.js');
  const { getMeasurements } = await server.ssrLoadModule('/src/lib/measurements.js');

  // A long box: 30 x 6 x 9 scene units.
  const box = createPrimitive('cube');
  box.scale.set(30, 6, 9);
  const hud = [];
  const m = Object.create(SceneManager.prototype);
  Object.assign(m, {
    meshes: [box], selectedMeshIds: [box.id], activeAction: 'idle', activeAxis: null,
    cb: { onHudChange: (h) => hud.push(h) },
  });
  m.getMesh = (id) => (id === box.id ? box : null);
  m.isGroupMode = () => false;
  m.subRotationDegrees = () => ({ x: 0, y: 0, z: 0 });
  m.getDisplayCenter = () => new THREE.Vector3();

  m.selection = { meshId: box.id, type: 'object', indices: [] };
  m.updateHud();
  let h = hud.at(-1);
  assert.deepEqual([h.sx, h.sy, h.sz], [30, 6, 9], 'An object shows its whole size');

  // The +X end face.
  const endFace = box.faces.findIndex((f) => f.every((id) => box.getVertex(id).x > 0.49));
  assert.ok(endFace >= 0);
  m.selection = { meshId: box.id, type: 'face', indices: [endFace] };
  m.updateHud();
  h = hud.at(-1);
  assert.ok(Math.abs(h.sx) < 1e-9, 'A flat end face has no width');
  assert.equal(h.sy, 6); assert.equal(h.sz, 9);
  // Shrink that face to half: its H and D follow, the object's don't matter.
  for (const id of box.faces[endFace]) { const v = box.getVertex(id); v.y *= 0.5; v.z *= 0.5; }
  box.invalidateCache();
  m.updateHud();
  h = hud.at(-1);
  assert.equal(h.sy, 3, 'Shrinking a face shows its new height');
  assert.equal(h.sz, 4.5, 'Shrinking a face shows its new depth');
  console.log('PASS: a selected face shows its own size');

  m.selection = { meshId: null, type: 'object', indices: [] };
  m.updateHud();
  h = hud.at(-1);
  assert.deepEqual([h.sx, h.sy, h.sz], [0, 0, 0], 'Nothing selected shows no size');
  console.log('PASS: nothing selected shows 0');

  // Size labels: a remembered pair of points that is no longer an edge never
  // gets a label.
  const cube = createPrimitive('cube');
  cube.getEdges();
  const corner = (sx, sy, sz) => cube.vertices.find((v) => Math.sign(v.x) === sx && Math.sign(v.y) === sy && Math.sign(v.z) === sz);
  const a = corner(-1, -1, 1), b = corner(1, 1, -1);
  cube.visibleEdges.push({ v1: a.id, v2: b.id });
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
  camera.position.set(0.4, 0.6, 3); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  const lm = Object.create(SceneManager.prototype);
  Object.assign(lm, {
    selection: { meshId: cube.id, type: 'object', indices: [] }, selectionMode: 'object', camera,
    renderer: { domElement: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 400 }) } },
  });
  lm.getMesh = () => cube;
  lm.isWorldPointVisible = () => true;
  const labels = getMeasurements(lm, 'edge');
  assert.ok(labels.length > 0);
  assert.ok(labels.every((l) => Math.abs(l.length - 1) < 1e-9), `Only real edges are labeled: ${labels.map((l) => l.length.toFixed(3)).join(', ')}`);
  console.log('PASS: size labels use only the object\'s real edges');

  // A new shape in an empty scene, with the view zoomed far out, is sized to
  // the view instead of staying at its factory size.
  const add = (cameraDist) => {
    const s = Object.create(SceneManager.prototype);
    Object.assign(s, {
      meshes: [], selectionMode: 'object', triangleLimit: null, cameraDist,
      camera: new THREE.PerspectiveCamera(50, 1, 0.1, 1000), cameraTarget: new THREE.Vector3(),
      cb: {},
    });
    s.pushUndo = () => {}; s.buildThreeMesh = () => {}; s.setSelection = () => {}; s.updateStats = () => {};
    return s.addPrimitive('cube');
  };
  const far = add(200);
  const visible = 2 * 200 * Math.tan(THREE.MathUtils.degToRad(25));
  assert.ok(Math.abs(far.scale.x - visible * 0.15) < 1e-9, 'Zoomed far out, a new cube is 15% of the view');
  let minY = Infinity;
  for (const v of far.vertices) minY = Math.min(minY, v.y * far.scale.y + far.position.y);
  assert.ok(Math.abs(minY) < 1e-9, 'It still sits on the grid');
  assert.equal(add(5).scale.x, 1, 'At the starting view the first cube keeps its factory size');
  console.log('PASS: the first new shape is sized to the view');
} finally {
  await server.close();
}
