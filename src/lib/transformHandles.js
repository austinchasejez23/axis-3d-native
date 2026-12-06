import * as THREE from 'three';
import { makeFatSegments } from '@/lib/fatLines';
import { theme } from '@/lib/theme';
import { selectionSize, snapActive } from '@/lib/snapping';
import { refreshTransformHighlights } from '@/lib/highlightFollow';

// Handle mode: Move arrows, Rotate rings and Scale cubes drawn on the
// selection, plus a center dot that works freely in the current mode: free
// move in Move, free rotate in Rotate, even scale in Scale. While the mode is on,
// these handles are the only way to move, turn or resize the selection by
// touch or mouse; the camera works as always.
//
// Handles follow the tilt of the selected object (or of the object the
// selected faces, edges or vertices belong to). Several objects together use
// the world axes.

const AXES = [
  { id: 'x', dir: new THREE.Vector3(1, 0, 0), color: 0xef4444 },
  { id: 'y', dir: new THREE.Vector3(0, 1, 0), color: 0x22c55e },
  { id: 'z', dir: new THREE.Vector3(0, 0, 1), color: 0x3b82f6 },
];
const UP = new THREE.Vector3(0, 1, 0);
// Overall size on screen, at the base text size (16px): Move and Scale reach
// this far out and the Rotate rings have this radius, so all three are the
// same size. Grows and shrinks with the rest of the interface.
const HANDLE_PX = 84;
// How far from a handle a finger can land and still grab it.
const HIT_PX = 26;
const CENTER_HIT_PX = 24;
// Move and Scale reach the same distance out (1). Their shafts are thin and
// taper to nothing toward the center, stopping short of the center dot, and
// end where the cone or cube starts. Proportions follow the reference: a
// long cone, a small cube.
const SHAFT_START = 0.12;
const SHAFT_RADIUS = 0.018; // at the outer end: about 3 px across
const CONE_LENGTH = 0.28;
const CONE_RADIUS = 0.08;
const CUBE_SIZE = 0.14;
const tipStart = (tool) => 1 - (tool === 'scale' ? CUBE_SIZE : CONE_LENGTH);
// Rotate: a thin ring with one thicker band on it. The band is the handle.
const RING_PX = 1.5;
const BAND_PX = 5;
const BAND_SPAN = 0.75; // radians of ring the band covers
const RING_SEGMENTS = 96;
const DOT_RADIUS = 0.07;
const ORDER = 1200;
// An arm pointing almost straight at the camera can't be dragged reliably: it
// is shown faded and can't be grabbed.
const MIN_ARM = 0.3;
// Each band sits halfway between the other two axes, on whichever of the two
// opposite sides faces the camera more; it swaps sides as the view turns.
const BAND_SIDES = {
  x: [new THREE.Vector3(0, 1, 1).normalize(), new THREE.Vector3(0, -1, -1).normalize()],
  y: [new THREE.Vector3(1, 0, 1).normalize(), new THREE.Vector3(-1, 0, -1).normalize()],
  z: [new THREE.Vector3(1, 1, 0).normalize(), new THREE.Vector3(-1, -1, 0).normalize()],
};
// How much better the other side must face the camera before the band swaps,
// so it doesn't flicker when both face it about equally.
const SWAP_MARGIN = 0.12;
// Rings facing the camera more than this turn like a dial (see the drag start).
const DIAL_MIN_FACING = 0.2;
// Closer to the center than this, the finger's angle around it is too jumpy
// to turn by.
const DIAL_DEAD_PX = 12;

const _v = new THREE.Vector3();
const _resolution = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

// The interface's size relative to the 16px base text size, re-read after
// the window resizes.
let remScale = null;
let resizeHooked = false;
function uiScale() {
  if (!resizeHooked && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('resize', () => { remScale = null; });
    resizeHooked = true;
  }
  if (remScale == null) {
    const root = typeof document !== 'undefined' ? document.documentElement : null;
    const size = root && typeof getComputedStyle === 'function' ? parseFloat(getComputedStyle(root).fontSize) : NaN;
    remScale = Number.isFinite(size) && size > 0 ? size / 16 : 1;
  }
  return remScale;
}
const handlePx = () => HANDLE_PX * uiScale();

