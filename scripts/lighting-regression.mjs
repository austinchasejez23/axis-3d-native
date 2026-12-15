// Regression for editable light color, brightness and studio-fill handoff.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createServer } from 'vite';

// The utility module checks iframe status at module load; this is a non-DOM
// lighting test, so a minimal window sentinel is enough for Vite SSR.
globalThis.window = {};
window.self = window;
window.top = window;

const server = await createServer({
  configFile: false,
  root: process.cwd(),
  resolve: { alias: { '@': process.cwd() + '/src' } },
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true, entries: [] },
  appType: 'custom',
  logLevel: 'silent',
});

try {
  const { applySceneLights } = await server.ssrLoadModule('/src/lib/sceneLights.js');
  const { theme } = await server.ssrLoadModule('/src/lib/theme.js');
  class LightingFixture {}
  applySceneLights(LightingFixture);
  const manager = new LightingFixture();
  manager.scene = new THREE.Scene();
  manager.renderer = { shadowMap: { enabled: false, needsUpdate: false } };
  manager.dirLight = new THREE.DirectionalLight(0xffffff, 1);
  manager.ambientLight = new THREE.AmbientLight(0xffffff, 1);
  manager.hemiLight = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
  manager.fillLight = new THREE.DirectionalLight(0xffffff, 1);
  manager.sceneLights = [];
  manager.cb = {};
  manager.lightingEdit = false;

  const originalDefault = theme.defaultLightingEnabled;
  try {
    theme.set({ defaultLightingEnabled: true });
    manager.applyLighting();
    assert.equal(manager.scene.environmentIntensity, 0.5);
    const studioAmbient = manager.ambientLight.intensity;
    const studioHemi = manager.hemiLight.intensity;
    const studioFill = manager.fillLight.intensity;

    const light = manager._createSceneLight({
      id: 'test-light', type: 'directional', position: [1.2, 2, 0.8],
      rotation: [-0.65, 0.55, 0], range: 15, radius: 35,
      intensity: 2, color: '#ff0000', colorIntensity: 1,
      shadows: false, shadowIntensity: 0.65,
    });
    manager.sceneLights.push(light);
    manager.selectedLightId = light.id;
    assert.equal(light.object.visible, false, 'Default studio should hide custom light');

    theme.set({ defaultLightingEnabled: false });
    manager.applyLighting();
    assert.equal(light.object.visible, true, 'Custom edit should activate the light');
    assert.ok(manager.ambientLight.intensity > 0 && manager.ambientLight.intensity < studioAmbient);
    assert.ok(manager.hemiLight.intensity > 0 && manager.hemiLight.intensity < studioHemi);
    assert.ok(manager.fillLight.intensity >= 0 && manager.fillLight.intensity < studioFill);
    assert.ok(manager.scene.environmentIntensity > 0, 'Metallic surfaces need reflective environment in custom mode');
    // Stronger lights brighten the room shiny surfaces reflect.
    {
      const before = manager.scene.environmentIntensity;
      const strong = manager._createSceneLight({ id: 'room-test', type: 'point', position: [0, 2, 0], rotation: [0, 0, 0], range: 10, radius: 1, intensity: 5, color: '#ffffff', colorIntensity: 1, shadows: false, shadowIntensity: 0.65 });
      manager.sceneLights.push(strong);
      manager.applyLighting();
      assert.ok(manager.scene.environmentIntensity >= before + 0.99, 'A light at full Intensity brightens what shiny metal reflects');
      manager.sceneLights.pop();
      manager._disposeSceneLight(strong);
      manager.applyLighting();
      assert.equal(manager.scene.environmentIntensity, before);
    }
    console.log('PASS: custom lighting retains neutral fill and metal environment');

    light.colorIntensity = 0;
    manager._syncSceneLight(light);
    const white = light.object.color.clone();
    const power = light.object.intensity;
    assert.ok(Math.abs(white.r - white.g) < 1e-6 && Math.abs(white.g - white.b) < 1e-6);
    assert.ok(power > 0, 'Zero color strength must not turn off the light');

    light.colorIntensity = 0.5;
    manager._syncSceneLight(light);
    const half = light.object.color.clone();
    assert.ok(half.r > half.g && half.g > 0, 'Half color strength should be tinted but not fully saturated');
    assert.equal(light.object.intensity, power, 'Color strength must not adjust power');

    light.colorIntensity = 1;
    manager._syncSceneLight(light);
    const full = light.object.color.clone();
    assert.ok(full.r > full.g && full.g < 1e-5, 'Full strength should use the selected hue');
    assert.equal(light.object.intensity, power);
    const mean = c => (c.r + c.g + c.b) / 3;
    assert.ok(Math.abs(mean(white) - mean(half)) < 1e-4, 'Color slider changes channel balance not average energy');
    assert.ok(Math.abs(mean(white) - mean(full)) < 1e-4);
    console.log('PASS: color strength changes hue saturation without dimming light');

    // Intensity works in exposure steps: 0 is off, and each step up roughly
    // doubles the light, all the way to the top of the slider.
    const powerAt = (level) => { light.intensity = level; manager._syncSceneLight(light); return light.object.intensity; };
    assert.equal(powerAt(0), 0, 'Intensity 0 turns the light off');
    assert.ok(Math.abs(powerAt(3) / powerAt(2) - 7 / 3) < 1e-9, 'Each step up roughly doubles the light');
    assert.ok(powerAt(5) > powerAt(4) && powerAt(4) > powerAt(3), 'Brightness keeps rising to the top of the slider');
    assert.equal(powerAt(2), power, 'Only intensity slider controls brightness');
    console.log('PASS: intensity runs from off to bright in exposure steps');
    manager._disposeSceneLight(light);

    // Spot and point lights: Intensity alone sets brightness, and Range only
    // sets how far the light reaches. There is no falloff inside the Range, so
    // a long Range doesn't blow the scene out to white.
    for (const type of ['spot', 'point']) {
      const near = manager._createSceneLight({ type, range: 5, intensity: 1.5 });
      const far = manager._createSceneLight({ type, range: 50, intensity: 1.5 });
      assert.equal(far.object.intensity, near.object.intensity, `${type} light brightness must not change with its Range`);
      assert.equal(near.object.decay, 0, `${type} light must not fade inside its Range`);
      assert.equal(far.object.decay, 0, `${type} light must not fade inside its Range`);
      assert.equal(near.object.distance, 5, `${type} light must reach exactly its Range`);
      assert.equal(far.object.distance, 50, `${type} light must reach exactly its Range`);
      manager._disposeSceneLight(near);
      manager._disposeSceneLight(far);
    }
    console.log('PASS: spot and point lights: Intensity sets brightness, Range sets reach');

    theme.set({ defaultLightingEnabled: true });
    manager.sceneLights = [];
    manager.applyLighting();
    assert.equal(manager.ambientLight.intensity, studioAmbient);
    assert.equal(manager.hemiLight.intensity, studioHemi);
    assert.equal(manager.fillLight.intensity, studioFill);
    console.log('PASS: default studio lighting can be restored exactly');

    // Default brightness scales Default lighting and keeps it Default.
    theme.set({ defaultLightBrightness: 2 });
    manager.applyLighting();
    assert.equal(theme.defaultLightingEnabled, true, 'Brightness keeps Default lighting on');
    assert.equal(manager.scene.environmentIntensity, 1);
    assert.equal(manager.ambientLight.intensity, studioAmbient * 2);
    theme.set({ defaultLightBrightness: 1 });
    manager.applyLighting();
    assert.equal(manager.ambientLight.intensity, studioAmbient);
    console.log('PASS: Default brightness scales Default lighting; the middle is its usual brightness');

    // The movable light gizmos don't show while Default lighting is on.
    const gizmoLight = manager._createSceneLight({
      id: 'gizmo-light', type: 'point', position: [0, 2, 0], rotation: [0, 0, 0], range: 10, radius: 1,
      intensity: 1, color: '#ffffff', colorIntensity: 1, shadows: false, shadowIntensity: 0.65,
    });
    manager.sceneLights.push(gizmoLight);
    manager.lightingEdit = true;
    manager.applyLighting();
    assert.equal(gizmoLight.gizmo.visible, false, 'No light gizmo with Default lighting on');
    theme.set({ defaultLightingEnabled: false });
    manager.applyLighting();
    assert.equal(gizmoLight.gizmo.visible, true, 'Light gizmo shows with Default lighting off');
    theme.set({ defaultLightingEnabled: true });
    manager.lightingEdit = false;
    manager.sceneLights = [];
    manager._disposeSceneLight(gizmoLight);
    console.log('PASS: light gizmos hide while Default lighting is on');
  } finally {
    theme.set({ defaultLightingEnabled: originalDefault });
  }
} finally {
  await server.close();
}
