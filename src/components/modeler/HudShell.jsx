import { useLayoutEffect, useRef, useState } from 'react';

// The background of the transform values at the top of the screen: a rounded
// box with a small tab at the bottom middle holding a down chevron. The tab
// shows the values can be opened for typing: pull it down, or tap it, to open
// the transform values panel. Tapping the values still opens it too.
// Sizes follow the app's text size, so the tab is in proportion on every
// device. The box and tab are one outline (drawn as one shape) so no line
// shows where they join.
const PULL_PX = 10;
const FILL = 'rgba(9,13,22,0.26)';
const EDGE = 'rgba(255,255,255,0.07)';

function shellPath(w, h, rem) {
  const R = Math.min(0.75 * rem, h / 2);
  const tabH = 0.85 * rem;
  const f = 0.35 * rem;
  const tabW = Math.max(Math.min(w * 0.34, w - 2 * R - 2 * f), Math.min(3.5 * rem, w - 2 * R - 2 * f));
  const r2 = Math.min(tabH * 0.75, tabW / 2);
  const x1 = (w - tabW) / 2;
  const x2 = x1 + tabW;
  const b = h + tabH;
  // Clockwise; outside corners bend one way, the two inner corners where the
  // tab meets the box bend the other.
  const d = [
    `M${R},0`, `H${w - R}`, `A${R},${R} 0 0 1 ${w},${R}`,
    `V${h - R}`, `A${R},${R} 0 0 1 ${w - R},${h}`,
    `H${x2 + f}`, `A${f},${f} 0 0 0 ${x2},${h + f}`,
    `V${b - r2}`, `A${r2},${r2} 0 0 1 ${x2 - r2},${b}`,
    `H${x1 + r2}`, `A${r2},${r2} 0 0 1 ${x1},${b - r2}`,
    `V${h + f}`, `A${f},${f} 0 0 0 ${x1 - f},${h}`,
    `H${R}`, `A${R},${R} 0 0 1 0,${h - R}`,
    `V${R}`, `A${R},${R} 0 0 1 ${R},0`, 'Z',
  ].join(' ');
  return { d, tabW, tabH, x1 };
}

export default function HudShell({ shellRef = undefined, hidden = false, onOpen, children }) {
  const contentRef = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0, rem: 16 });
  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return undefined;
    const measure = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      setSize((s) => (s.w === el.offsetWidth && s.h === el.offsetHeight && s.rem === rem ? s : { w: el.offsetWidth, h: el.offsetHeight, rem }));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { w, h, rem } = size;
  const shape = w > 0 && h > 0 ? shellPath(w, h, rem) : null;
  const tabH = 0.85 * rem;

  // Pulled down at least PULL_PX, or tapped: open.
  const pressRef = useRef(null);
  const tabProps = {
    onPointerDown: (e) => {
      e.stopPropagation();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      pressRef.current = { id: e.pointerId, y: e.clientY, opened: false };
    },
    onPointerMove: (e) => {
      e.stopPropagation();
      const press = pressRef.current;
      if (!press || press.id !== e.pointerId || press.opened) return;
      if (e.clientY - press.y >= PULL_PX) { press.opened = true; onOpen(); }
    },
    onPointerUp: (e) => {
      e.stopPropagation();
      const press = pressRef.current;
      pressRef.current = null;
      if (press && press.id === e.pointerId && !press.opened) onOpen();
    },
    onPointerCancel: () => { pressRef.current = null; },
  };

  return (
    <div ref={shellRef} data-hint="transform-values" className="relative w-fit max-w-full"
      style={{ paddingBottom: tabH, visibility: hidden ? 'hidden' : undefined }}>
      {shape && (
        <svg aria-hidden="true" className="absolute left-0 top-0 pointer-events-none overflow-visible"
          width={w} height={h + tabH} viewBox={`0 0 ${w} ${h + tabH}`}>
          <path d={shape.d} fill={FILL} stroke={EDGE} strokeWidth="1" />
        </svg>
      )}
      <div ref={contentRef} className="relative overflow-hidden rounded-xl">{children}</div>
      {shape && (
        <button type="button" aria-label="Pull down to open transform values" {...tabProps}
          className="pointer-events-auto absolute flex items-center justify-center touch-none"
          // The touch area reaches a little below the drawn tab, for a finger.
          style={{ left: shape.x1, width: shape.tabW, top: h - 2, height: tabH + 12, paddingBottom: 12 }}>
          <svg aria-hidden="true" width={Math.min(shape.tabW * 0.5, 1.75 * rem)} height={tabH * 0.42}
            viewBox="0 0 24 6" preserveAspectRatio="none" className="overflow-visible">
            <polyline points="1,1 12,5 23,1" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="1.8"
              strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
        </button>
      )}
    </div>
  );
}
