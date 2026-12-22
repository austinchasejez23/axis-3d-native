import { countVisualFaces } from './dissolveTools';

const OBJECT_TOOLS = new Set([
  'merge', 'mirror', 'soft_normals', 'separate', 'divide', 'smooth',
  'clone', 'radial_array', 'linear_array', 'delete',
]);
const FACE_TOOLS = new Set(['detach', 'clone', 'extrude', 'delete']);
const EDGE_TOOLS = new Set([
  'create_face_border', 'split', 'bevel', 'extrude',
  'select_ring', 'select_loop', 'dissolve', 'delete',
]);

export function getToolRequirementNotice(manager, toolId) {
  if (!manager) return 'The modeling view is not ready yet';
  const selection = manager.selection || {};
  const count = selection.indices?.length || 0;
  const mode = manager.selectionMode;
  const objectCount = manager.selectedMeshIds?.length || 0;

  if (['combine', 'subtract', 'union', 'intersect'].includes(toolId) && objectCount < 2) {
    return 'Select two or more objects first';
  }
  if (toolId.startsWith('convert_') && !selection.meshId) {
    return 'Select an object, face, edge, or vertex to convert';
  }
  if (mode === 'object' && OBJECT_TOOLS.has(toolId) && objectCount < 1) {
    if (toolId === 'merge') return 'select object to merge close verticals';
    if (toolId === 'soft_normals') return 'select object to apply soft normals';
    return `Select an object to ${toolId === 'clone' ? 'clone' : toolId.replace(/_/g, ' ')}`;
  }
  // Dissolve merges faces, so it needs at least two VISIBLE faces (a cube side
  // stored as two triangles is one face).
  if (mode === 'face' && toolId === 'dissolve') {
    const mesh = selection.meshId ? manager.getMesh?.(selection.meshId) : null;
    return countVisualFaces(mesh, selection.indices) < 2 ? 'Select two or more faces to dissolve' : null;
  }
  if (mode === 'face' && FACE_TOOLS.has(toolId) && (!selection.meshId || count < 1)) {
    return `Select one or more faces to ${toolId}`;
  }
  if (mode === 'edge' && EDGE_TOOLS.has(toolId) && (!selection.meshId || count < 1)) {
    if (toolId === 'create_face_border') return 'Select one or more edges to create a face from';
    return `Select one or more edges to ${toolId.replace(/_/g, ' ')}`;
  }
  if (mode === 'vertex') {
    if (toolId === 'target_merge') {
      // Only a tapped pair: one vertex, then the vertex it merges into.
      // Never with multiselect.
      if (manager.multiSelect || count > 1) return 'Target merge doesn\'t work with multiselect. Tap a vertex, then the vertex to merge it into';
      const pair = manager.targetMergePair;
      const validPair = pair?.meshId === selection.meshId && pair.sourceId != null && pair.sourceId !== pair.targetId;
      if (!validPair) return 'Select a source vertex, then a target vertex to merge into';
    }
    const needed = toolId === 'create_face' ? 3 : ['connect', 'merge'].includes(toolId) ? 2 : ['delete', 'bevel', 'dissolve'].includes(toolId) ? 1 : 0;
    if (count < needed) return `Select ${needed === 1 ? 'a vertex' : `${needed} or more vertices`} to ${toolId.replace(/_/g, ' ')}`;
  }
  return null;
}