// ---------------------------------------------------------------------------
// What is selected, and where its center is. Working the center out walks
// the selected geometry, so between drags it is only redone when something
// visibly changed, and at most a few times a second otherwise.

const IDLE_REFRESH_MS = 250;

function transformKey(manager) {
  const ids = manager.isGroupMode() ? manager.selectedMeshIds : [manager.selection?.meshId];
  let key = '';
  for (const id of ids) {
    const m = manager.getMesh(id);
    if (!m) continue;
    key += `${m.position.x},${m.position.y},${m.position.z},${m.rotation.x},${m.rotation.y},${m.rotation.z},${m.scale.x},${m.scale.y},${m.scale.z},${m.vertices.length};`;
  }
  return key;
}

function selectionInfo(manager, force = false) {
  const key = `${manager.selectionKey()}|${manager.selectionMode}|${manager.editVersion || 0}|${manager.undoStack?.length || 0}|${manager.redoStack?.length || 0}|${transformKey(manager)}`;
  const now = performance.now();
  const cached = manager._handleSelection;
  if (!force && !manager._handleDrag && cached && cached.key === key && now - cached.at < IDLE_REFRESH_MS) return cached;
  let has = false, points = 0;
  if (manager.isGroupMode()) {
    has = true;
    points = 2;
  } else {
    const sel = manager.selection;
    if (sel?.meshId && manager.getMesh(sel.meshId)) {
      points = sel.type === 'object' ? 2 : manager.getSelectedVertexIds().length;
      has = sel.type === 'object' || points > 0;
    }
  }
  const info = { key, at: now, has, points, center: has ? manager.getSelectionCenter().clone() : null };
  manager._handleSelection = info;
  return info;
}

// Tools own the touch while they run, so no handles then.
function toolBusy(manager) {
  return !!(manager.surfaceMode || manager.sculptTool?.active || manager.paintTool || manager.extrudeDrag
    || manager.drawMode || manager.addVertexMode || manager.cutMode || manager.measureMode
    || manager._radialArray || manager.eyedropper || manager.lightingEdit);
}

export function handleModeOn() {
  return theme.handleModeEnabled;
}

export function handlesShown(manager, force = false) {
  return handleModeOn() && !toolBusy(manager) && selectionInfo(manager, force).has;
}

// Rotate and Scale need more than one point: only a single selected vertex
// rules them out. With nothing selected any mode can be picked.
export function handleToolApplies(manager, tool = theme.handleTool, force = false) {
  if (tool === 'move') return true;
  const info = selectionInfo(manager, force);
  return !info.has || info.points > 1;
}

// ---------------------------------------------------------------------------
// Where handles sit

function selectionQuaternion(manager) {
  if (manager.isGroupMode()) return new THREE.Quaternion();
  const mesh = manager.getMesh(manager.selection?.meshId);
  return mesh ? new THREE.Quaternion().setFromEuler(mesh.rotation) : new THREE.Quaternion();
}

