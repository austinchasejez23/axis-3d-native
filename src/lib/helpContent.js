import {
  Globe, Scan, Move3D, Magnet, Crosshair, ImagePlus, Palette, Hand, ArrowLeftRight, EyeOff, Grid3x3,
  PaintBucket, Paintbrush, SprayCan, Blend, Pipette, Check, Undo2, Ban, Plus, SlidersHorizontal,
  Sun, Spline, RotateCcw, Image, FlipHorizontal2, Box, LayoutGrid,
  MoveHorizontal, RotateCw, Scaling,
} from 'lucide-react';
import { ProtractorIcon, MeasureIcon } from '@/lib/toolIcons';
import ResistanceIcon from '@/components/modeler/ResistanceIcon';
import OrientationResetIcon from '@/components/modeler/OrientationResetIcon';
import ManipulatorIcon from '@/components/modeler/ManipulatorIcon';
import { TOOLS } from '@/lib/tools';

// Basics shown at the top of the main Help page.
export const HELP_BASICS = [
  'Rearrange tools: touch and hold a tool, then drag it to a new position.',
  'Hide tools: touch and hold a tool, tap any others to add them, then select Hide. One tool is enough.',
  'Show tools: use the arrow above the tools to reveal hidden tools, select them, then select Show.',
  'Open a mode\'s tools: tap its button on the bottom bar again (or Tools). The button stays in the bottom row while they are open; tap it again to close them.',
  'Change the Background, Grid and Highlight colors: Menu > Viewport > Colors.',
  'Grid size and step: tap Grid in Menu > Viewport. Typed values apply with the check mark.',
  'Toggle Grid, Orthographic, Tool labels, Wireframe and Dimensions: Menu > Viewport.',
  'Open the settings for Free Transform, Snapping and Resistance: double-tap the button.',
  'Move, rotate and scale with handles: tap the Manipulator button on the right, under the X/Y/Z axes, then pick Move, Rotate or Scale under it.',
];

// Gestures page: [name, description].
export const HELP_GESTURES = [
  ['Orbit', 'Drag one finger on empty space.'],
  ['Pan', 'Drag two fingers.'],
  ['Zoom', 'Pinch two fingers in or out.'],
  ['Select', 'Tap an object, face, edge or vertex.'],
  ['Select multiple', 'Touch and hold the model, then tap more. A tap that selects nothing ends it and clears the selection.'],
  ['Box select', 'Touch and hold empty space, then drag a box.'],
  ['Deselect', 'Tap empty space, or tap the selection again.'],
  ['Move', 'Drag the selected item.'],
  ['Rotate', 'Twist two fingers.'],
  ['Scale', 'Pinch two fingers.'],
  ['Scale along one direction', 'Move two fingers along that direction.'],
  ['With the Manipulator on', 'Move, rotate and scale with the handles instead. Dragging, twisting or pinching on the selection moves the camera.'],
];

