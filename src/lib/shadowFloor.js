import * as THREE from 'three';

// The floor that catches shadows while shadows are on. It is invisible except
// where a shadow falls on it, and there it only darkens what is behind it, so
// turning shadows on never brightens the floor or anything around the model.
// How dark a shadow gets is the lights' own Shadow strength.
export function makeShadowFloor() {
  const material = new THREE.ShadowMaterial({
    color: 0x000000,
    opacity: 1,
    transparent: true,
    // Never write depth: the floor must not occlude wireframe lines or
    // highlights that sit at / below grid level.
    depthWrite: false,
    // A model surface lying at floor level (a ground plane) always draws over
    // the floor, instead of the two fighting over the same depth.
    polygonOffset: true,
    polygonOffsetFactor: 4,
    polygonOffsetUnits: 4,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), material);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  // Drawn before the (transparent) grid so the grid lines stay on top.
  floor.renderOrder = -1;
  return floor;
}

// The floor has no colour of its own to match to the background any more;
// kept so callers don't change.
export function updateShadowFloor(floor) {
  floor.material.opacity = 1;
}
