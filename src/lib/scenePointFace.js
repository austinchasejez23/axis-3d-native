import * as THREE from 'three';
import { EditableMesh } from '@/lib/EditableMesh';
import { cleanupCommittedTopology } from '@/lib/meshTopologyInvariants';
import { makeVertexDots } from '@/lib/vertexDots';
import { makeFatSegments } from '@/lib/fatLines';
import { theme } from '@/lib/theme';
import { notifyUnavailable } from '@/lib/unavailable';

// Vertex tools' Draw face: tap points onto a base (a face or reference image
// picked with Set base). Each new point is joined to the last one. Tapping
// the first point again, or Create face, turns the points into one face. The
// faces wait as previews until the check mark adds them, each as its own
// object; nothing is ever added to the base.

// Screen reach for tapping the first point to close the outline.
const CLOSE_PX = 24;
// A tap this close to another point adds nothing.
const SAME_POINT_PX = 12;

function disposeObject(object) {
  object?.traverse((child) => { child.geometry?.dispose(); child.material?.dispose(); });
}

// Corners projected onto the base plane, for the shape checks.
function flatten(points, normal) {
  const xAxis = new THREE.Vector3();
  const helper = Math.abs(normal.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  xAxis.crossVectors(helper, normal).normalize();
  const yAxis = new THREE.Vector3().crossVectors(normal, xAxis);
  return points.map((p) => new THREE.Vector2(p.dot(xAxis), p.dot(yAxis)));
}

function signedArea(flat) {
  let area = 0;
  for (let i = 0; i < flat.length; i++) {
    const p = flat[i], q = flat[(i + 1) % flat.length];
    area += p.x * q.y - q.x * p.y;
  }
  return area / 2;
}

function segmentsCross(a, b, c, d) {
  const turn = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const d1 = turn(c, d, a), d2 = turn(c, d, b), d3 = turn(a, b, c), d4 = turn(a, b, d);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

// True when two sides of the closed outline cross each other.
export function outlineCrossesItself(flat) {
  const n = flat.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      // Neighbouring sides share a corner; that isn't a crossing.
      if (j === i + 1 || (i === 0 && j === n - 1)) continue;
      if (segmentsCross(flat[i], flat[(i + 1) % n], flat[j], flat[(j + 1) % n])) return true;
    }
  }
  return false;
}

// One n-sided face through the points, facing the side the points were lifted
// to (the side the camera was on when the base was set).
export function buildPointFaceMesh(points, normal) {
  const flat = flatten(points, normal);
  const area = signedArea(flat);
  const ordered = area < 0 ? [...points].reverse() : points;
  const mesh = new EditableMesh('Drawn face');
  mesh.vertices = ordered.map((p, id) => ({ id, x: p.x, y: p.y, z: p.z }));
  mesh.faces = [mesh.vertices.map((v) => v.id)];
  mesh.invalidateCache();
  return mesh;
}