// Materials page: the Paint, Material and Texture tabs of the Materials panel.
export const HELP_MATERIALS = [
  {
    title: 'Paint',
    entries: [
      { key: 'paint:wheel', label: 'Color wheel', icon: Palette, desc: 'Picks the paint color. The slider beside it sets brightness.' },
      { key: 'paint:fill', label: 'Fill', icon: PaintBucket, desc: 'Fills the selection with the color when you Apply.' },
      { key: 'paint:brush', label: 'Brush', icon: Paintbrush, desc: 'Paints by dragging across the surface, only while the Paint tab is open. In Material and Texture, taps select as usual.' },
      { key: 'paint:spray', label: 'Spray', icon: SprayCan, desc: 'Sprays soft paint as you drag across the surface, only while the Paint tab is open. In Material and Texture, taps select as usual.' },
      { key: 'paint:eyedropper', label: 'Eyedropper', icon: Pipette, desc: 'Tap the model to take a color from it.' },
      { key: 'paint:apply', label: 'Apply', icon: Check, desc: 'Applies the paint to the selection.' },
      { key: 'paint:undo', label: 'Undo', icon: Undo2, desc: 'Undoes the last paint stroke or preview.' },
      { key: 'paint:remove', label: 'Remove paint', icon: Ban, desc: 'Removes all paint from the object.' },
      { key: 'paint:save', label: 'Save color', icon: Plus, desc: 'Adds the current color to the saved colors. Tap a saved color to use it.' },
      { key: 'paint:sliders', label: 'Size, Opacity, Hardness', icon: SlidersHorizontal, desc: 'Size, Opacity and Hardness shape brush and spray strokes. While Size moves, a ring in the middle of the screen shows how big a dab is.' },
    ],
  },
  {
    title: 'Material',
    entries: [
      { key: 'material:environment', label: 'Environment', icon: Sun, desc: 'Chooses the scene reflected in shiny surfaces: Off, Studio, Shop, City, Sunset, Light Studio, Desert or Graffiti.' },
      { key: 'material:soft', label: 'Soft Norms', icon: Spline, desc: 'Smooths the shading across faces without changing the shape, on every selected object. Tap again for sharp shading.' },
      { key: 'material:default', label: 'Default', icon: RotateCcw, desc: 'Resets the material sliders to a new object\'s values.' },
      { key: 'material:apply', label: 'Apply', icon: Check, desc: 'Keeps the material changes.' },
      { key: 'material:sliders', label: 'Material sliders', icon: SlidersHorizontal, desc: 'Metal, Rough, Opacity, Glow, Reflect, Blur and Clear coat shape the surface. Tint and Tint amount color it.' },
    ],
  },
  {
    title: 'Texture',
    entries: [
      { key: 'texture:none', label: 'None', icon: Ban, desc: 'Removes the texture from the object.' },
      { key: 'texture:add', label: 'Add', icon: Plus, desc: 'Applies an image from your device as a texture.' },
      { key: 'texture:presets', label: 'Texture presets', icon: Image, desc: 'Round thumbnails apply a built-in texture.' },
      { key: 'texture:merge', label: 'Merge', icon: Blend, desc: 'Blends the texture with the object\'s color.' },
      { key: 'texture:seamless', label: 'Seamless', icon: FlipHorizontal2, desc: 'Mirrors the texture at its edges so repeats show no seams.' },
      { key: 'texture:wrap', label: 'Wrap', icon: Box, desc: 'Chooses how the texture projects onto the object: Box, Planar, Cylinder or Sphere.' },
      { key: 'texture:uv', label: 'UV', icon: LayoutGrid, desc: 'Opens the UV Editor: the object\'s surface laid flat on the image. The object needs a texture first. Drag a piece to move it, twist to turn it, pinch to resize it. Seams lets you tap edges on the model to cut along; Cut angle (off to start) also cuts every edge sharper than it. Unwrap starts the layout again, Pack fits the pieces back into the square, Flip mirrors the selected piece, Undo steps back through UV edits only. Back returns to Texture, the check mark applies and closes, X undoes the changes and closes.' },
      { key: 'texture:apply', label: 'Apply', icon: Check, desc: 'Keeps the texture changes.' },
      { key: 'texture:sliders', label: 'Texture sliders', icon: SlidersHorizontal, desc: 'Scale, Rotation and Opacity adjust the texture.' },
    ],
  },
];

const SP = 'Has a settings panel';