function worldPerPixel(manager, point) {
  const camera = manager.camera;
  _v.copy(point).applyMatrix4(camera.matrixWorldInverse);
  const depth = camera.isOrthographicCamera ? manager.cameraDist : Math.max(camera.near, -_v.z);
  manager.renderer.getSize(_resolution);
  return (2 * depth * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / Math.max(1, _resolution.y);
}

// The rings' directions. They line up with the selection when it is made,
// then stay put: turning one ring with the manipulator only moves that ring,
// not the others with it. They line up again when the selection changes or
// its rotation is changed some other way (Reset orientation, typed values,
// undo or redo).
function ringQuaternion(manager) {
  const live = selectionQuaternion(manager);
  const key = `${manager.selectionKey()}|${manager.selectionMode}|${manager.isGroupMode() ? 'group' : ''}`;
  let rings = manager._ringFrame;
  if (!rings || rings.key !== key) {
    rings = manager._ringFrame = { key, q: live.clone(), seen: live.clone() };
  } else if (manager._handleDrag?.committed) {
    rings.seen.copy(live);
  } else if (live.angleTo(rings.seen) > 1e-6) {
    rings.q.copy(live);
    rings.seen.copy(live);
  }
  return rings.q.clone();
}

// After a manipulator drag the selection's new rotation is the rings' own
// doing, so it doesn't line them up again.
function ringsSeeDrag(manager) {
  if (manager._ringFrame) manager._ringFrame.seen.copy(selectionQuaternion(manager));
}

function frame(manager, force = false) {
  const center = selectionInfo(manager, force).center?.clone() || manager.getSelectionCenter().clone();
  const q = theme.handleTool === 'rotate' ? ringQuaternion(manager) : selectionQuaternion(manager);
  const length = worldPerPixel(manager, center) * handlePx();
  const axes = AXES.map((axis) => ({ ...axis, world: axis.dir.clone().applyQuaternion(q).normalize() }));
  return { center, q, length, axes };
}

function toScreen(manager, point) {
  const rect = manager.renderer.domElement.getBoundingClientRect();
  const p = point.clone().project(manager.camera);
  return { x: rect.left + (p.x * 0.5 + 0.5) * rect.width, y: rect.top + (-p.y * 0.5 + 0.5) * rect.height, z: p.z };
}

function segmentDistance(px, py, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / len2)) : 0;
  return Math.hypot(px - (a.x + dx * t), py - (a.y + dy * t));
}

// ---------------------------------------------------------------------------
// Drawing

function flatMaterial(color) {
  return new THREE.MeshBasicMaterial({ color, depthTest: false, depthWrite: false, toneMapped: false, transparent: true });
}

// Cones and cubes are shaded like the reference: lit faces brighter, the
// rest never darker than about half their color.
function shadedMaterial(color) {
  const base = new THREE.Color(color);
  return new THREE.MeshLambertMaterial({
    color: base.clone().multiplyScalar(0.6), emissive: base.clone().multiplyScalar(0.5),
    depthTest: false, depthWrite: false, toneMapped: false, transparent: true,
  });
}

function line(points, color, width, renderer) {
  const seg = makeFatSegments(points, color, width, renderer);
  seg.material.depthTest = false;
  return seg;
}

function arc(from, to, segments) {
  const points = [];
  for (let i = 0; i < segments; i++) {
    const a = from + ((to - from) * i) / segments, b = from + ((to - from) * (i + 1)) / segments;
    points.push(Math.cos(a), 0, Math.sin(a), Math.cos(b), 0, Math.sin(b));
  }
  return points;
}

function armPart(axis, tool) {
  const part = new THREE.Group();
  const start = tipStart(tool);
  // A thin spike: full width at the cone or cube, a point toward the center.
  const shaft = new THREE.Mesh(new THREE.ConeGeometry(SHAFT_RADIUS, start - SHAFT_START, 12), flatMaterial(axis.color));
  shaft.rotation.x = Math.PI;
  shaft.position.y = (SHAFT_START + start) / 2;
  part.add(shaft);
  const head = tool === 'scale'
    ? new THREE.Mesh(new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE), shadedMaterial(axis.color))
    : new THREE.Mesh(new THREE.ConeGeometry(CONE_RADIUS, CONE_LENGTH, 20), shadedMaterial(axis.color));
  head.position.y = start + (1 - start) / 2;
  part.add(head);
  part.quaternion.setFromUnitVectors(UP, axis.dir);
  return part;
}

