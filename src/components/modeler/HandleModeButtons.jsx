import { useEffect, useRef, useState } from 'react';
import { MoveHorizontal, RotateCw, Scaling, ChevronLeft, ChevronRight } from 'lucide-react';
import ManipulatorIcon from './ManipulatorIcon';
import OrientationResetIcon from './OrientationResetIcon';
import { useTheme, theme } from '@/lib/theme';
import { helpIntercept } from '@/lib/helpMode';
import { releasedOver } from '@/lib/buttonTaps';
import { notifyUnavailable } from '@/lib/unavailable';
import { handleToolApplies } from '@/lib/transformHandles';

const PANEL = { background: 'rgba(9,13,22,0.38)', border: '1px solid rgba(255,255,255,0.07)' };
// Under the view gizmo, on the right: the chevron, and the buttons one space
// (48px, as on the left) below it. Sideways, the buttons sit beside it instead.
const TOP = 'calc(env(safe-area-inset-top, 0px) + 244px)';
const BUTTONS_TOP = 'calc(env(safe-area-inset-top, 0px) + 292px)';
const TOOLS = [
  { id: 'move', label: 'Move', Icon: MoveHorizontal },
  { id: 'rotate', label: 'Rotate', Icon: RotateCw },
  { id: 'scale', label: 'Scale', Icon: Scaling },
];

// The device's orientation (not the window's shape, which the keyboard changes).
const isLandscape = () => {
  const type = window.screen?.orientation?.type;
  return type ? type.startsWith('landscape') : !!window.matchMedia?.('(orientation: landscape)').matches;
};

