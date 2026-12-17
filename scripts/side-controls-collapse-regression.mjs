import assert from 'node:assert/strict';
import fs from 'node:fs';

// Protect the layout and interaction wiring without requiring a browser-only
// theme hook to render under Node's server renderer.
const source = fs.readFileSync('src/components/modeler/TopBar.jsx', 'utf8');
const viewport = fs.readFileSync('src/components/modeler/ViewportModeButtons.jsx', 'utf8');
const boost = fs.readFileSync('src/components/modeler/RenderBoostButtons.jsx', 'utf8');
// Reset orientation moved to the right-hand panel, above the Manipulator.
const right = fs.readFileSync('src/components/modeler/HandleModeButtons.jsx', 'utf8');

assert.match(source, /ChevronLeft, ChevronRight/, 'Fixed control must support both chevron directions');
assert.match(source, /sideControlsExpanded, setSideControlsExpanded/);
assert.match(source, /sideChevronFacesRight, setSideChevronFacesRight/);
assert.match(source, /onClick=\{toggleSideControls\}/);
assert.match(source, /setSideControlsExpanded\(nextExpanded\)/);
assert.match(source, /aria-expanded=\{expanded\}/);
assert.match(source, /aria-controls="axis-side-controls"/);
assert.match(source, /id="axis-side-controls"/);
assert.match(source, /onTransitionEnd=\{\(event\) => \{/);
assert.match(source, /event\.propertyName === 'transform'/);
assert.match(source, /setSideChevronFacesRight\(!sideControlsExpanded\)/,
  'Chevron direction changes after the slide transition completes');
assert.match(source, /translateX\(calc\(-100% - 12px\)\)/,
  'Collapsed panel must slide fully past the left screen edge');
assert.match(source, /sideControlsRef\.current\.inert = !expanded/,
  'Off-screen controls must be inert and unavailable to keyboard focus');
assert.match(source, /motion-reduce:transition-none/);
assert.match(source, /\+ 3\.5rem\)/, 'Fixed chevron sits right under Menu, where the triangle counter was');
assert.match(source, /\+ 6\.5rem\)/, 'Six controls sit under the chevron, moved up with it');
assert.match(source, /<ViewportModeButtons clay=\{clayViewport\} transparent=\{transparentViewport\}/);
assert.match(source, /<RenderBoostButtons freeTransform=\{freeTransform\}/);
assert.match(source, /transition-transform duration-300 ease-in-out/, 'Entire group must animate as one');
for (const label of ['Toggle clay viewport', 'Toggle transparent viewport']) {
  assert.ok(viewport.includes('aria-label="' + label + '"'), 'Retain ' + label);
}
for (const label of [
  'Toggle free transform',
  'Toggle snapping', 'Toggle resistance', 'Focus on selection',
]) {
  assert.ok(boost.includes('aria-label="' + label + '"'), 'Retain ' + label);
}
assert.ok(!boost.includes('aria-label="Reset orientation"'), 'Reset orientation is no longer on the left');
assert.ok(right.includes('aria-label="Reset orientation"'), 'Reset orientation is on the right, above the Manipulator');
assert.ok(right.indexOf('aria-label="Reset orientation"') < right.indexOf('aria-label="Toggle manipulator"'), 'Reset orientation sits above the Manipulator');
console.log('PASS: fixed chevron, six side buttons, off-screen slide, return transition, and keyboard accessibility');