function ringPart(axis, renderer) {
  const part = new THREE.Group();
  part.add(line(arc(0, Math.PI * 2, RING_SEGMENTS), axis.color, RING_PX, renderer));
  const band = line(arc(-BAND_SPAN / 2, BAND_SPAN / 2, 16), axis.color, BAND_PX, renderer);
  part.add(band);
  part.userData.band = band;
  part.userData.side = 0;
  part.quaternion.setFromUnitVectors(UP, axis.dir);
  return part;
}

function build(manager, tool) {
  const root = new THREE.Group();
  root.name = 'Transform handles';
  const parts = {};
  for (const axis of AXES) {
    parts[axis.id] = tool === 'rotate' ? ringPart(axis, manager.renderer) : armPart(axis, tool);
    root.add(parts[axis.id]);
  }
  parts.center = new THREE.Mesh(new THREE.SphereGeometry(DOT_RADIUS, 16, 12), flatMaterial(theme.highlightColor));
  root.add(parts.center);
  root.traverse((child) => { child.renderOrder = ORDER; child.raycast = () => {}; });
  manager.scene.add(root);
  return { root, parts, tool };
}

function dispose(handles) {
  handles.root.removeFromParent();
  handles.root.traverse((child) => { child.geometry?.dispose(); child.material?.dispose(); });
}

function setOpacity(part, opacity) {
  part.traverse((child) => { if (child.material) child.material.opacity = opacity; });
}

function towardCamera(manager, center) {
  const camera = manager.camera;
  if (camera.isOrthographicCamera) return camera.getWorldDirection(new THREE.Vector3()).negate();
  return camera.position.clone().sub(center).normalize();
}

// Puts each ring's band on the side of the ring facing the camera.
function placeBands(manager, handles, f) {
  const toCam = towardCamera(manager, f.center);
  const inverse = new THREE.Quaternion();
  for (const axis of AXES) {
    const part = handles.parts[axis.id];
    const sides = BAND_SIDES[axis.id];
    const score = sides.map((side) => side.clone().applyQuaternion(f.q).dot(toCam));
    const current = part.userData.side;
    if (score[1 - current] > score[current] + SWAP_MARGIN) part.userData.side = 1 - current;
    // The chosen side in the ring's own flat circle, as an angle around it.
    const local = sides[part.userData.side].clone().applyQuaternion(inverse.copy(part.quaternion).invert());
    part.userData.band.rotation.y = -Math.atan2(local.z, local.x);
  }
}

// While a ring is dragged its band turns with the selection, so it stays
// under the finger instead of holding its place facing the camera.
const _q = new THREE.Quaternion();
function followBand(manager, handles, f) {
  const drag = manager._handleDrag;
  if (!drag?.committed || drag.hit.kind !== 'axis' || !drag.bandStart) return;
  const part = handles.parts[drag.hit.axis];
  const local = drag.bandStart.clone().applyAxisAngle(drag.hit.dir, drag.turned || 0)
    .applyQuaternion(_q.copy(f.q).invert())
    .applyQuaternion(_q.copy(part.quaternion).invert());
  part.userData.band.rotation.y = -Math.atan2(local.z, local.x);
}

