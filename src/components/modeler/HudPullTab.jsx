import { useRef } from 'react';

// Small grabber at the bottom of the transform values box at the top of the
// screen. It shows the values can be opened for typing: pull it down (or tap
// it) to open the transform values panel. Tapping the values still opens it too.
const PULL_PX = 10;

export default function HudPullTab({ onOpen }) {
  const pressRef = useRef(null);
  return (
    <button
      type="button"
      aria-label="Pull down to open transform values"
      className="flex h-3.5 w-full items-start justify-center touch-none"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        pressRef.current = { id: e.pointerId, y: e.clientY, opened: false };
      }}
      onPointerMove={(e) => {
        const press = pressRef.current;
        if (!press || press.id !== e.pointerId || press.opened) return;
        if (e.clientY - press.y >= PULL_PX) { press.opened = true; onOpen(); }
      }}
      onPointerUp={(e) => {
        const press = pressRef.current;
        pressRef.current = null;
        if (press && press.id === e.pointerId && !press.opened) onOpen();
      }}
      onPointerCancel={() => { pressRef.current = null; }}
    >
      <span className="mt-0.5 block h-[3px] w-7 rounded-full" style={{ background: 'rgba(255,255,255,0.45)' }} />
    </button>
  );
}