export default function applyScenePointFace(SceneManager) {
  const P = SceneManager.prototype;

  P.emitPointFaceState = /** @this {import("./SceneManager").SceneManager} */ function () {
    const mode = this.pointFaceMode;
    this.cb.onPointFaceChange?.(mode
      ? { count: mode.points.length, faces: mode.previews.length, picking: mode.picking, hasBase: !!mode.base }
      : null);
  };

  P.enterPointFaceMode = /** @this {import("./SceneManager").SceneManager} */ function () {
    this.exitPointFaceMode();
    this.clearSelection();
    this.gesture = null;
    this.gestureData = null;
    const group = new THREE.Group();
    group.name = 'Draw face points';
    this.scene.add(group);
    this.pointFaceGroup = group;
    this.pointFaceMode = { base: null, picking: false, points: [], previews: [] };
    this.emitPointFaceState();
  };

  // Redraws the points and the lines joining them, in the order placed.
  P.rebuildPointFaceMarks = /** @this {import("./SceneManager").SceneManager} */ function () {
    const group = this.pointFaceGroup;
    const mode = this.pointFaceMode;
    if (!group || !mode) return;
    for (const child of [...group.children]) { group.remove(child); disposeObject(child); }
    const points = mode.points;
    if (!points.length) return;
    if (points.length > 1) {
      const positions = [];
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
      const lines = makeFatSegments(positions, theme.highlightInt, 2, this.renderer);
      // On top of the base and anything see-through, like selection highlights.
      lines.material.depthTest = false;
      lines.renderOrder = 998;
      group.add(lines);
    }
    group.add(makeVertexDots(points.flatMap((p) => [p.x, p.y, p.z]), theme.highlightInt));
  };

  P.setPointFacePicking = /** @this {import("./SceneManager").SceneManager} */ function (picking) {
    const mode = this.pointFaceMode;
    if (!mode) return;
    if (picking && mode.points.length) {
      notifyUnavailable('Create the face or delete the points before setting a new base');
      return;
    }
    mode.picking = !!picking;
    this.emitPointFaceState();
  };

  // The base: the plane of the face tapped (any visible object, locked ones
  // included, so a locked reference image can be used). Points sit just off
  // it, on the camera's side, so the new face never flickers against it.
  P.setPointFaceBaseAt = /** @this {import("./SceneManager").SceneManager} */ function (clientX, clientY) {
    const mode = this.pointFaceMode;
    if (!mode) return false;
    const { x, y } = this.screenToNDC(clientX, clientY);
    this.pointer.set(x, y);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const objects = [...this.threeObjects.values()].map((record) => record.mesh).filter((object) => object.visible);
    const hit = this.raycaster.intersectObjects(objects, false).find((h) => h.face);
    if (!hit) return false;
    const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
    const toCamera = this.camera.position.clone().sub(hit.point);
    if (normal.dot(toCamera) < 0) normal.negate();
    if (!hit.object.geometry.boundingBox) hit.object.geometry.computeBoundingBox();
    const size = hit.object.geometry.boundingBox.clone().applyMatrix4(hit.object.matrixWorld).getSize(new THREE.Vector3()).length();
    const lift = Math.max(0.002, size * 0.001);
    mode.base = { normal, point: hit.point.clone().addScaledVector(normal, lift) };
    mode.picking = false;
    this.emitPointFaceState();
    return true;
  };

  P.pointFaceScreen = /** @this {import("./SceneManager").SceneManager} */ function (world) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const p = world.clone().project(this.camera);
    return { x: rect.left + (p.x + 1) * rect.width / 2, y: rect.top + (1 - p.y) * rect.height / 2 };
  };

  P.pointFaceTap = /** @this {import("./SceneManager").SceneManager} */ function (clientX, clientY) {
    const mode = this.pointFaceMode;
    if (!mode) return;
    if (mode.picking) {
      if (!this.setPointFaceBaseAt(clientX, clientY)) notifyUnavailable('Tap a face or reference image to set the base');
      return;
    }
    if (!mode.base) {
      notifyUnavailable('Tap Set base, then tap a face or reference image');
      return;
    }
    const distanceTo = (point) => {
      const s = this.pointFaceScreen(point);
      return Math.hypot(s.x - clientX, s.y - clientY);
    };
    if (mode.points.length >= 3 && distanceTo(mode.points[0]) <= CLOSE_PX) {
      this.createPointFace();
      return;
    }
    if (mode.points.some((point) => distanceTo(point) <= SAME_POINT_PX)) {
      notifyUnavailable('There\'s already a point there');
      return;
    }
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(mode.base.normal, mode.base.point);
    const world = this.rayToPlane(clientX, clientY, plane);
    if (!world || world.clone().sub(this.camera.position).dot(this.camera.getWorldDirection(new THREE.Vector3())) <= 0) {
      notifyUnavailable('Turn the view toward the base to place points');
      return;
    }
    mode.points.push(world);
    this.rebuildPointFaceMarks();
    this.emitPointFaceState();
  };

  P.deleteLastPointFacePoint = /** @this {import("./SceneManager").SceneManager} */ function () {
    const mode = this.pointFaceMode;
    if (!mode?.points.length) return;
    mode.points.pop();
    this.rebuildPointFaceMarks();
    this.emitPointFaceState();
  };

  // All the points become one face (a preview until the check mark).
  P.createPointFace = /** @this {import("./SceneManager").SceneManager} */ function () {
    const mode = this.pointFaceMode;
    if (!mode || !mode.base || mode.points.length < 3) return false;
    const flat = flatten(mode.points, mode.base.normal);
    const span = Math.max(...flat.map((p) => p.distanceTo(flat[0])));
    if (Math.abs(signedArea(flat)) <= span * span * 1e-6) {
      notifyUnavailable('These points are in a line, so they can\'t make a face');
      return false;
    }
    if (outlineCrossesItself(flat)) {
      notifyUnavailable('The outline crosses itself, so it can\'t make a face');
      return false;
    }
    const mesh = buildPointFaceMesh(mode.points, mode.base.normal);
    const object = new THREE.Mesh(mesh.toBufferGeometry(), this.createMaterial(mesh));
    object.name = 'Draw face preview';
    object.add(new THREE.LineSegments(mesh.toEdgesGeometry(), new THREE.LineBasicMaterial({ color: 0x0a0a0a })));
    this.scene.add(object);
    mode.previews.push({ mesh, object });
    mode.points = [];
    this.rebuildPointFaceMarks();
    this.emitPointFaceState();
    return true;
  };

  // The check mark: every preview face becomes its own object.
  P.confirmPointFaces = /** @this {import("./SceneManager").SceneManager} */ function () {
    const mode = this.pointFaceMode;
    if (!mode) return;
    const meshes = mode.previews.map((preview) => preview.mesh);
    for (const mesh of meshes) cleanupCommittedTopology(mesh);
    const committed = meshes.filter((mesh) => mesh.faces.length > 0);
    const total = [...this.meshes, ...committed].reduce((sum, mesh) => sum + mesh.getTriangleCount(), 0);
    if (this.triangleLimit && total > this.triangleLimit) { this.cb.onTriangleLimit?.(); return; }
    if (committed.length) {
      this.pushUndo();
      for (const mesh of committed) {
        while (this.meshes.some((existing) => existing.id === mesh.id)) mesh.id = Date.now() + Math.floor(Math.random() * 1000000);
        this.meshes.push(mesh);
        this.buildThreeMesh(mesh);
      }
      this.selectionMode = 'object';
      this.cb.onSelectionModeChange?.('object');
      this.setSelection({ meshId: committed[committed.length - 1].id, type: 'object', indices: [] });
    }
    this.exitPointFaceMode();
    this.updateStats();
  };

  P.exitPointFaceMode = /** @this {import("./SceneManager").SceneManager} */ function () {
    const mode = this.pointFaceMode;
    if (!mode) return;
    for (const preview of mode.previews) { this.scene.remove(preview.object); disposeObject(preview.object); }
    if (this.pointFaceGroup) {
      this.scene.remove(this.pointFaceGroup);
      disposeObject(this.pointFaceGroup);
    }
    this.pointFaceGroup = null;
    this.pointFaceMode = null;
    this.emitPointFaceState();
    window.dispatchEvent(new CustomEvent('axis-tool-closed', { detail: { label: 'Draw face' } }));
  };
}