export function updateTransformHandles(manager) {
  const shown = handlesShown(manager);
  let handles = manager._handles;
  if (!shown) {
    if (handles) handles.root.visible = false;
    return null;
  }
  const tool = theme.handleTool;
  if (!handles || handles.tool !== tool) {
    if (handles) dispose(handles);
    handles = manager._handles = build(manager, tool);
  }
  const f = frame(manager);
  _v.copy(f.center).applyMatrix4(manager.camera.matrixWorldInverse);
  handles.root.visible = -_v.z > manager.camera.near || manager.camera.isOrthographicCamera;
  handles.root.position.copy(f.center);
  handles.root.quaternion.copy(f.q);
  handles.root.scale.setScalar(f.length);
  if (tool === 'rotate') {
    placeBands(manager, handles, f);
    followBand(manager, handles, f);
  }
  handles.root.updateMatrixWorld(true);
  manager.renderer.getSize(_resolution);
  const drag = manager._handleDrag?.committed ? manager._handleDrag.hit : null;
  const applies = handleToolApplies(manager, tool);
  const c = toScreen(manager, f.center);
  for (const axis of f.axes) {
    const part = handles.parts[axis.id];
    // While a handle is dragged, only that handle shows.
    part.visible = applies && (!drag || (drag.kind === 'axis' && drag.axis === axis.id));
    if (tool !== 'rotate') {
      const e = toScreen(manager, f.center.clone().addScaledVector(axis.world, f.length));
      setOpacity(part, Math.hypot(e.x - c.x, e.y - c.y) < MIN_ARM * handlePx() ? 0.3 : 1);
    }
    part.traverse((child) => { child.material?.resolution?.copy(_resolution); });
  }
  // The center dot, in the highlight color.
  handles.parts.center.visible = !drag || drag.kind === 'center';
  handles.parts.center.material.color.set(theme.highlightColor);
  return handles;
}

export function disposeTransformHandles(manager) {
  if (manager._handles) dispose(manager._handles);
  manager._handles = null;
}

// ---------------------------------------------------------------------------
// Grabbing: the center dot, a cone, a cube or a band, or a finger landing
// reasonably close to one. Shafts and the thin part of a ring don't grab.