// General tools. `aliases` are the other labels a button can show.
const G = [
  { key: 'reference', label: 'Reference', icon: ImagePlus, desc: 'Imports an image to use as a modeling reference.' },
  { key: 'materials', label: 'Materials', icon: Palette, desc: `Applies colors, materials and textures to objects. ${SP}: Paint, Material and Texture.` },
  { key: 'sculpt', label: 'Sculpt', icon: Hand, desc: `Pushes, pulls and smooths the surface as you drag across it; a touch just off an object's edge still sculpts it. Pull draws the surface toward the camera and Push presses it away. Stays open until its X or another tool. ${SP}: brush, size, intensity, axes, and Undo for the last stroke.` },
  { key: 'free_transform', label: 'Free Transform', icon: Move3D, desc: `Moves, rotates and scales the selection directly by touch. ${SP}: move, rotate and scale values.` },
  { key: 'protractor', label: 'Protractor', icon: ProtractorIcon, desc: 'Shows the angle of the selected edge relative to vertical.' },
  { key: 'measure', label: 'Measure', icon: MeasureIcon, desc: 'Measures the distance between two tapped points.' },
  { key: 'convert', label: 'Convert', icon: ArrowLeftRight, desc: 'Converts the selection between object, face, edge and vertex. Its list opens above the button, or in the nearest clear space when something is in the way.' },
  { key: 'display', label: 'Display selected', aliases: ['Display hidden'], icon: EyeOff, desc: 'Shows only the selection and hides everything else. Tap again to show everything.' },
];

const desc = {
  object: {
    merge: 'Welds nearby vertices into one to clean up the mesh.',
    mirror: 'Creates a mirrored copy of the object across an axis.',
    soft_normals: 'Smooths the shading across faces without changing the shape, on every selected object. Hard normals restores sharp shading.',
    combine: 'Merges the selected objects into a single mesh.',
    separate: 'Splits disconnected parts of a mesh into separate objects.',
    divide: 'Subdivides the mesh to add faces and edges.',
    boolean: 'Opens Subtract, Union and Intersect.',
    subtract: 'Removes the volume of one object from another. In its panel, select an object and tap Add under Base object, select the other and tap Add under Cutter object, then tap Subtract.',
    union: 'Fuses two overlapping objects into one solid. In its panel, select an object and tap Add under First object, select the other and tap Add under Second object, then tap Union.',
    intersect: 'Keeps only the volume where two objects overlap. In its panel, select an object and tap Add under First object, select the other and tap Add under Second object, then tap Intersect.',
    smooth: 'Relaxes vertices to even out the surface.',
    clone: 'Duplicates the selected object.',
    radial_array: `Duplicates the object in a circle around an axis. ${SP}: count, radius (in your unit), axis and follow.`,
    linear_array: `Duplicates the object in a straight line. ${SP}: count, distance between (the space between copies: 0 has them touching, below 0 overlaps them), direction and reverse.`,
    lock: 'Locks the selected objects so they can\'t be edited. With nothing selected the button becomes Unlock, which releases every locked object.',
    delete: 'Deletes the selected object.',
  },
  face: {
    draw_face: `Draws an outline to create a new face. ${SP}: axis, grid, straight edge and align.`,
    detach: 'Separates the selected faces from the object.',
    clone: 'Duplicates the selected faces.',
    bridge: 'Connects two selected faces with new geometry.',
    extrude: 'Pulls the selected faces out into new geometry in the direction you drag them: along one axis, or freely with Free Move on.',
    dissolve: 'Merges two or more selected faces that touch along an edge into one face.',
    delete: 'Deletes the selected faces.',
  },
  edge: {
    create_face_border: 'Creates a face across selected border edges.',
    bridge: 'Connects two selected edges with new geometry.',
    split: 'Divides the selected edges into smaller edges.',
    draw_cut: `Slices across the model through the points you tap. ${SP}: delete last point and snap.`,
    bevel: `Rounds or chamfers the selected edges. ${SP}: radius (in your unit), segments, smooth and sweep.`,
    extrude: 'Pulls the selected edges out into new faces in the direction you drag them: along one axis, or freely with Free Move on.',
    select_ring: `Selects a ring of connected edges. ${SP}: skip and offset.`,
    select_loop: `Selects a continuous loop of edges. ${SP}: skip and offset.`,
    cut_loop: `Adds an edge loop around the object. ${SP}: cut, center, straight and follow.`,
    dissolve: 'Removes the selected edges and merges the faces on either side of each into one face.',
    delete: 'Deletes selected edges that lie between two faces, joining those faces into one. An outer border edge stays.',
  },
  vertex: {
    create_face: 'Creates a face from the selected vertices.',
    add_vertex: `Adds a vertex on an edge where you tap. ${SP}: center on edge and delete last.`,
    connect: 'Connects the selected vertices with edges.',
    target_merge: 'Moves a vertex onto a target vertex and merges them.',
    merge: 'Merges the selected vertices at a single point.',
    bevel: `Rounds the selected corner vertices into a curved corner. ${SP}: radius (in your unit), segments, smooth and sweep.`,
    dissolve: 'Removes the selected vertices and merges the faces around each into one face.',
    delete: 'Deletes selected vertices that lie partway along a straight edge. A corner of a face cannot be deleted.',
  },
};

