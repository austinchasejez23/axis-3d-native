// Regression: at the start of a move, locking the hidden edges can renumber the
// edge list. The selected edges must stay the same edges (kept by their two
// points), so the move moves what is highlighted — after an edge extrude, the
// new end edge, not the long edges beside it.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false, root: process.cwd(), resolve: { alias: { '@': process.cwd() + '/src' } },
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true, entries: [] }, appType: 'custom', logLevel: 'silent',
});
try {
  globalThis.window = { self: {}, top: {} };
  const { EditableMesh } = await server.ssrLoadModule('/src/lib/EditableMesh.js');
  const { SceneManager } = await server.ssrLoadModule('/src/lib/SceneManager.js');
  const { edgeKey } = await server.ssrLoadModule('/src/lib/meshTopology.js');

  const mesh = new EditableMesh('relock');
  const p = (id, x, y, z) => mesh.vertices.push({ id, x, y, z });
  // A triangle and a four-sided face share edge 1-3. An older automatic hide
  // on that edge is ignored while a four-sided face borders it, so it is listed;
  // locking makes the hide permanent and takes it out of the list.
  p(1, 0, 0, 0); p(2, 1, 0, 0); p(3, 1, 1, 0); p(4, 0, 2, 0); p(5, -1, 1, 0);
  mesh.faces.push([1, 2, 3], [1, 3, 4, 5]);
  mesh.hiddenEdges.push({ v1: 1, v2: 3 });
  // A strip added later (like an extrusion), so its edges come after edge 1-3.
  p(6, 3, 0, 0); p(7, 3, 1, 0); p(8, 5, 0, 0); p(9, 5, 1, 0);
  mesh.faces.push([6, 8, 9, 7]);
  mesh.invalidateCache();

  const endKey = edgeKey(8, 9);
  const before = mesh.getEdges();
  const endIndex = before.findIndex((e) => edgeKey(e.v1, e.v2) === endKey);
  assert.ok(endIndex > 0, 'The end edge is listed');
  assert.ok(before.some((e) => edgeKey(e.v1, e.v2) === edgeKey(1, 3)), 'The self-healed edge is listed before locking');

  const manager = Object.create(SceneManager.prototype);
  manager.meshes = [mesh];
  manager.getMesh = (id) => (id === mesh.id ? mesh : null);
  manager._liveEdit = false;
  manager.selection = { meshId: mesh.id, type: 'edge', indices: [endIndex] };
  const movedBefore = manager.getSelectedVertexIds().sort();
  assert.deepEqual(movedBefore, [8, 9]);

  manager._lockForTransform(mesh);
  const after = mesh.getEdges();
  assert.ok(!after.some((e) => edgeKey(e.v1, e.v2) === edgeKey(1, 3)), 'Locking took the hidden edge out of the list');
  assert.notEqual(after.findIndex((e) => edgeKey(e.v1, e.v2) === endKey), endIndex, 'The edge list was renumbered');
  assert.deepEqual(manager.getSelectedVertexIds().sort(), [8, 9], 'The move still moves the selected end edge');
  const sel = manager.selection.indices.map((i) => after[i]);
  assert.deepEqual(sel.map((e) => edgeKey(e.v1, e.v2)), [endKey], 'The selection still names the end edge');
  console.log('PASS: selected edges stay the same edges when locking renumbers the edge list');

  // The same at the end of a gesture.
  manager.selection = { meshId: mesh.id, type: 'edge', indices: [after.findIndex((e) => edgeKey(e.v1, e.v2) === endKey)] };
  manager._liveEdit = true;
  manager._transformLocked = new Map([[mesh.id, 'x']]);
  manager._liveEditIds = new Set();
  manager.threeObjects = new Map();
  manager.endHeavyEdit();
  assert.deepEqual(manager.getSelectedVertexIds().sort(), [8, 9], 'Ending the gesture keeps the selected end edge');
  console.log('PASS: ending a gesture keeps the selected edges');
} finally {
  await server.close();
}