export function pickHandle(manager, x, y) {
  if (!handlesShown(manager, true)) return null;
  const handles = updateTransformHandles(manager);
  if (!handles?.root.visible) return null;
  const f = frame(manager);
  const c = toScreen(manager, f.center);
  // A single vertex can't be turned or scaled: then only Move's dot works.
  if (!handleToolApplies(manager)) {
    return theme.handleTool === 'move' && Math.hypot(x - c.x, y - c.y) <= CENTER_HIT_PX * uiScale() ? { kind: 'center' } : null;
  }
  if (Math.hypot(x - c.x, y - c.y) <= CENTER_HIT_PX * uiScale()) return { kind: 'center' };
  const tool = theme.handleTool;
  const reach = HIT_PX * uiScale();
  let best = null;
  for (const axis of f.axes) {
    const part = handles.parts[axis.id];
    if (tool === 'rotate') {
      const band = part.userData.band;
      for (let i = 0; i <= 12; i++) {
        const a = -BAND_SPAN / 2 + (BAND_SPAN * i) / 12;
        const point = band.localToWorld(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
        const s = toScreen(manager, point);
        const d = Math.hypot(x - s.x, y - s.y);
        if (d <= reach && (!best || d < best.distance)) best = { kind: 'axis', axis: axis.id, dir: axis.world, point, distance: d };
      }
    } else {
      const e = toScreen(manager, f.center.clone().addScaledVector(axis.world, f.length));
      if (Math.hypot(e.x - c.x, e.y - c.y) < MIN_ARM * handlePx()) continue;
      const a = toScreen(manager, part.localToWorld(new THREE.Vector3(0, tipStart(tool), 0)));
      const b = toScreen(manager, part.localToWorld(new THREE.Vector3(0, 1, 0)));
      const d = segmentDistance(x, y, a, b);
      if (d <= reach && (!best || d < best.distance)) best = { kind: 'axis', axis: axis.id, dir: axis.world, distance: d };
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// Dragging

function rayAt(manager, x, y) {
  _raycaster.setFromCamera(manager.screenToNDC(x, y), manager.camera);
  return _raycaster.ray;
}

// The direction, on the plane of the ring being dragged, from its center to
// the spot under the finger; null when the finger's ray misses the plane.
const _plane = new THREE.Plane();
function ringPlanePoint(manager, drag, x, y) {
  _plane.setFromNormalAndCoplanarPoint(drag.hit.dir, drag.origin);
  const at = rayAt(manager, x, y).intersectPlane(_plane, new THREE.Vector3());
  if (!at) return null;
  const v = at.sub(drag.origin);
  const len = v.length();
  return len > 1e-9 ? v.divideScalar(len) : null;
}

// Where along the line through `origin` in direction `dir` the screen point
// lands (the line point closest to the ray under the finger).
function lineParam(manager, origin, dir, x, y) {
  const ray = rayAt(manager, x, y);
  const w0 = origin.clone().sub(ray.origin);
  const b = dir.dot(ray.direction);
  const denom = 1 - b * b;
  if (denom < 1e-4) return null;
  return (b * ray.direction.dot(w0) - dir.dot(w0)) / denom;
}

// Size of the selection along the dragged scale axis.
function sizeAlong(manager, drag) {
  const sel = manager.selection;
  if (manager.isGroupMode() || sel.type === 'object') return selectionSize(manager)?.[drag.hit.axis] || 0;
  const mesh = manager.getMesh(sel.meshId);
  if (!mesh) return 0;
  const wm = manager.getWorldMatrix(mesh);
  let min = Infinity, max = -Infinity;
  for (const id of manager.getSelectedVertexIds()) {
    const v = mesh.getVertex(id);
    if (!v) continue;
    const d = _v.set(v.x, v.y, v.z).applyMatrix4(wm).dot(drag.hit.dir);
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return max > min ? max - min : 0;
}

// Faces, edges and vertices stretch along the handle's direction (which
// follows their object's tilt) about the selection's center.
function scaleSubAlong(manager, dir, factor) {
  const mesh = manager.getMesh(manager.selection.meshId);
  if (!mesh || mesh.locked) return;
  const center = manager.getSelectionCenter();
  manager._lockForTransform(mesh);
  const wm = manager.getWorldMatrix(mesh);
  for (const id of manager.getSelectedVertexIds()) {
    const v = mesh.getVertex(id);
    if (!v) continue;
    const along = _v.set(v.x, v.y, v.z).applyMatrix4(wm).sub(center).dot(dir);
    const delta = manager.worldToLocalDelta(mesh, dir.clone().multiplyScalar(along * (factor - 1)));
    v.x += delta.x; v.y += delta.y; v.z += delta.z;
  }
  manager.rebuildThreeMesh(mesh.id);
  refreshTransformHighlights(manager);
  manager.updateHud();
}

function dominantAxis(dir) {
  const a = [Math.abs(dir.x), Math.abs(dir.y), Math.abs(dir.z)];
  return a[0] >= a[1] && a[0] >= a[2] ? 'x' : a[1] >= a[2] ? 'y' : 'z';
}

export function beginHandleDrag(manager, hit, x, y) {
  const f = frame(manager);
  manager._handleDrag = { hit, startX: x, startY: y, origin: f.center.clone(), length: f.length, committed: false, lastAngle: 0 };
}

function commit(manager) {
  const drag = manager._handleDrag;
  drag.committed = true;
  if (manager.multiSelect) manager._msManipulated = true;
  manager.beginHeavyEdit();
  manager.pushUndo();
  const tool = theme.handleTool;
  const free = drag.hit.kind === 'center';
  drag.tool = tool;
  manager.activeAction = tool;
  // The value that changes most: the world axis the handle points along most.
  manager.activeAxis = free ? null : dominantAxis(drag.hit.dir);
  const mesh = manager.getMesh(manager.selection?.meshId);
  if (free) {
    // The center dot: free move, free rotate or even scale.
    drag.lastX = drag.startX;
    drag.lastY = drag.startY;
    drag.lastRatio = 1;
    if (tool === 'rotate') {
      manager.rotatePivot = drag.origin.clone();
      manager.activeRotation = 0;
      manager.activeRotationAxis = null;
    }
    return;
  }
  if (tool === 'scale' && mesh && manager.selection.type === 'object' && !manager.isGroupMode()) {
    // The size you see change (W, H or D), not the object's own axis letter.
    manager.activeAxis = manager.dimensionAxisOf(mesh, drag.hit.axis);
  }
  if (tool === 'rotate') {
    manager.rotatePivot = drag.origin.clone();
    manager.activeRotation = 0;
    manager.activeRotationAxis = manager.activeAxis;
    // The band's direction on screen where it was grabbed: dragging along it
    // turns forward, against it backward.
    const radius = drag.hit.point.clone().sub(drag.origin);
    const turned = (angle) => drag.origin.clone().add(radius.clone().applyAxisAngle(drag.hit.dir, angle));
    const a = toScreen(manager, drag.hit.point);
    let b = toScreen(manager, turned(0.05));
    let tx = b.x - a.x, ty = b.y - a.y;
    if (Math.hypot(tx, ty) < 0.5) {
      // Seen exactly edge-on there: use where a bigger turn would take it.
      b = toScreen(manager, turned(0.5));
      tx = b.x - a.x; ty = b.y - a.y;
    }
    const len = Math.hypot(tx, ty) || 1;
    drag.tangent = { x: tx / len, y: ty / len };
    // Where the grabbed band's middle points, in the world, so it can turn
    // with the selection during the drag.
    const handles = manager._handles;
    const part = handles?.parts[drag.hit.axis];
    drag.turned = 0;
    drag.bandStart = part ? new THREE.Vector3(Math.cos(-part.userData.band.rotation.y), 0, Math.sin(-part.userData.band.rotation.y))
      .applyQuaternion(part.quaternion).applyQuaternion(handles.root.quaternion).normalize() : null;
    // A ring seen from the front or at an angle turns with the finger going
    // round it, like a dial: the finger's spot is found on the ring's own
    // plane, so the band stays under the finger. Seen nearly edge-on the ring
    // is a flat line on screen, so then the finger pushes it along the band.
    const c = toScreen(manager, drag.origin);
    const facing = drag.hit.dir.dot(towardCamera(manager, drag.origin));
    drag.dial = null;
    if (Math.abs(facing) > DIAL_MIN_FACING) {
      const start = ringPlanePoint(manager, drag, drag.startX, drag.startY);
      drag.dial = { x: c.x, y: c.y, last: start || radius.normalize() };
    }
  }
  if (tool === 'scale') {
    const c = toScreen(manager, drag.origin);
    const e = toScreen(manager, drag.origin.clone().addScaledVector(drag.hit.dir, drag.length));
    const len = Math.hypot(e.x - c.x, e.y - c.y) || 1;
    drag.screenAxis = { x: (e.x - c.x) / len, y: (e.y - c.y) / len };
    const start = (drag.startX - c.x) * drag.screenAxis.x + (drag.startY - c.y) * drag.screenAxis.y;
    drag.startReach = Math.abs(start) > 8 ? start : len;
    drag.startSize = sizeAlong(manager, drag);
  }
}

// Returns true while a handle drag owns the pointer.
export function updateHandleDrag(manager, x, y) {
  const drag = manager._handleDrag;
  if (!drag) return false;
  if (!drag.committed) {
    if (Math.hypot(x - drag.startX, y - drag.startY) <= theme.gestureMoveThreshold) return true;
    commit(manager);
  }
  const precision = manager.precisionFactor ?? 1;
  const { hit, origin } = drag;
  const tool = drag.tool || theme.handleTool;

  if (hit.kind === 'center' && tool === 'move') {
    // Free move: the selection follows the finger across the screen.
    const delta = manager.screenToWorldDrag(drag.startX, drag.startY, x, y, origin).multiplyScalar(precision);
    manager.translateSelection(origin.clone().add(delta).sub(manager.getSelectionCenter()));
  } else if (hit.kind === 'center' && tool === 'rotate') {
    // Free rotate: the selection turns the way the finger moves, as if the
    // finger rolled it: right turns its front to the right, down turns it
    // down. One ring radius of travel turns one radian.
    const dx = x - drag.lastX, dy = y - drag.lastY;
    drag.lastX = x;
    drag.lastY = y;
    const travel = Math.hypot(dx, dy);
    if (!travel) return true;
    const right = new THREE.Vector3().setFromMatrixColumn(manager.camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(manager.camera.matrixWorld, 1);
    const axis = up.multiplyScalar(dx).addScaledVector(right, dy).normalize();
    const angle = (travel / handlePx()) * precision;
    manager.rotateSelectionAroundAxis(angle, axis, origin);
    manager.activeRotation = (manager.activeRotation || 0) + angle;
  } else if (hit.kind === 'center' && tool === 'scale') {
    // Even scale: dragging right or up grows the selection, left or down
    // shrinks it; one arm length of travel doubles it.
    const along = (x - drag.startX) - (y - drag.startY);
    const ratio = Math.max(0.01, 1 + (along / handlePx()) * precision);
    const factor = ratio / drag.lastRatio;
    drag.lastRatio = ratio;
    if (Math.abs(factor - 1) > 1e-6) manager.scaleSelection(factor, origin);
  } else if (tool === 'move') {
    const t0 = lineParam(manager, origin, hit.dir, drag.startX, drag.startY);
    const t = lineParam(manager, origin, hit.dir, x, y);
    if (t0 == null || t == null) return true;
    const target = origin.clone().addScaledVector(hit.dir, (t - t0) * precision);
    manager.translateSelection(target.sub(manager.getSelectionCenter()));
  } else if (tool === 'rotate') {
    let step;
    if (drag.dial) {
      // The turn is the angle, on the ring's plane, from where the finger
      // was to where it is now.
      const dial = drag.dial;
      if (Math.hypot(x - dial.x, y - dial.y) < DIAL_DEAD_PX) return true;
      const now = ringPlanePoint(manager, drag, x, y);
      if (!now) return true;
      const delta = Math.atan2(hit.dir.dot(dial.last.clone().cross(now)), dial.last.dot(now));
      dial.last = now;
      step = delta * precision;
    } else {
      // Edge-on: one ring radius of finger travel along the band turns one radian.
      const along = (x - drag.startX) * drag.tangent.x + (y - drag.startY) * drag.tangent.y;
      const angle = (along / handlePx()) * precision;
      step = angle - drag.lastAngle;
      drag.lastAngle = angle;
    }
    if (step) {
      drag.turned += step;
      manager.rotateSelectionAroundAxis(step, hit.dir, origin);
      manager.activeRotation = (manager.activeRotation || 0) + step;
    }
  } else if (tool === 'scale') {
    if (!(drag.startSize > 1e-9)) return true;
    const along = (x - drag.startX) * drag.screenAxis.x + (y - drag.startY) * drag.screenAxis.y;
    const ratio = Math.max(0.01, (drag.startReach + along * precision) / drag.startReach);
    let target = drag.startSize * ratio;
    // Snapping: the size lands on whole snap steps.
    const spacing = Number(theme.snapDistance);
    if (snapActive() && spacing > 0) target = Math.max(spacing, Math.round(target / spacing) * spacing);
    const current = sizeAlong(manager, drag);
    if (!(current > 1e-9)) return true;
    const factor = target / current;
    if (Math.abs(factor - 1) < 1e-6) return true;
    const sel = manager.selection;
    if (manager.isGroupMode() || sel.type === 'object') manager.scaleSelectionAxis(hit.axis, factor, origin);
    else scaleSubAlong(manager, hit.dir, factor);
  }
  return true;
}

export function endHandleDrag(manager) {
  const drag = manager._handleDrag;
  manager._handleDrag = null;
  if (!drag) return false;
  manager.activeAction = 'idle';
  manager.activeAxis = null;
  manager.activeRotation = 0;
  manager.activeRotationAxis = null;
  manager.rotatePivot = null;
  if (drag.committed) ringsSeeDrag(manager);
  manager.updateHud();
  return true;
}

export function handleDragging(manager) {
  return !!manager._handleDrag;
}