const ALIASES = { soft_normals: ['Hard normals'], lock: ['Unlock'] };

const modeEntries = (mode) => TOOLS[mode].pages[0].map((t) => ({
  key: `${mode}:${t.id}`, mode, label: t.label, aliases: ALIASES[t.id] || [], icon: t.icon, desc: desc[mode][t.id],
}));

const segments = { key: 'object:segments', mode: 'object', label: 'Segments', icon: Grid3x3, desc: `Sets the segment count of a primitive shape. ${SP}.` };

const SIDE = [
  { key: 'side:clay', side: 'clay', label: 'Clay', icon: Globe, desc: 'Displays the model in plain clay shading.' },
  { key: 'side:transparent', side: 'transparent', label: 'Transparent', icon: Scan, desc: 'Makes the model see-through.' },
  { key: 'side:orientation', side: 'orientation', label: 'Reset orientation', icon: OrientationResetIcon, desc: `Sets the selected objects' rotation to 0° without moving them, lining their own axes up with the world axes so scaling follows the world axes. With faces, edges or vertices selected, only their rotation values go to 0° and the object isn't changed. Double-tap to open its panel and undo the last reset of an object.` },
  { key: 'side:free', side: 'free', label: 'Free Transform', icon: Move3D, desc: `Turns Free Transform on or off. Double-tap to open its settings panel.` },
  { key: 'side:snap', side: 'snap', label: 'Snapping', icon: Magnet, desc: `Snaps movement to set distances and angles. Double-tap to open its settings panel: distance and angle. They are also in Menu > Settings > Snapping.` },
  { key: 'side:precision', side: 'precision', label: 'Resistance', icon: ResistanceIcon, desc: `Adds resistance to moving, turning and scaling for finer control. Double-tap to open its settings panel: at 50% the selection moves 1/4 as far as your finger, at 80% 1/25.` },
  { key: 'side:focus', side: 'focus', label: 'Focus', icon: Crosshair, desc: 'Re-centers the camera on the selection.' },
  { key: 'side:handles', side: 'handles', label: 'Manipulator', icon: ManipulatorIcon, desc: 'Turns the manipulator on or off. When it is on, you move, rotate and scale the selection with handles, and finger gestures on the selection move the camera instead. Move, Rotate and Scale show under this button. You can switch between them with or without a selection.' },
  { key: 'side:handle-move', side: 'handle-move', label: 'Move', icon: MoveHorizontal, desc: 'Shows arrows on the selection. Drag an arrowhead to move the selection along that arrow. Drag the dot in the middle to move it freely.' },
  { key: 'side:handle-rotate', side: 'handle-rotate', label: 'Rotate', icon: RotateCw, desc: 'Shows rings around the selection. Drag the thick part of a ring around the middle to rotate the selection on that ring. Drag the dot in the middle to rotate it freely in any direction.' },
  { key: 'side:handle-scale', side: 'handle-scale', label: 'Scale', icon: Scaling, desc: 'Shows cubes on the selection. Drag a cube out to stretch the selection that way, or in to shrink it. Drag the dot in the middle to scale it evenly: right or up makes it bigger, left or down makes it smaller.' },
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
