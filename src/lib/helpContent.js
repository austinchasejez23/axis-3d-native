import {
  Move3D, Magnet, Crosshair, ImagePlus, Palette, Hand, ArrowLeftRight, EyeOff, Grid3x3,
  PaintBucket, Paintbrush, SprayCan, Blend, Check, Undo2, Ban, Plus, SlidersHorizontal,
  FlipHorizontal2, Box,
} from 'lucide-react';
import { ProtractorIcon, MeasureIcon } from '@/lib/toolIcons';
import ResistanceIcon from '@/components/modeler/ResistanceIcon';
import OrientationResetIcon from '@/components/modeler/OrientationResetIcon';
import { TOOLS } from '@/lib/tools';

// Main Help page: [title, text]. A blank line in the text starts a new paragraph.
export const HELP_BASICS = [
  ['Rearrange tools', 'Touch and hold a tool, then drag it to a new position.'],
  ['Hide tools', 'Touch and hold a tool followed by tapping any additional tool(s) then select Hide.'],
  ['Display hidden tools', 'Use the arrow above the tools to expand hidden tools.'],
  ['Tools', 'Tapping an already selected mode will open its toolset.'],
  ['Display', 'Change the Background, Grid and Highlight colors in Menu > Viewport > Colors.\n\nGrid, Orthographic, Tool labels, Wireframe and Dimensions can be toggled on or off in Menu > Viewport.'],
  ['Grid', 'Menu > Viewport > Grid. Change grid size, step or toggle grid off.'],
  ['Manipulator handles', 'Manipulator handles can be toggled on using its button on the right viewport.'],
];

// Gestures page: [name, description].
export const HELP_GESTURES = [
  ['Orbit', 'Drag one finger on empty space to orbit camera view'],
  ['Pan', 'Drag two fingers over canvas to pan camera view'],
  ['Zoom In/Out', 'Pinch or Spread to zoom camera view in or out'],
  ['Select', 'Tap any object, face, edge or vertex to select'],
  ['Multi-select', 'Touch and hold any object, face, edge or vertex to enter multiselect. Additional selections can be made by tapping or dragging'],
  ['Multi-select Box', 'Touch and hold empty canvas space to start multi-select box then drag to expand selection'],
  ['Rotate', 'Twist two fingers over selected mesh to rotate'],
  ['Scale', 'Pinch or spread over selected object for equal scale'],
  ['Single Axis Scale', 'Drag two fingers over a selection to scale only along the drag axis'],
  ['Manipulator', 'Move, rotate and scale with the Manipulator handles when manipulator is toggled on'],
];

// Materials page: the Paint, Material and Texture tabs of the Materials panel.
export const HELP_MATERIALS = [
  {
    title: 'Paint',
    entries: [
      { key: 'paint:fill', label: 'Fill', icon: PaintBucket, desc: 'Fills the selection with the color when you Apply' },
      { key: 'paint:brush', label: 'Brush', icon: Paintbrush, desc: 'Apply paint using a brush' },
      { key: 'paint:spray', label: 'Spray', icon: SprayCan, desc: 'Apply paint using spray' },
      { key: 'paint:apply', label: 'Apply', icon: Check, desc: 'Applies the paint to the selection.' },
      { key: 'paint:undo', label: 'Undo', icon: Undo2, desc: 'Undoes the last paint stroke or preview.' },
      { key: 'paint:remove', label: 'Remove paint', icon: Ban, desc: 'Removes all paint from the object.' },
      { key: 'paint:save', label: 'Save color', icon: Plus, desc: 'Adds the current color to the saved colors. Tap a saved color to use it.' },
      { key: 'paint:sliders', label: 'Size, Opacity, Hardness', icon: SlidersHorizontal, desc: 'Size, Opacity and Hardness shape brush and spray strokes.' },
    ],
  },
  {
    title: 'Texture',
    entries: [
      { key: 'texture:add', label: 'Add', icon: Plus, desc: 'Add any image from device to use as texture' },
      { key: 'texture:merge', label: 'Merge', icon: Blend, desc: 'Allows color to be added with texture' },
      { key: 'texture:seamless', label: 'Seamless', icon: FlipHorizontal2, desc: 'Mirrors the texture at its edges so repeats show no seams.' },
      { key: 'texture:wrap', label: 'Wrap', icon: Box, desc: 'Chooses how the texture projects onto the object' },
      { key: 'texture:sliders', label: 'Texture sliders', icon: SlidersHorizontal, desc: 'Scale, Rotation and Opacity adjust the texture.' },
    ],
  },
];


// General tools. `aliases` are the other labels a button can show.
const G = [
  { key: 'reference', label: 'Reference', icon: ImagePlus, desc: 'Imports an image from your devices local storage to use as a modeling reference' },
  { key: 'materials', label: 'Materials', icon: Palette, desc: `Applies colors, materials and textures to objects.` },
  { key: 'sculpt', label: 'Sculpt', icon: Hand, desc: `Pushes, pulls and smooths the surface as you drag across it; a touch just off an object's edge still sculpts it. Pull draws the surface toward the camera and Push presses it away. Stays open until its X or another tool.` },
  { key: 'free_transform', label: 'Free Transform', icon: Move3D, desc: 'Moves, rotates and scales the selection without axis restrictions' },
  { key: 'protractor', label: 'Protractor', icon: ProtractorIcon, desc: 'Shows the angle of the selected edge relative to vertical.' },
  { key: 'measure', label: 'Measure', icon: MeasureIcon, desc: 'Measures the distance between two tapped points.' },
  { key: 'convert', label: 'Convert', icon: ArrowLeftRight, desc: 'Converts the selection between object, face, edge and vertex. Its list opens above the button, or in the nearest clear space when something is in the way.' },
  { key: 'display', label: 'Display selected', aliases: ['Display hidden'], icon: EyeOff, desc: 'Shows only the selection and hides everything else. Tap again to show everything.' },
];

