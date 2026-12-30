// Every selection highlight draws on top of see-through surfaces: objects with
// Transparent on and reference images. Three.js draws solid materials first
// and see-through ones after, so a solid highlight was covered by them (with
// Transparent on, selected vertices did not show at all over a reference
// image). Each highlight has to be drawn in the see-through pass, after every
// surface.
import * as THREE from 'three';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false, root: process.cwd(),
  resolve: { alias: { '@': process.cwd() + '/src' } },
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true, entries: [] },
  appType: 'custom', logLevel: 'silent',
});
try {
  globalThis.window = { self: {}, top: {} };
  const { SceneManager } = await server.ssrLoadModule('/src/lib/SceneManager.js');
  const { EditableMesh } = await server.ssrLoadModule('/src/lib/EditableMesh.js');
  const { createMaterial } = await server.ssrLoadModule('/src/lib/materials.js');

  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const mesh = EditableMesh.fromGeometry(geometry, 'box');
  geometry.dispose();
  const threeMesh = new THREE.Mesh(mesh.toBufferGeometry());
  const manager = Object.assign(Object.create(SceneManager.prototype), {
    renderer: { getSize: (v) => v.set(720, 1465) },
    perspectiveCamera: new THREE.PerspectiveCamera(50, 0.5, 0.1, 1000),
    meshes: [mesh],
    threeObjects: new Map([[mesh.id, { mesh: threeMesh, wireframe: { visible: true } }]]),
    highlightGroup: new THREE.Group(),
    selectedMeshIds: [],
    cb: {},
    _liveEdit: false, _heavyEdit: false, highlightsSuppressed: false,
  });

  // The surfaces a highlight must be drawn over.
  const surfaces = [
    ['object with Transparent on', createMaterial(mesh, { transparent: true }), threeMesh.renderOrder],
    ['reference image', createMaterial({ ...mesh, referenceUrl: 'x' }, {}), 0],
  ];
  for (const [name, material] of surfaces) assert.ok(material.transparent, name + ' is drawn in the see-through pass');

  const cases = [
    ['object', []],
    ['vertex', [0, 3]],
    ['edge', [0, 2]],
    ['face', [0]],
  ];
  for (const [type, indices] of cases) {
    manager.selection = { meshId: mesh.id, type, indices };
    manager.updateHighlights(true);
    const shown = manager.highlightGroup.children;
    assert.ok(shown.length > 0, type + ': highlight built');
    for (const child of shown) {
      for (const [name, , order] of surfaces) {
        assert.ok(child.material.transparent, `${type}: highlight is drawn in the see-through pass (else ${name} covers it)`);
        assert.ok(child.renderOrder > order, `${type}: highlight is drawn after the ${name}`);
      }
    }
  }
  console.log('Every selection highlight is drawn after see-through objects and reference images.');
} finally {
  await server.close();
}
