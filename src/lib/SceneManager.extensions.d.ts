// Compile-time description of SceneManager methods installed by the existing
// split-out modeling modules. These declarations do not change runtime code.
// In particular, the concrete SceneManager constructor and modeling algorithms
// are deliberately untouched. Tighten legacy JS parameter types incrementally.
import './SceneManager.js';

export interface SceneSelection {
  meshId: number | null;
  type: string;
  indices: number[];
}
export interface SceneSnapshot {
  meshes: import('./EditableMesh.js').EditableMesh[];
  selection: SceneSelection;
  selectedMeshIds?: number[];
  multiSelect?: boolean;
  selectionMode?: string;
  lights?: unknown[];
  selectedLightId?: string | null;
  [key: string]: unknown;
}
export interface SceneTurnRecord {
  q: import('three').Quaternion;
  rotation: number[];
  scale: number[];
  leftAt: number | null;
  resets: { q: number[]; rotation: number[] }[];
}
export interface SceneLightRecord {
  id: string;
  type: string;
  position: number[];
  rotation: number[];
  intensity: number;
  radius: number;
  range: number;
  shadows: boolean;
  shadowIntensity: number;
  color: string;
  colorIntensity: number;
  object: import('three').Light;
  target: import('three').Object3D | null;
  gizmo: import('three').Group;
  guide: import('three').Object3D;
}
export interface DrawFacePreview {
  screen: Array<{ x: number; y: number }>;
  world: import('three').Vector3[];
  axis: string;
  mesh?: import('./EditableMesh.js').EditableMesh;
  object?: import('three').Object3D | null;
}
export interface RadialArrayState {
  sourceId: number;
  sourceBase: import('./EditableMesh.js').EditableMesh;
  before: SceneSnapshot;
  previewIds: number[];
  adjustment: import('three').Matrix4;
  // Radial arrays keep count, axis, follow and radius; linear arrays keep
  // count, axis, distance, reverse and minDistance.
  options?: {
    count: number;
    axis: string;
    follow?: boolean;
    radius?: number;
    distance?: number;
    reverse?: boolean;
    minDistance?: number;
  };
}

