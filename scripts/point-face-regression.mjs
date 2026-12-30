// Vertex tools' Draw face: points are tapped onto a base set with Set base (a
// face or reference image), each joined to the last; Delete last takes them
// back newest first; Create face (3 or more points) or tapping the first point
// makes one face; nothing is ever added to the base. Plus the reference image
// Opacity slider.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false, root: process.cwd(), resolve: { alias: { '@': process.cwd() + '/src' } },
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true, entries: [] }, appType: 'custom', logLevel: 'silent',
});
try {
  const prompts = [];
  globalThis.window = {
    self: {}, top: {},
    dispatchEvent: (event) => { if (event.detail?.text) prompts.push(event.detail.text); return true; },
    addEventListener() {}, removeEventListener() {},
  };
  const storage = new Map();
  globalThis.localStorage = { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)), removeItem: (k) => storage.delete(k) };
  const THREE = await server.ssrLoadModule('three');
  const { SceneManager } = await server.ssrLoadModule('/src/lib/SceneManager.js');
  const { EditableMesh } = await server.ssrLoadModule('/src/lib/EditableMesh.js');
  const { createMaterial } = await server.ssrLoadModule('/src/lib/materials.js');
  const { selectedReferenceImage } = await server.ssrLoadModule('/src/components/modeler/ReferenceOpacitySlider.jsx');
  const { DEFAULT_LAYOUTS, loadToolLayout } = await server.ssrLoadModule('/src/lib/toolLayout.js');
  const { TOOLS } = await server.ssrLoadModule('/src/lib/tools.js');

  // A reference image lying flat at y = 0, seen from straight above.
  const reference = new EditableMesh('Reference');
  reference.vertices = [
    { id: 1, x: -5, y: 0, z: -5 }, { id: 2, x: 5, y: 0, z: -5 },
    { id: 3, x: 5, y: 0, z: 5 }, { id: 4, x: -5, y: 0, z: 5 },
  ];
  reference.faces = [[1, 2, 3, 4]];
  reference.referenceUrl = 'reference.png';
  reference.locked = true;
  const referenceObject = new THREE.Mesh(reference.toBufferGeometry(), createMaterial(reference));
  referenceObject.updateMatrixWorld();

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
  camera.position.set(0, 10, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();

  const states = [];
  const built = [];
  let undoSteps = 0;
  const m = Object.create(SceneManager.prototype);
  Object.assign(m, {
    scene: new THREE.Scene(), camera, raycaster: new THREE.Raycaster(), pointer: new THREE.Vector2(),
    renderer: { getSize: (v) => v.set(400, 400), domElement: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 400 }) } },
    threeObjects: new Map([[reference.id, { mesh: referenceObject }]]),
    meshes: [reference], selectedMeshIds: [], selectionMode: 'vertex',
    selection: { meshId: null, type: 'vertex', indices: [] },
    cb: { onPointFaceChange: (state) => states.push(state), onSelectionModeChange() {} },
    pointFaceMode: null, pointFaceGroup: null,
  });
  m.getMesh = (id) => m.meshes.find((mesh) => mesh.id === id) || null;
  m.clearSelection = () => { m.selection = { meshId: null, type: m.selectionMode, indices: [] }; };
  m.createMaterial = (mesh) => createMaterial(mesh);
  m.pushUndo = () => { undoSteps++; };
  m.buildThreeMesh = (mesh) => { built.push(mesh); };
  m.setSelection = (selection) => { m.selection = selection; };
  m.updateStats = () => {};
  const state = () => states.at(-1);
  const points = () => m.pointFaceMode.points;

  m.enterPointFaceMode();
  assert.deepEqual(state(), { count: 0, faces: 0, picking: false, hasBase: false });

  // No base yet: a tap places nothing and says why.
  m.pointFaceTap(200, 200);
  assert.equal(points().length, 0);
  assert.match(prompts.at(-1), /Set base/);

  // Set base, then tap the (locked) reference image.
  m.setPointFacePicking(true);
  assert.equal(state().picking, true);
  m.pointFaceTap(200, 200);
  assert.equal(state().picking, false, 'Set base turns off once the base is set');
  assert.equal(state().hasBase, true);
  const base = m.pointFaceMode.base;
  assert.ok(base.normal.y > 0.999, 'The base faces the camera side');
  assert.ok(base.point.y > 0 && base.point.y < 0.05, 'Points sit just above the image, never on it');
  console.log('PASS: Set base takes the tapped reference image, even locked');

  // Tapped points land on the base, joined in order.
  m.pointFaceTap(100, 100);
  m.pointFaceTap(300, 100);
  m.pointFaceTap(300, 300);
  assert.equal(state().count, 3);
  for (const p of points()) assert.ok(Math.abs(p.y - base.point.y) < 1e-9, 'Every point is on the base');
  const lines = m.pointFaceGroup.children.find((child) => child.isLineSegments2);
  const dots = m.pointFaceGroup.children.find((child) => child.isInstancedMesh);
  assert.equal(dots.count, 3, 'A dot for every point');
  const ends = lines.geometry.attributes.instanceStart;
  assert.equal(ends.count, 2, 'Each new point is joined to the last one');
  for (let i = 0; i < 2; i++) {
    const a = new THREE.Vector3().fromBufferAttribute(lines.geometry.attributes.instanceStart, i);
    const b = new THREE.Vector3().fromBufferAttribute(lines.geometry.attributes.instanceEnd, i);
    assert.ok(a.distanceTo(points()[i]) < 1e-6 && b.distanceTo(points()[i + 1]) < 1e-6, 'Lines join the points in the order placed');
  }
  assert.ok(lines.renderOrder >= 998 && dots.material.transparent, 'Points and lines draw over the reference image');
  console.log('PASS: tapped points land on the base and connect automatically');

  // A tap on an existing point adds nothing.
  m.pointFaceTap(302, 101);
  assert.equal(state().count, 3);
  assert.match(prompts.at(-1), /already a point/);

  // Delete last, newest first.
  const third = points()[2].clone();
  m.deleteLastPointFacePoint();
  assert.equal(state().count, 2);
  assert.ok(points().every((p) => p.distanceTo(third) > 1e-6), 'The newest point goes first');
  m.deleteLastPointFacePoint();
  m.deleteLastPointFacePoint();
  assert.equal(state().count, 0);
  m.deleteLastPointFacePoint();
  assert.equal(state().count, 0);
  console.log('PASS: Delete last takes points back in reverse order');

  // Create face needs 3 points.
  m.pointFaceTap(100, 100);
  m.pointFaceTap(300, 100);
  assert.equal(m.createPointFace(), false, 'Two points make no face');
  assert.equal(state().faces, 0);
  m.pointFaceTap(300, 300);
  m.pointFaceTap(100, 300);

  // Changing the base with points down is refused.
  m.setPointFacePicking(true);
  assert.equal(state().picking, false);
  assert.match(prompts.at(-1), /before setting a new base/);

  // Tapping the first point closes the outline into one face.
  m.pointFaceTap(101, 99);
  assert.equal(state().faces, 1, 'Tapping the first point makes the face');
  assert.equal(state().count, 0, 'The points become the face');
  const face = m.pointFaceMode.previews[0].mesh;
  assert.equal(face.faces.length, 1, 'One face');
  assert.equal(face.faces[0].length, 4, 'Through all the points');
  assert.ok(face.getFaceNormal(0).y > 0.999, 'The face points away from the image, toward the camera side');
  assert.equal(reference.vertices.length, 4, 'Nothing is added to the base');
  assert.equal(reference.faces.length, 1, 'The base keeps its own face only');
  console.log('PASS: tapping the first point makes one face, separate from the base');

  // An outline that crosses itself is refused and its points kept.
  m.pointFaceTap(100, 100);
  m.pointFaceTap(300, 300);
  m.pointFaceTap(300, 100);
  m.pointFaceTap(100, 300);
  assert.equal(m.createPointFace(), false);
  assert.match(prompts.at(-1), /crosses itself/);
  assert.equal(state().count, 4);
  assert.equal(state().faces, 1);
  for (let i = 0; i < 4; i++) m.deleteLastPointFacePoint();

  // Create face with a concave outline of five points.
  for (const [x, y] of [[100, 100], [300, 100], [300, 300], [200, 200], [100, 300]]) m.pointFaceTap(x, y);
  assert.equal(m.createPointFace(), true);
  assert.equal(state().faces, 2);
  assert.equal(m.pointFaceMode.previews[1].mesh.faces[0].length, 5, 'One face through all five points');

  // The check mark adds every face as its own object and closes the tool.
  m.confirmPointFaces();
  assert.equal(undoSteps, 1, 'One undo step');
  assert.equal(built.length, 2, 'Each face is its own object');
  assert.equal(m.meshes.length, 3);
  assert.equal(m.selection.type, 'object');
  assert.equal(m.selection.meshId, built[1].id);
  assert.equal(m.pointFaceMode, null);
  assert.equal(state(), null);
  assert.ok(!m.scene.children.some((child) => child.name === 'Draw face points' || child.name === 'Draw face preview'), 'Points, lines and previews are gone');
  console.log('PASS: the check mark adds the faces and closes the tool');

  // Closing it any other way adds nothing.
  m.enterPointFaceMode();
  m.setPointFacePicking(true);
  m.pointFaceTap(200, 200);
  for (const [x, y] of [[100, 100], [300, 100], [300, 300]]) m.pointFaceTap(x, y);
  m.createPointFace();
  m.exitPointFaceMode();
  assert.equal(m.meshes.length, 3);
  assert.equal(m.scene.children.length, 0, 'Nothing left in the scene');
  console.log('PASS: cancelling adds nothing');

  // The tool lives in the vertex tools, named Draw face; the face tools keep theirs.
  assert.ok(TOOLS.vertex.pages.flat().some((tool) => tool.id === 'point_face' && tool.label === 'Draw face'));
  assert.ok(TOOLS.face.pages.flat().some((tool) => tool.id === 'draw_face'));
  assert.ok(DEFAULT_LAYOUTS.vertex.flat().includes('point_face'));
  // A rearranged vertex grid saved before it existed gets it too.
  const saved = DEFAULT_LAYOUTS.vertex.map((row) => row.map((cell) => (cell === 'point_face' ? null : cell)));
  const bottom = saved.length - 1;
  [saved[bottom][0], saved[bottom][2]] = [saved[bottom][2], saved[bottom][0]];
  storage.set('axis3d.toolLayouts', JSON.stringify({ vertex: { rows: saved, hidden: [] } }));
  const loaded = loadToolLayout('vertex');
  assert.ok(loaded.rows.flat().includes('point_face'), 'Added to a saved grid');
  assert.equal(loaded.rows[bottom][0], 'connect', 'The saved arrangement is kept');
  console.log('PASS: Draw face is in the vertex tools');

  // Reference image opacity.
  const plain = EditableMesh.fromGeometry(new THREE.BoxGeometry(1, 1, 1), 'box');
  m.meshes.push(plain);
  assert.equal(m.setReferenceOpacity(reference.id, 0.4), true);
  assert.equal(reference.opacity, 0.4);
  assert.equal(referenceObject.material.opacity, 0.4, 'The image fades right away');
  assert.equal(createMaterial(reference).opacity, 0.4, 'and stays faded when rebuilt');
  m.setReferenceOpacity(reference.id, 0);
  assert.equal(reference.opacity, 0.05, 'Never faded all the way out');
  assert.equal(m.setReferenceOpacity(plain.id, 0.4), false, 'Only reference images have it');
  assert.equal(plain.opacity, 1);
  m.selection = { meshId: reference.id, type: 'object', indices: [] };
  m.selectedMeshIds = [reference.id];
  assert.equal(selectedReferenceImage(m), reference, 'The slider shows for a selected reference image');
  m.selection = { meshId: plain.id, type: 'object', indices: [] };
  m.selectedMeshIds = [plain.id];
  assert.equal(selectedReferenceImage(m), null, 'and not for a plain object');
  m.selection = { meshId: null, type: 'object', indices: [] };
  m.selectedMeshIds = [];
  assert.equal(selectedReferenceImage(m), null, 'and not with nothing selected');
  console.log('PASS: reference image opacity');
} finally {
  await server.close();
}