// Reset orientation on top, then the manipulator toggle, which turns the Move /
// Rotate / Scale handles on. While it is on, the three mode buttons stay out
// under it (beside it, to its left, when the screen is sideways). All share one
// background.
export default function HandleModeButtons({ managerRef, coverRef = undefined, hidden = false, onOrientationReset = () => {}, onOpenOrientationPanel = () => {}, orientationOpen = false }) {
  const { uiColor, highlightColor, handleModeEnabled, handleTool } = useTheme();
  const [landscape, setLandscape] = useState(isLandscape);
  useEffect(() => {
    const target = window.screen?.orientation || window.matchMedia?.('(orientation: landscape)');
    if (!target?.addEventListener) return undefined;
    const change = () => setLandscape(isLandscape());
    target.addEventListener('change', change);
    return () => target.removeEventListener('change', change);
  }, []);

  // Rotate and Scale grey out while they can't act on the selection (one vertex).
  const [, setSelectionTick] = useState(0);
  useEffect(() => {
    const refresh = () => setSelectionTick((tick) => tick + 1);
    window.addEventListener('axis-selection-change', refresh);
    window.addEventListener('axis-user-selection', refresh);
    return () => {
      window.removeEventListener('axis-selection-change', refresh);
      window.removeEventListener('axis-user-selection', refresh);
    };
  }, []);
  const applies = (tool) => !managerRef.current || handleToolApplies(managerRef.current, tool);

  // The chevron slides the buttons off the right edge and back, like the one
  // on the left: upright they start out, sideways they start hidden every time
  // the screen is turned.
  const [uprightOpen, setUprightOpen] = useState(true);
  const [sidewaysOpen, setSidewaysOpen] = useState(false);
  const expanded = landscape ? sidewaysOpen : uprightOpen;
  const buttonsRef = useRef(null);
  useEffect(() => {
    // Off-screen buttons can't be reached with keyboard focus.
    if (buttonsRef.current) buttonsRef.current.inert = !expanded;
  }, [expanded, landscape]);
  // The arrow changes direction only after the buttons finish sliding.
  const [chevronFacesLeft, setChevronFacesLeft] = useState(isLandscape);
  const [shownLandscape, setShownLandscape] = useState(landscape);
  if (shownLandscape !== landscape) {
    setShownLandscape(landscape);
    setSidewaysOpen(false);
    setChevronFacesLeft(landscape || !uprightOpen);
  }
  const toggleExpanded = () => {
    const next = !expanded;
    if (landscape) setSidewaysOpen(next);
    else setUprightOpen(next);
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) setChevronFacesLeft(!next);
  };
  const slid = (event) => {
    if (event.target === event.currentTarget && event.propertyName === 'transform') setChevronFacesLeft(!expanded);
  };

  // A tap shows the button's name for a moment.
  const [notice, setNotice] = useState(null);
  const timerRef = useRef(null);
  useEffect(() => () => clearTimeout(timerRef.current), []);
  const show = (label) => {
    clearTimeout(timerRef.current);
    setNotice(label);
    timerRef.current = setTimeout(() => setNotice(null), 1400);
  };

  // Begun and ended on the same button: a tap, however the finger shifted.
  // A second tap soon after on a button with `double` runs that instead.
  const pointerRef = useRef(null);
  const doubleTapRef = useRef({ target: null, at: 0 });
  const tapProps = (target, action, double = null) => ({
    onPointerDown: (e) => {
      e.stopPropagation();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      pointerRef.current = { target, id: e.pointerId, rect: e.currentTarget.getBoundingClientRect() };
    },
    onPointerMove: (e) => { e.stopPropagation(); },
    onPointerCancel: (e) => { e.stopPropagation(); pointerRef.current = null; },
    onPointerUp: (e) => {
      e.stopPropagation();
      const p = pointerRef.current;
      pointerRef.current = null;
      if (!p || p.target !== target || p.id !== e.pointerId || !releasedOver(e.currentTarget, e.clientX, e.clientY, p.rect)) return;
      if (helpIntercept({ id: target })) return;
      const now = performance.now();
      const dbl = doubleTapRef.current.target === target && now - doubleTapRef.current.at < 360;
      doubleTapRef.current = dbl ? { target: null, at: 0 } : { target, at: now };
      if (dbl && double) double();
      else action();
    },
  });

  const resetOrientation = () => {
    show('Reset orientation');
    onOrientationReset();
  };
  const toggle = () => {
    show('Manipulator');
    theme.set({ handleModeEnabled: !handleModeEnabled });
  };
  const pickTool = (tool) => {
    if (!applies(tool.id)) {
      notifyUnavailable(`${tool.label} needs more than one vertex selected`);
      return;
    }
    show(tool.label);
    theme.set({ handleTool: tool.id });
  };

  const button = `pointer-events-auto relative ${landscape ? 'w-8' : 'w-full'} h-8 rounded-md flex items-center justify-center active:scale-95 transition-transform touch-none`;
  const gap = landscape ? 'w-[10px] h-full' : 'h-[10px] w-full';
  const name = landscape
    ? 'absolute top-full mt-2 left-1/2 -translate-x-1/2 z-20 text-sm whitespace-nowrap'
    : 'absolute right-full mr-2 z-20 text-sm whitespace-nowrap translate-y-[3px]';
  const style = (active, blocked = false) => ({
    color: active ? highlightColor : uiColor,
    opacity: blocked ? 0.35 : 1,
    textShadow: '0 1px 3px rgba(0,0,0,0.35)',
  });

  const visibility = hidden ? 'hidden' : undefined;
  const setButtonsRef = (node) => {
    buttonsRef.current = node;
    if (coverRef) coverRef.current = node;
  };
  const buttons = (
    <>
      {/* A tap lines the selection's axes up with the world axes; a
          double-tap opens its panel. */}
      <button {...tapProps('orientation', resetOrientation, onOpenOrientationPanel)} aria-label="Reset orientation" aria-pressed={!!orientationOpen} title="Double-tap to undo an orientation reset" style={style(orientationOpen)} className={button}>
        {notice === 'Reset orientation' && <span className={name}>Reset orientation</span>}
        <OrientationResetIcon className="w-5 h-5 shrink-0" />
      </button>
      <div className={gap} aria-hidden="true" />
      <button {...tapProps('handles', toggle)} aria-label="Toggle manipulator" aria-pressed={handleModeEnabled} style={style(handleModeEnabled)} className={button}>
        {notice === 'Manipulator' && <span className={name}>Manipulator</span>}
        <ManipulatorIcon className="w-6 h-6 shrink-0" strokeWidth={1.6} />
      </button>
      {handleModeEnabled && TOOLS.map((tool) => {
        const blocked = !applies(tool.id);
        return [
          <div key={`${tool.id}-gap`} className={gap} aria-hidden="true" />,
          <button
            key={tool.id}
            {...tapProps(`handle-${tool.id}`, () => pickTool(tool))}
            aria-label={`${tool.label} handles`}
            aria-pressed={handleTool === tool.id}
            aria-disabled={blocked || undefined}
            style={style(handleTool === tool.id, blocked)}
            className={button}
          >
            {notice === tool.label && <span className={name}>{tool.label}</span>}
            <tool.Icon className="w-5 h-5 shrink-0" strokeWidth={2} />
          </button>,
        ];
      })}
    </>
  );

  return (
    <>
      {/* Fixed chevron: stays in place while the buttons slide off the right edge. */}
      <div className="absolute right-[10px] z-30 w-12 rounded-xl pointer-events-auto" style={{ ...PANEL, top: TOP, visibility }}>
        <button
          type="button"
          onClick={toggleExpanded}
          aria-label={expanded ? 'Hide right-side buttons' : 'Show right-side buttons'}
          aria-expanded={expanded}
          aria-controls="axis-right-controls"
          className="pointer-events-auto w-full h-10 flex items-center justify-center active:scale-95 transition-transform touch-none"
          style={{ color: uiColor, textShadow: '0 1px 3px rgba(0,0,0,0.35)' }}
        >
          {chevronFacesLeft ? <ChevronLeft className="w-7 h-7" strokeWidth={2.5} /> : <ChevronRight className="w-7 h-7" strokeWidth={2.5} />}
        </button>
      </div>
      {landscape ? (
        /* Sideways: the buttons in a row that slides out from behind the
           chevron's left edge. */
        <div className="absolute right-[58px] z-30 pr-2 pointer-events-none" style={{ top: TOP, overflowX: 'clip', overflowY: 'visible', visibility }}>
          <div
            id="axis-right-controls"
            ref={setButtonsRef}
            aria-hidden={!expanded}
            onTransitionEnd={slid}
            className="h-10 rounded-xl px-1 flex flex-row-reverse items-center transition-transform duration-300 ease-in-out motion-reduce:transition-none"
            style={{ ...PANEL, transform: expanded ? 'translateX(0)' : 'translateX(calc(100% + 0.5rem))', pointerEvents: expanded ? 'auto' : 'none' }}
          >
            {buttons}
          </div>
        </div>
      ) : (
        <div
          id="axis-right-controls"
          ref={setButtonsRef}
          aria-hidden={!expanded}
          onTransitionEnd={slid}
          className="absolute right-[10px] z-30 w-12 rounded-xl py-1 flex flex-col items-center transition-transform duration-300 ease-in-out motion-reduce:transition-none"
          style={{ ...PANEL, top: BUTTONS_TOP, visibility, transform: expanded ? 'translateX(0)' : 'translateX(calc(100% + 12px))', pointerEvents: expanded ? 'auto' : 'none' }}
        >
          {buttons}
        </div>
      )}
    </>
  );
}
