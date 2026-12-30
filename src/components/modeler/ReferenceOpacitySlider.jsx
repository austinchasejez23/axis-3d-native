import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import InlineSlider from '@/components/modeler/InlineSlider';

const PANEL = { background: 'rgba(9,13,22,0.38)', border: '1px solid rgba(255,255,255,0.07)' };
// Same gap as between the side controls' buttons.
const GAP_PX = 10;
const FALLBACK_TOP = 'calc(env(safe-area-inset-top, 0px) + 22rem)';

// The one selected reference image (object selection, not a group), if any.
export function selectedReferenceImage(manager) {
  const sel = manager?.selection;
  if (!sel?.meshId || sel.type !== 'object') return null;
  if ((manager.selectedMeshIds?.length || 0) > 1) return null;
  const mesh = manager.getMesh(sel.meshId);
  return mesh?.referenceUrl ? mesh : null;
}

// Reference image opacity: slides in from the left edge, under the side
// controls (below Focus), whenever a reference image is selected, and slides
// all the way back off screen once it isn't. Only reference images get it.
export default function ReferenceOpacitySlider({ managerRef, selectedMeshId, selectionMode }) {
  const [, setTick] = useState(0);
  const [top, setTop] = useState(null);
  const dragRef = useRef({ active: false, pushed: false });
  const panelRef = useRef(null);
  const manager = managerRef.current;
  const mesh = selectedReferenceImage(manager);
  const shown = !!mesh;
  const value = Math.round((mesh?.opacity ?? 1) * 100);

  useEffect(() => {
    const refresh = () => setTick((t) => t + 1);
    window.addEventListener('axis-selection-change', refresh);
    return () => window.removeEventListener('axis-selection-change', refresh);
  }, []);

  // Below the bottom of the side controls (Focus is their last button), in
  // either orientation.
  const place = useCallback(() => {
    const controls = document.getElementById('axis-side-controls');
    const rect = controls?.getBoundingClientRect();
    setTop(rect && rect.height > 0 ? rect.bottom + GAP_PX : null);
  }, []);
  useLayoutEffect(() => {
    place();
    window.addEventListener('resize', place);
    window.screen?.orientation?.addEventListener?.('change', place);
    return () => {
      window.removeEventListener('resize', place);
      window.screen?.orientation?.removeEventListener?.('change', place);
    };
  }, [place, shown, selectedMeshId, selectionMode]);

  // Off screen it can't be reached with keyboard focus.
  useEffect(() => { if (panelRef.current) panelRef.current.inert = !shown; }, [shown]);

  const change = (next) => {
    const live = selectedReferenceImage(managerRef.current);
    if (!live) return;
    // One undo step per drag of the slider.
    const drag = dragRef.current;
    if (!drag.active || !drag.pushed) {
      managerRef.current.pushUndo();
      drag.pushed = drag.active;
    }
    managerRef.current.setReferenceOpacity(live.id, next / 100);
    setTick((t) => t + 1);
  };

  return (
    <div
      ref={panelRef}
      aria-hidden={!shown}
      onPointerDown={(event) => event.stopPropagation()}
      className="absolute left-[2px] z-30 rounded-xl px-2.5 py-2 transition-transform duration-300 ease-in-out motion-reduce:transition-none"
      style={{
        ...PANEL,
        top: top == null ? FALLBACK_TOP : `${top}px`,
        transform: shown ? 'translateX(0)' : 'translateX(calc(-100% - 12px))',
        pointerEvents: shown ? 'auto' : 'none',
      }}
    >
      <InlineSlider
        label="Opacity"
        value={value}
        display={`${value}%`}
        min={5}
        max={100}
        step={1}
        onChange={change}
        onActiveChange={(active) => { dragRef.current = { active, pushed: false }; }}
      />
    </div>
  );
}
