import * as THREE from 'three';

// Standalone measurement computation operating on a SceneManager instance,
// kept here so the (large) SceneManager stays untouched. Returns screen-space
// labels in scene (world) units for the current selection.
// option: 'edge' (per-edge lengths) | 'bbox' (W×H×D) | 'both'.
// object mode -> the few forward-most edges / object bbox;
// face mode   -> edges of selected faces / their bbox;
// edge mode   -> selected edges / their endpoints' bbox;
// vertex mode -> while moving, the edges attached to the selected vertices.
export function getMeasurements(manager, option = 'edge', showConnectingEdges = false) {
  const out = [];
  const sel = manager.selection;
  if (!sel.meshId) return out;
  const mesh = manager.getMesh(sel.meshId);
  if (!mesh) return out;
  const mode = manager.selectionMode;
  const wm = manager.getWorldMatrix(mesh);
  const rect = manager.renderer.domElement.getBoundingClientRect();
  const project = (worldPoint) => {
    const ndc = worldPoint.clone().project(manager.camera);
    if (ndc.z < -1 || ndc.z > 1) return null;
    return {
      x: ((ndc.x + 1) / 2) * rect.width + rect.left,
      y: ((-ndc.y + 1) / 2) * rect.height + rect.top,
    };
  };
  const addEdge = (va, vb, connecting = false) => {
    const wa = new THREE.Vector3(va.x, va.y, va.z).applyMatrix4(wm);
    const wb = new THREE.Vector3(vb.x, vb.y, vb.z).applyMatrix4(wm);
    const mid = wa.clone().lerp(wb, 0.5);
    // Hide labels for edges that are occluded (not visible from the camera).
    if (manager.isWorldPointVisible && !manager.isWorldPointVisible(mid)) return;
    const screen = project(mid);
    if (!screen) return;
    out.push({ x: screen.x, y: screen.y, length: wa.distanceTo(wb), stretchDimension: connecting });
  };

  const wantEdge = option === 'edge' || option === 'both';
  const wantBbox = option === 'bbox' || option === 'both';
  const edges = mesh.getEdges();

  // A selected face displays the lengths of the edges forming its boundary.
  // Count each perimeter edge once, including when several adjacent faces
  // are selected. The labels update continuously as the face changes shape.
  if (wantEdge && mode === 'face' && sel.indices.length) {
    const selectedFaces = new Set(sel.indices);
    const edgeCounts = new Map();
    for (const fi of selectedFaces) {
      const face = mesh.faces[fi];
      if (!face) continue;
      for (let i = 0; i < face.length; i++) {
        const a = face[i], b = face[(i + 1) % face.length];
        const key = [a, b].sort((x, y) => x - y).join(',');
        const entry = edgeCounts.get(key) || { a, b, count: 0 };
        entry.count++;
        edgeCounts.set(key, entry);
      }
    }
    for (const { a, b, count } of edgeCounts.values()) {
      if (count !== 1) continue;
      const va = mesh.getVertex(a), vb = mesh.getVertex(b);
      if (va && vb) addEdge(va, vb);
    }
  }

  // While stretching a face, also show connecting-edge lengths, where one
  // endpoint belongs to the face and the other to surrounding geometry.
  if (wantEdge && mode === 'face' && sel.indices.length &&
      (showConnectingEdges || manager.activeAction === 'move' || manager.activeAction === 'scale')) {
    const faceVertices = new Set();
    for (const fi of sel.indices) {
      for (const gi of mesh.getCoplanarFaceGroup(fi)) {
        for (const vid of mesh.faces[gi] || []) faceVertices.add(vid);
      }
    }
    const seen = new Set();
    for (const edge of edges) {
      if (faceVertices.has(edge.v1) === faceVertices.has(edge.v2)) continue;
      const key = [edge.v1, edge.v2].sort((a, b) => a - b).join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      const va = mesh.getVertex(edge.v1), vb = mesh.getVertex(edge.v2);
      if (va && vb) addEdge(va, vb, true);
    }
  }

  // Show an individual length for every selected edge, including multi-select.
  // Deduplicate indices so the same edge never receives overlapping labels.
  if (wantEdge && mode === 'edge' && sel.indices.length > 0) {
    for (const index of new Set(sel.indices)) {
      const e = edges[index];
      if (!e) continue;
      const va = mesh.getVertex(e.v1), vb = mesh.getVertex(e.v2);
      if (va && vb) addEdge(va, vb);
    }
  }

  // When a selected edge moves, its endpoints also change the lengths of
  // neighboring edges attached to unselected vertices. Show those live,
  // just as face movement shows the connecting edges.
  if (wantEdge && mode === 'edge' && sel.indices.length &&
      (showConnectingEdges || manager.activeAction === 'move' || manager.activeAction === 'scale')) {
    const movingVertices = new Set();
    const selectedEdgeKeys = new Set();
    const keyFor = (a, b) => a < b ? a + ',' + b : b + ',' + a;
    for (const index of new Set(sel.indices)) {
      const edge = edges[index];
      if (!edge) continue;
      movingVertices.add(edge.v1);
      movingVertices.add(edge.v2);
      selectedEdgeKeys.add(keyFor(edge.v1, edge.v2));
    }
    const seen = new Set(selectedEdgeKeys);
    for (const edge of edges) {
      const key = keyFor(edge.v1, edge.v2);
      if (seen.has(key)) continue;
      if (!movingVertices.has(edge.v1) && !movingVertices.has(edge.v2)) continue;
      seen.add(key);
      const va = mesh.getVertex(edge.v1), vb = mesh.getVertex(edge.v2);
      if (va && vb) addEdge(va, vb, true);
    }
  }

  // Moving vertices shows, live, the lengths of every edge attached to them,
  // the same way moving an edge shows the edges attached to its ends (and
  // they stay up for a few seconds after, the same way).
  if (wantEdge && mode === 'vertex' && sel.indices.length &&
      (showConnectingEdges || manager.activeAction === 'move' || manager.activeAction === 'scale')) {
    const movingVertices = new Set();
    for (const index of new Set(sel.indices)) {
      const vertex = mesh.vertices[index];
      if (vertex) movingVertices.add(vertex.id);
    }
    const seen = new Set();
    for (const edge of edges) {
      if (!movingVertices.has(edge.v1) && !movingVertices.has(edge.v2)) continue;
      const key = edge.v1 < edge.v2 ? edge.v1 + ',' + edge.v2 : edge.v2 + ',' + edge.v1;
      if (seen.has(key)) continue;
      seen.add(key);
      const va = mesh.getVertex(edge.v1), vb = mesh.getVertex(edge.v2);
      if (va && vb) addEdge(va, vb, true);
    }
  }

  if (wantEdge && mode === 'object') {
    // In object mode only the few forward-most edges — closest to the camera,
    // and not occluded — carry labels, never every edge of the object. Only the
    // object's real edges count: the remembered "visible" list can still hold
    // two points that are no longer joined (after a bevel, say), which gave
    // labels like 35 in spanning two sections.
    const candidates = [];
    for (const e of edges) {
      const va = mesh.getVertex(e.v1), vb = mesh.getVertex(e.v2);
      if (!va || !vb) continue;
      const wa = new THREE.Vector3(va.x, va.y, va.z).applyMatrix4(wm);
      const wb = new THREE.Vector3(vb.x, vb.y, vb.z).applyMatrix4(wm);
      const mid = wa.clone().lerp(wb, 0.5);
      // Orthographic: nearest by depth along the view, not by distance from the eye.
      candidates.push({ va, vb, dist: manager.camera.isOrthographicCamera ? -mid.applyMatrix4(manager.camera.matrixWorldInverse).z : manager.camera.position.distanceTo(mid) });
    }
    candidates.sort((a, b) => a.dist - b.dist);
    for (const c of candidates.slice(0, 3)) addEdge(c.va, c.vb);
  }

  if (wantBbox) {
    const ids = new Set();
    if (mode === 'object' || mode === 'face') {
      for (const v of mesh.vertices) ids.add(v.id);
    } else if (mode === 'edge') {
      for (const ei of sel.indices) {
        const e = edges[ei];
        if (e) { ids.add(e.v1); ids.add(e.v2); }
      }
    }
    const pts = [];
    for (const vid of ids) {
      const v = mesh.getVertex(vid);
      if (v) pts.push(new THREE.Vector3(v.x, v.y, v.z).applyMatrix4(wm));
    }
    if (pts.length > 0) {
      const min = new THREE.Vector3(Infinity, Infinity, Infinity);
      const max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
      for (const p of pts) { min.min(p); max.max(p); }
      const center = min.clone().lerp(max, 0.5);
      const screen = project(center);
      if (screen) {
        const dims = [
          { prefix: 'W', length: max.x - min.x },
          { prefix: 'H', length: max.y - min.y },
          { prefix: 'D', length: max.z - min.z },
        ];
        dims.forEach((d, i) => out.push({ x: screen.x, y: screen.y + (i - 1) * 14, length: d.length, prefix: d.prefix }));
      }
    }
  }

  return out;
}