// A tool left out here has no entry in Help.
const desc = {
  object: {
    merge: 'Merges nearby vertices',
    mirror: 'Creates a mirrored copy of the selected object.',
    soft_normals: 'Smooths the shading across faces without changing the shape. Hard normals restores sharp shading.',
    combine: 'Merges the selected objects into a single mesh',
    separate: "Separates any mesh into individual objects that aren't physically welded",
    divide: 'Subdivides the mesh equally',
    boolean: 'Opens Subtract, Union and Intersect',
    subtract: 'Removes the volume of one object from another',
    union: 'Fuses two overlapping objects into one solid object',
    intersect: 'Keeps only the volume where two objects overlap',
    smooth: 'Relaxes vertices to even out the surface',
    clone: 'Duplicates the selected object',
    radial_array: 'Duplicates the object in a circle around an axis',
    linear_array: 'Duplicates the object in a straight line',
    lock: "Locks the selected object(s) so they can't be edited",
  },
  face: {
    draw_face: 'Draw an outline to create a new face.',
    detach: 'Separates the selected face(s) from the object.',
    clone: 'Duplicates the selected faces as a separate object',
    bridge: 'Connects two selected faces',
    extrude: 'Pull, expand or shrink the selected faces into new geometry',
    dissolve: 'Merges two or more selected faces that touch along an edge into one face.',
  },
  edge: {
    create_face_border: 'Creates a face across selected border edge(s) that complete a loop',
    bridge: 'Connects two selected edges with new geometry',
    split: 'Divides the selected edges',
    draw_cut: 'Creates new edges through selected points',
    bevel: 'Bevels the selected edges or add sweep radius',
    extrude: 'Pulls the selected edges out into a new face',
    select_ring: 'Selects a ring of connected edges',
    select_loop: 'Selects a continuous loop of edges',
    cut_loop: 'Adds an edge loop around the object',
    dissolve: 'Removes the selected edges and merges the faces on either side of each into one face.',
  },
  vertex: {
    create_face: 'Creates a face from the selected vertices.',
    add_vertex: 'Adds a vertex(s) on any tapped edge',
    connect: 'Connects the selected vertices with edges',
    target_merge: 'Moves a vertex onto a target vertex and merges them.',
    merge: 'Merges the selected vertices at the mid-point',
    bevel: 'Rounds the selected corner vertices into a curved corner.',
    dissolve: 'Removes the selected vertices and merges the faces around each into one face.',
  },
};

const ALIASES = { soft_normals: ['Hard normals'], lock: ['Unlock'] };

const modeEntries = (mode) => TOOLS[mode].pages[0].filter((t) => desc[mode][t.id]).map((t) => ({
  key: `${mode}:${t.id}`, mode, label: t.label, aliases: ALIASES[t.id] || [], icon: t.icon, desc: desc[mode][t.id],
}));

const segments = { key: 'object:segments', mode: 'object', label: 'Segments', icon: Grid3x3, desc: `Sets the segment count of a primitive shape.` };

const SIDE = [
  { key: 'side:orientation', side: 'orientation', label: 'Reset orientation', icon: OrientationResetIcon, desc: 'Resets axis orientation of only the selected object. Double tap for properties' },
  { key: 'side:snap', side: 'snap', label: 'Snapping', icon: Magnet, desc: `Snaps movement to set distances and angles. Double-tap to open its settings panel. Its settings are also in Menu > Settings > Snapping.` },
  { key: 'side:precision', side: 'precision', label: 'Precision', icon: ResistanceIcon, desc: 'Adds resistance to slow and smooth movements for more precise editing. Double tap for properties' },
  { key: 'side:focus', side: 'focus', label: 'Focus', icon: Crosshair, desc: 'Re-centers the camera on the selection.' },
];

// Tools grouped by mode: Object, Face, Edge, Vertex, General, then the side buttons.
export const HELP_SECTIONS = [
  { title: 'Object tools', entries: [...modeEntries('object'), segments] },
  { title: 'Face tools', entries: modeEntries('face') },
  { title: 'Edge tools', entries: modeEntries('edge') },
  { title: 'Vertex tools', entries: modeEntries('vertex') },
  { title: 'General tools', entries: G.map((e) => ({ ...e, key: `general:${e.key}`, mode: 'general' })) },
  { title: 'Side buttons', entries: SIDE },
];

const HELP_ENTRIES = HELP_SECTIONS.flatMap((section) => section.entries);

const norm = (s) => (s || '').replace(/\n/g, ' ').trim().toLowerCase();

// Find the entry for a tapped tool: a side button by id, or a grid tool by label
// (preferring the grid it was tapped in).
export function findHelpEntry({ id, label, announceLabel, mode }) {
  if (id) return HELP_ENTRIES.find((e) => e.side === id) || null;
  const names = [norm(label), norm(announceLabel)].filter(Boolean);
  const matches = HELP_ENTRIES.filter((e) => !e.side && [e.label, ...(e.aliases || [])].some((n) => names.includes(norm(n))));
  return matches.find((e) => e.mode === mode) || matches[0] || null;
}
