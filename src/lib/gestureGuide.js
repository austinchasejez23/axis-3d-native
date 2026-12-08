// Shared gesture-help content: the full guide shown in the Guides sheet.
// (The rotating top-of-screen tips live in contextTips.js instead.)

export const GUIDE_SECTIONS = [
  {
    title: 'Camera controls',
    items: [
      'Drag one finger on empty space to orbit around the model.',
      'Drag two fingers together on empty space to pan.',
      'Pinch or spread two fingers on empty space to zoom out or in.',
    ],
  },
  {
    title: 'Transformations',
    items: [
      'Tap geometry to select it.',
      'Hold a finger on geometry to start multiple selection. Tap other parts to add or remove them, or drag across parts to select several at once. A tap that selects nothing ends multiple selection and clears it.',
      'Hold a finger on empty space, then drag to box-select everything inside the box.',
      'Drag one finger directly on selected geometry to move it.',
      'Place two fingers on selected geometry and twist to rotate.',
      'Pinch or spread two fingers on selected geometry to scale.',
      'Slide two fingers in the same direction over selected geometry to scale along the direction of the gesture.',
    ],
  },
  {
    title: 'Manipulator',
    items: [
      'Tap the Manipulator button on the right, under Reset orientation, to turn it on. Move, Rotate and Scale show under it.',
      'Move: drag an arrowhead to move along that arrow.',
      'Rotate: drag the thick part of a ring around the middle to rotate on that ring.',
      'Scale: drag a cube to stretch or shrink that way.',
      'The dot in the middle moves freely in Move, rotates freely in Rotate, and scales evenly in Scale.',
      'While it is on, dragging, twisting or pinching on the selection moves the camera instead.',
    ],
  },

];