declare module './SceneManager.js' {
  interface SceneManager {
    /** Set by the modeler UI. */
    surfaceSection?: string;
    /** Movement multiplier while Precision is on (1 = normal). */
    precisionFactor?: number;
    _postMultiActionSelection?: boolean;
    toolNotice?: string | null;
    bevelNotice?: string | null;
    _bevelSnapshot?: SceneSnapshot | null;
    closeEmptyMultiSelect(): void;
    extrudeWasMoved(): boolean;
    selectCreated(mode: string, meshId: number, indices?: number[], objectIds?: number[] | null): void;
    edgeIndicesForPairs(mesh: import('./EditableMesh.js').EditableMesh, pairs: [number, number][]): number[];
    // Optional state populated by attached modules or UI callbacks.
    // Preview and input state populated lazily by individual modeling tools.
    cutPreviewGroup?: import('three').Group | null;
    drawAxis?: 'x' | 'y' | 'z';
    drawPreviews?: DrawFacePreview[];
    drawGridEnabled?: boolean;
    drawStraighten?: boolean;
    drawAlign?: boolean;
    drawPlaneNormal?: import('three').Vector3 | null;
    sceneLights?: SceneLightRecord[];
    selectedLightId?: string | null;
    lightingEdit?: boolean;
    mouse?: {
      button: number;
      startX: number;
      startY: number;
      lastX: number;
      lastY: number;
      moved: boolean;
      mode: string;
      [key: string]: any;
    } | null;
    editVersion?: number;
    measurePoints?: import('three').Vector3[];
    _wheelActive?: boolean;
    _wheelTimer?: ReturnType<typeof setTimeout>;
    targetMergePair?: { meshId: number; sourceId: number | null; targetId: number } | null;
    _cameraFocusPoint?: import('three').Vector3 | null;
    _cameraFocusRadius?: number;
    _angleResidual?: number;
    // Gesture state created by the touch/camera helpers after construction.
    cameraGesture?: boolean;
    _cameraTouchFrozen?: boolean;
    _quickTapCamera?: {
      theta: number;
      phi: number;
      target: import('three').Vector3;
      distance: number;
    } | null;
    _firstTouchCamera?: {
      theta: number;
      phi: number;
      target: import('three').Vector3;
      distance: number;
    } | null;
    _resumeObjectGesture?: boolean;
    measureMode?: boolean;
    _radialArray?: RadialArrayState | null;
    _msPainted?: boolean;
    _msManipulated?: boolean;
    _cameraHandoffGuard?: { x: number; y: number } | null;
    _cameraOrbitVelocity?: object | null;
    _cameraLastMoveAt?: number | null;
    _paintStroke?: { screenRadius?: number } | null;
    _cameraTwoFingerFrame?: number | null;
    triangleLimit?: number;
    _camRaf?: number;
    _cancelCameraOnBlur?: () => void;
    _renderBoostTimer?: ReturnType<typeof setTimeout>;
    activeRotation?: import('three').Vector3 | null;
    activeRotationAxis?: string | null;
    focusRenderBoostEnabled?: boolean;
    _focusMeshId?: number | null;
    _reflectionDirty?: boolean;
    _reflectionRigs?: Map<number, unknown>;
    reflectionEnvironment?: string | null;
    _envTexture?: import('three').Texture | null;
    _envPmrem?: unknown;
    /** Implemented by sceneMouse.js */
    _beginMouseScale(e: any): any;
    /** Implemented by sceneMouse.js */
    _beginWheelStep(): any;
    /** Implemented by sceneReflections.js */
    _buildStudioEnvironment(): any;
    /** Implemented by sceneLights.js */
    _shadowState(): any;
    /** Implemented by sceneLights.js */
    _createSceneLight(source: any): any;
    /** Implemented by sceneReflections.js */
    _disposeReflectionRig(meshId: number): any;
    /** Implemented by sceneLights.js */
    _disposeSceneLight(record: any): any;
    /** Implemented by sceneLights.js */
    _emitSceneLights(): any;
    /** Implemented by sceneReflections.js */
    _ensureReflectionRig(meshId: number): any;
    /** Implemented by sceneLights.js */
    _leaveDefaultLighting(): any;
    /** Implemented by sceneReflections.js */
    _reflectionSceneSignature(): any;
    /** Implemented by sceneLights.js */
    _syncSceneLight(record: any): any;
    /** Implemented by sceneMouse.js */
    _updateMouseScale(e: any): any;
    /** Implemented by sceneReference.js */
    setReferenceOpacity(meshId: number, opacity: number): boolean;
    /** Implemented by sceneReference.js */
    addReferenceImage(url: any): any;
    /** Implemented by sceneAddVertex.js */
    addVertexAt(clientX: number, clientY: number): any;
    /** Implemented by sceneExtrude.js */
    adjacentFacesForEdge(mesh: any, v1: any, v2: any): any;
    /** Implemented by sceneDrawFace.js */
    alignDrawCameraToPlane(): any;
    /** Implemented by sceneDrawFace.js */
    appendDrawFacePoint(x: number, y: number): any;
    /** Implemented by sceneGestures.js */
    applyCameraTwoFinger(): any;
    /** Implemented by sceneLights.js */
    applyLighting(): void;
    /** Implemented by sceneGestures.js */
    applyMarquee(): any;
    /** Implemented by sceneTexture.js */
    applyTextureToSelection(file: any): any;
    /** Implemented by sceneTexture.js */
    applyTextureUrl(url: any, objectUrl?: any): any;
    /** Implemented by sceneCut.js */
    beginCutDrag(clientX: number, clientY: number): any;
    /** Implemented by sceneDrawFace.js */
    beginDrawFaceStroke(x: number, y: number): any;
    /** Implemented by sceneExtrude.js */
    beginEdgeExtrudeDrag(): any;
    /** Implemented by sceneExtrude.js */
    beginExtrudeDrag(): any;
    /** Implemented by sceneRadialArray.js */
    beginRadialArray(options: any): any;
    /** Implemented by sceneRadialArray.js */
    beginLinearArray(options: any): any;
    /** Implemented by sceneLights.js */
    beginSceneLightControl(): any;
    /** Implemented by sceneLights.js */
    beginSceneLightGesture(e: any): any;
    /** Implemented by sceneLights.js */
    beginSceneLightMouse(e: any): any;
    /** Implemented by sceneGestures.js */
    beginSculptStroke(x: number, y: number): boolean;
    sculptTouchPoint(x: number, y: number, onlyMeshId?: number | string | null): { meshId: any; point: import('three').Vector3 } | null;
    /** Implemented by sceneAddVertex.js */
    cancelAddVertex(): any;
    /** Implemented by scenePointFace.js */
    emitPointFaceState(): void;
    /** Implemented by scenePointFace.js */
    enterPointFaceMode(): void;
    /** Implemented by scenePointFace.js */
    rebuildPointFaceMarks(): void;
    /** Implemented by scenePointFace.js */
    setPointFacePicking(picking: boolean): void;
    /** Implemented by scenePointFace.js */
    setPointFaceBaseAt(clientX: number, clientY: number): boolean;
    /** Implemented by scenePointFace.js */
    pointFaceScreen(world: import('three').Vector3): { x: number; y: number };
    /** Implemented by scenePointFace.js */
    pointFaceTap(clientX: number, clientY: number): void;
    /** Implemented by scenePointFace.js */
    deleteLastPointFacePoint(): void;
    /** Implemented by scenePointFace.js */
    createPointFace(): boolean;
    /** Implemented by scenePointFace.js */
    confirmPointFaces(): void;
    /** Implemented by scenePointFace.js */
    exitPointFaceMode(): void;
    /** Implemented by sceneRadialArray.js */
    cancelRadialArray(): any;
    /** Implemented by sceneUndo.js */
    captureSnapshot(deferMeshes?: boolean): SceneSnapshot;
    /** Implemented by sceneCut.js */
    clearCutPreview(): any;
    /** Implemented by sceneSelection.js */
    clearSelection(): void;
    /** Implemented by sceneTexture.js */
    clearTexture(): any;
    /** Implemented by sceneCut.js */
    commitCut(): boolean;
    /** Implemented by sceneExtrude.js */
    commitExtrudeDrag(): any;
    /** Implemented by sceneRadialArray.js */
    commitRadialArray(): any;
    /** Implemented by sceneDrawFace.js */
    completeDrawFace(): any;
    /** Implemented by sceneAddVertex.js */
    confirmAddVertex(): any;
    /** Implemented by sceneDrawFace.js */
    confirmDrawFaces(): any;
    /** Implemented by sceneConvert.js */
    convertSelection(target: string): any;
    /** Implemented by sceneAddVertex.js */
    deleteLastAddVertex(): any;
    /** Implemented by sceneLights.js */
    deleteSelectedSceneLight(): any;
    /** Implemented by sceneSelection.js */
    deselectAtPoint(clientX: number, clientY: number): any;
    /** Implemented by sceneLights.js */
    disposeSceneLights(): any;
    /** Implemented by sceneReflections.js */
    disposeSceneReflections(): any;
    /** Implemented by sceneCut.js */
    dragCutTo(clientX: number, clientY: number): any;
    /** Implemented by sceneLights.js */
    duplicateSelectedSceneLight(): any;
    /** Implemented by sceneCut.js */
    edgeParamAtScreen(mesh: any, edge: any, ndcX: number, ndcY: number, margin?: number): any;
    /** Implemented by sceneDrawFace.js */
    emitDrawState(nearStart?: boolean): any;
    /** Implemented by sceneCut.js */
    endCutDrag(): any;
    /** Implemented by sceneAddVertex.js */
    enterAddVertexMode(): any;
    /** Implemented by sceneCut.js */
    enterCutMode(kind: string): any;
    /** Implemented by sceneDrawFace.js */
    enterDrawMode(kind: string): any;
    /** Implemented by sceneSelection.js */
    enterMultiSelect(): any;
    /** Implemented by sceneCut.js */
    exitCutMode(): any;
    /** Implemented by sceneDrawFace.js */
    exitDrawMode(): any;
    /** Implemented by sceneSelection.js */
    exitMultiSelect(): void;
    /** Implemented by sceneExtrude.js */
    dragExtrude(startX: number, startY: number, curX: number, curY: number): any;
    /** Implemented by sceneSelection.js */
    faceIndexFromHit(hit: any): any;
    /** Implemented by sceneSelection.js */
    findClosestEdge(ndcX: number, ndcY: number, threshold?: number): any;
    /** Implemented by sceneSelection.js */
    findClosestVertex(ndcX: number, ndcY: number, threshold?: number): any;
    /** Implemented by sceneSelection.js */
    findMeshIdByObject(object: import('three').Object3D): number | null;
    /** Implemented by sceneDrawFace.js */
    finishDrawFaceStroke(x: number, y: number): any;
    /** Implemented by sceneLights.js */
    finishSceneLightGesture(): any;
    /** Implemented by sceneLights.js */
    finishSceneLightMouse(): any;
    /** Implemented by sceneDrawFace.js */
    getDrawPlane(): any;
    /** Implemented by sceneSelection.js */
    getGroupCenter(): import('three').Vector3 | null;
    /** Implemented by sceneUndo.js */
    getGroupRecord(create?: boolean): SceneTurnRecord | null;
    /** Implemented by sceneUndo.js */
    getTurnRecord(create?: boolean): SceneTurnRecord | null;
    /** Implemented by sceneUndo.js */
    turnKey(): string;
    /** Implemented by sceneUndo.js */
    syncTurnRecords(): void;
    /** Implemented by sceneUndo.js */
    clearTurnRecords(): void;
    /** Implemented by sceneLights.js */
    getLightingState(): unknown[];
    /** Implemented by sceneUndo.js */
    getObjectTransform(meshId: number): any;
    /** Implemented by sceneLights.js */
    getSelectedSceneLight(): SceneLightRecord | null;
    /** Implemented by sceneUndo.js */
    getSelectionTransform(meshId: number): any;
    /** Implemented by sceneAddVertex.js */
    handleAddVertexTap(clientX: number, clientY: number): any;
    /** Implemented by sceneCut.js */
    handleCutTap(clientX: number, clientY: number): any;
    /** Implemented by sceneUndo.js */
    hasLockedObjects(): any;
    /** Implemented by sceneSelection.js */
    isGroupMode(): boolean;
    /** Implemented by sceneMouse.js */
    isMouseOverSelection(x: number, y: number): any;
    /** Implemented by sceneSelection.js */
    isPointNearSelection(clientX: number, clientY: number, buffer?: any, minPx?: number): any;
    /** Implemented by sceneLights.js */
    isPointOverSelectedSceneLight(x: number, y: number): any;
    /** Implemented by sceneSelection.js */
    isPointOverSelection(clientX: number, clientY: number): any;
    /** Implemented by sceneSelection.js */
    isWorldPointVisible(point: any): any;
    /** Implemented by sceneUndo.js */
    lockSelection(): void;
    /** Implemented by sceneMeasure.js */
    measureTap(clientX: number, clientY: number): any;
    /** Implemented by sceneGestures.js */
    moveSculptStroke(x: number, y: number): any;
    /** Implemented by sceneCut.js */
    notifyCut(): any;
    /** Implemented by sceneMouse.js */
    onMouseDown(e: any): any;
    /** Implemented by sceneMouse.js */
    onMouseMove(e: any): any;
    /** Implemented by sceneMouse.js */
    onMouseUp(e: any): any;
    /** Implemented by sceneMouse.js */
    onMouseWheel(e: any): any;
    /** Implemented by sceneGestures.js */
    onPointerDown(e: any): any;
    /** Implemented by sceneGestures.js */
    onPointerMove(e: any): any;
    /** Implemented by sceneGestures.js */
    onPointerUp(e: any): any;
    /** Implemented by sceneLights.js */
    pickSceneLight(x: number, y: number): any;
    /** Implemented by sceneUndo.js */
    pushUndo(): void;
    /** Implemented by sceneUndo.js */
    pushUndoSnapshot(snapshot: SceneSnapshot): void;
    /** Implemented by sceneRadialArray.js */
    radialArraySelectPreview(): any;
    /** Implemented by sceneSelection.js */
    raycastMeshes(ndcX: number, ndcY: number): import('three').Intersection[];
    lockedObjectAt(clientX: number, clientY: number): boolean;
    /** Implemented by sceneSelection.js */
    raycastTap(clientX: number, clientY: number): import('three').Intersection[];
    /** Implemented by sceneOrientation.js */
    orientationTargets(): any[];
    /** Implemented by sceneOrientation.js */
    _finishOrientation(meshes: any[]): void;
    /** Implemented by sceneOrientation.js */
    resetOrientation(): boolean;
    /** Implemented by sceneOrientation.js */
    canUndoOrientationReset(): boolean;
    /** Implemented by sceneOrientation.js */
    undoOrientationReset(): boolean;
    /** Implemented by sceneOrientation.js */
    captureOrientation(meshes: any[]): any[];
    /** Implemented by sceneOrientation.js */
    restoreOrientation(saved: any[]): boolean;
    /** Implemented by sceneRadialArray.js */
    recordRadialArrayPreviewAffine(change: any): any;
    /** Implemented by sceneRadialArray.js */
    recordRadialArrayPreviewScale(factors: any, center: any): any;
    /** Implemented by sceneUndo.js */
    redo(): any;
    /** Implemented by focusRenderBoost.js */
    refreshFocusRenderBoost(): any;
    /** Implemented by sceneReflections.js */
    refreshReflectionEnvMaps(): any;
    /** Implemented by sceneCut.js */
    removeLastCutPoint(): any;
    /** Implemented by sceneLights.js */
    resetSceneLights(saved?: unknown): void;
    /** Implemented by sceneTexture.js */
    resetSurfaceAppearance(): any;
    /** Implemented by sceneLights.js */
    restoreSceneLights(saved: any, selectedId: any): any;
    /** Implemented by sceneUndo.js */
    restoreSnapshot(snapshot: SceneSnapshot): void;
    /** Implemented by sceneUndo.js */
    materializeSnapshot(snapshot: SceneSnapshot): SceneSnapshot;
    /** Implemented by sceneTexture.js */
    restoreMeshTexture(mesh: any): any;
    /** Implemented by sceneTexture.js */
    unwrapSelection(options?: { angle?: number; recordUndo?: boolean }): any;
    /** Implemented by sceneTexture.js */
    unwrapMesh(meshId: any, options?: { angle?: number; recordUndo?: boolean; data?: any }): any;
    /** Implemented by sceneTexture.js */
    toggleMeshSeam(meshId: any, edgeIndex: any): any;
    /** Implemented by sceneTexture.js */
    captureUvState(meshId: any): any;
    /** Implemented by sceneTexture.js */
    restoreUvState(meshId: any, state: any): any;
    /** Implemented by sceneTexture.js */
    setSeamOverlay(meshId: any): any;
    /** Implemented by sceneTexture.js */
    _refreshSeamOverlay(): any;
    /** Implemented by sceneTexture.js */
    getUnwrapData(meshId: any): any;
    /** Implemented by sceneTexture.js */
    setUnwrapData(meshId: any, data: any): any;
    /** Implemented by sceneTexture.js */
    beginUnwrapEdit(): void;
    /** Implemented by sceneTexture.js */
    previewUnwrapData(meshId: any, data: any): any;
    /** The UV seam lines drawn on an object (sceneTexture.js). */
    _seamOverlay?: any;
    /** Implemented by sceneSelection.js */
    selectionKey(): string;
    /** Implemented by sceneSelection.js */
    hasAnySelection(): boolean;
    /** Implemented by sceneSelection.js */
    isTapNearAnyObject(clientX: number, clientY: number, reachPx?: number): boolean;
    /** Set by the UV editor while it takes edge taps for seams (sceneSelection.js). */
    edgeTapHandler?: ((hit: any) => void) | null;
    /** Whether shadows were on the last time applyShadows ran (materials.js). */
    _shadowsAppliedOn?: boolean;
    /** Multi-select is held off while this is set (sceneSelection.js). */
    multiSelectBlocked?: boolean;
    /** The selection when the current gesture began (sceneGestures.js). */
    _selectionAtGestureStart?: string | null;
    _gestureUndoStart?: { snapshot: any, pushed: boolean } | null;
    /** Implemented by sceneUndo.js */
    restoreSnapshotObject(snapshot: SceneSnapshot, meshId: any, options?: { refresh?: boolean }): void;
    /** Implemented by sceneUndo.js */
    _meshCopies(): any[];
    /** Copies of each object kept by undo steps, by id (sceneUndo.js). */
    _undoMeshCopies?: Map<any, any>;
    /** Implemented by sceneGestures.js */
    flushManipulate(): void;
    /** Implemented by sceneGestures.js */
    _applyManipulate(): void;
    /** A two-finger transform waiting for the next frame (sceneGestures.js). */
    _manipulatePending?: boolean;
    /** Implemented by sceneLights.js */
    rotateSelectedSceneLight(angle: number): any;
    /** Implemented by sceneGestures.js */
    scheduleCameraTwoFinger(): any;
    /** Implemented by sceneSelection.js */
    screenToNDC(clientX: number, clientY: number): { x: number; y: number };
    /** Implemented by sceneSelection.js */
    selectAtPointAdd(clientX: number, clientY: number): any;
    /** Implemented by sceneSelection.js */
    selectAtScreenPoint(clientX: number, clientY: number): any;
    /** Implemented by sceneSelection.js */
    selectInMarquee(screenRect: any): any;
    /** Implemented by sceneLights.js */
    selectSceneLight(id: string): any;
    /** Implemented by sceneUndo.js */
    selectionChanged(before: any): any;
    /** Implemented by sceneLights.js */
    serializeSceneLights(): unknown[];
    /** Implemented by sceneAddVertex.js */
    setAddVertexCenterSnap(enabled: boolean): any;
    /** Implemented by sceneCut.js */
    setCutCenterSnap(enabled: boolean): any;
    /** Implemented by sceneCut.js */
    setCutPathMode(mode: string): any;
    /** Implemented by sceneDrawFace.js */
    setDrawAlign(enabled: boolean): any;
    /** Implemented by sceneCut.js */
    setDrawCutSnap(enabled: boolean): any;
    /** Implemented by sceneDrawFace.js */
    setDrawGridEnabled(enabled: boolean): any;
    /** Implemented by sceneDrawFace.js */
    setDrawPlaneAxis(axis: string): any;
    /** Implemented by sceneDrawFace.js */
    setDrawStraighten(enabled: boolean): any;
    /** Implemented by focusRenderBoost.js */
    setFocusRenderBoost(enabled: boolean): any;
    /** Implemented by sceneLights.js */
    setLightingEdit(active: boolean): any;
    /** Implemented by sceneMeasure.js */
    setMeasureMode(active: boolean): any;
    /** Implemented by sceneUndo.js */
    setObjectTransformLive(meshId: number, transform: { position?: import('three').Vector3; rotation?: import('three').Euler; scale?: import('three').Vector3 }): void;
    /** Implemented by sceneReflections.js */
    setReflection(meshId: number, cfg: any): any;
    /** Implemented by sceneReflections.js */
    setReflectionEnvironment(envId: any): any;
    /** Implemented by sceneSelection.js */
    setSelection(selection: SceneSelection): void;
    /** Implemented by sceneSelection.js */
    setSelectionMode(mode: string): void;
    /** Implemented by sceneUndo.js */
    setSelectionPositionLive(position: any): any;
    /** Implemented by sceneTexture.js */
    setTextureMirror(meshId: number, on: boolean): any;
    /** Implemented by sceneTexture.js */
    setTextureRotation(meshId: number, rad: number): any;
    /** Implemented by sceneTexture.js */
    setTextureScale(meshId: number, scale: any): any;
    /** Implemented by sceneTexture.js */
    setUVMode(mode: string): any;
    /** Implemented by sceneGestures.js */
    setupEvents(): void;
    /** Implemented by sceneMouse.js */
    setupMouseEvents(): void;
    /** Implemented by sceneSelection.js */
    toggleObjectAtScreenPoint(clientX: number, clientY: number): any;
    /** Implemented by sceneSelection.js */
    toggleSelectionAtScreenPoint(clientX: number, clientY: number): any;
    /** Implemented by sceneLights.js */
    translateSelectedSceneLight(delta: any): any;
    /** Implemented by sceneUndo.js */
    undo(): any;
    /** Implemented by sceneUndo.js */
    unlockAll(): any;
    /** Implemented by sceneCut.js */
    updateCutPreview(): any;
    /** Implemented by sceneExtrude.js */
    updateExtrudeFree(worldDelta: any): any;
    /** Implemented by sceneGestures.js */
    updateMarquee(): any;
    /** Implemented by sceneRadialArray.js */
    updateRadialArray(options?: { count?: number; axis?: 'x' | 'y' | 'z'; follow?: boolean; radius?: number }): void;
    /** Implemented by sceneRadialArray.js */
    updateLinearArray(options?: { count?: number; axis?: 'x' | 'y' | 'z'; distance?: number; reverse?: boolean }): false | { count: number; axis: string; distance: number; reverse: boolean; minDistance: number };
    /** Implemented by sceneReflections.js */
    updateReflections(): any;
    /** Implemented by sceneLights.js */
    updateSceneLightGesture(e: any): any;
    /** Implemented by sceneLights.js */
    updateSceneLightGizmos(): any;
    /** Implemented by sceneLights.js */
    updateSceneLightMouse(e: any): any;
    /** Implemented by sceneLights.js */
    updateSelectedSceneLight(patch: any, recordUndo?: boolean): any;
  }
}
