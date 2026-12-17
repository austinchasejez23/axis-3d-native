// Regression: for a new user, Hints turn themselves off on the third launch
// (after the first two). Turning Hints on shows every hint again, and once the
// user sets the toggle it stays the way they set it. Someone who used the app
// before this is not a new user and keeps their setting.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const memory = new Map();
globalThis.localStorage = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, String(value)),
  removeItem: (key) => memory.delete(key),
};

// One app launch: a fresh module loader each time, so every start-up module
// runs exactly once per launch, the same as in the app.
const servers = [];
async function launch() {
  const server = await createServer({
    configFile: false, root: process.cwd(), resolve: { alias: { '@': process.cwd() + '/src' } },
    server: { middlewareMode: true, hmr: false },
    optimizeDeps: { noDiscovery: true, entries: [] }, appType: 'custom', logLevel: 'silent',
  });
  servers.push(server);
  // Same order as main.jsx.
  await server.ssrLoadModule('/src/lib/helpHint.js');
  const hints = await server.ssrLoadModule('/src/lib/hints.js');
  const { theme } = await server.ssrLoadModule('/src/lib/theme.js');
  return { hints, theme };
}
const launches = () => JSON.parse(memory.get('axis3d.helpHint.v1') || '{}').sessions;
try {
  // A brand-new install.
  let { hints, theme } = await launch();
  assert.equal(launches(), 1, 'Each launch is counted once');
  assert.equal(theme.hintsEnabled, true, 'Launch 1: Hints on');
  hints.countHintShown('library');
  hints.completeHint('transform');
  ({ hints, theme } = await launch());
  assert.equal(launches(), 2, 'Each launch is counted once');
  assert.equal(theme.hintsEnabled, true, 'Launch 2: Hints still on');
  ({ hints, theme } = await launch());
  assert.equal(theme.hintsEnabled, false, 'Launch 3: Hints turned themselves off');
  ({ hints, theme } = await launch());
  assert.equal(theme.hintsEnabled, false, 'Launch 4: still off');

  // Turned back on: every hint shows again, and it stays on.
  assert.equal(hints.hintPending('library'), false);
  assert.equal(hints.hintPending('transform'), false);
  hints.setHintsEnabled(true);
  assert.equal(theme.hintsEnabled, true);
  assert.equal(hints.hintPending('library'), true, 'Turning Hints on shows a hint already shown');
  assert.equal(hints.hintPending('transform'), true, 'Turning Hints on shows a hint already used');
  for (let i = 0; i < 3; i++) ({ hints, theme } = await launch());
  assert.equal(theme.hintsEnabled, true, 'Turned on by the user, it stays on');

  // Turned off by the user: stays off.
  hints.setHintsEnabled(false);
  ({ hints, theme } = await launch());
  assert.equal(theme.hintsEnabled, false);
  console.log('PASS: a new user’s Hints turn off after two launches; turning them on shows every hint again');

  // Someone who used the app before this (no launch count yet, but app
  // settings saved): not a new user, so Hints are left on.
  memory.clear();
  memory.set('gestura_wireframe_default_v3', '1');
  for (let i = 0; i < 4; i++) ({ hints, theme } = await launch());
  assert.equal(theme.hintsEnabled, true, 'An existing user keeps Hints on');
  console.log('PASS: an existing user keeps their Hints setting');
} finally {
  await Promise.all(servers.map((server) => server.close()));
}
