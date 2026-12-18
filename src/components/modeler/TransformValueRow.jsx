import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import HudNumberPad from './HudNumberPad';
import NumericValueField from '@/components/modeler/NumericValueField';
import { formatValue3 } from '@/lib/units';

const formatValue = formatValue3;

export default function TransformValueRow({ label, value, onChange: change, color, highlightColor, step = 0.1, autoFocus = false, focusSeq = undefined, keypadOpen = false, onKeypadOpen }) {
  // The last value this field sent, so its own echo is told apart from the
  // object being moved some other way while the field is open.
  const sent = useRef(null);
  const onChange = (number) => { sent.current = formatValue(number); change(number); };
  const adjust = (direction) => {
    const next = Math.round((value + direction * step) * 1e12) / 1e12;
    setDraft(formatValue(next));
    onChange(next);
  };
  const inputRef = useRef(null);
  // What is typed is kept as text while the field is focused, so "1." or "0.0"
  // survive until the next digit arrives — re-rendering the parsed number on
  // every keystroke used to swallow the decimal point.
  const [draft, setDraft] = useState(formatValue(value));
  const replaceNext = useRef(true);
  useEffect(() => {
    const shown = formatValue(value);
    if (!keypadOpen) { setDraft(shown); return; }
    // Moved while this field is open: show the true value; the next digit
    // typed starts a new number.
    if (shown !== sent.current) {
      sent.current = shown;
      replaceNext.current = true;
      setDraft(shown);
    }
  }, [value, keypadOpen]);
  // +/− pressed before typing flips the shown value; the first digit after it
  // then starts a new number that keeps that sign.
  const signNext = useRef('');
  const openPad = () => { replaceNext.current = true; signNext.current = ''; sent.current = formatValue(value); onKeypadOpen?.(true); };
  const pressKey = (key) => setDraft((current) => {
    if (key === '+/−') {
      const flipped = current.startsWith('-') ? current.slice(1) : `-${current}`;
      if (replaceNext.current) signNext.current = flipped.startsWith('-') ? '-' : '';
      const flippedNumber = Number(flipped);
      if (flipped !== '-' && Number.isFinite(flippedNumber)) onChange(flippedNumber);
      return flipped;
    }
    const base = replaceNext.current ? signNext.current : current;
    replaceNext.current = false;
    signNext.current = '';
    let next;
    if (key === 'Backspace') next = base.slice(0, -1);
    else if (key === '.') next = base.includes('.') ? base : `${base || '0'}.`;
    else next = `${base}${key}`;
    const number = Number(next);
    if (next !== '' && next !== '-' && Number.isFinite(number)) onChange(number);
    return next;
  });
  const closePad = () => {
    const number = Number(draft);
    if (Number.isFinite(number)) onChange(number);
    onKeypadOpen?.(false);
  };

  // The field for the value last changed (from the HUD, or by a gesture while
  // the panel is open) opens focused with its value selected, so typing
  // replaces it straight away. focusSeq selects it again after each gesture.
  useEffect(() => {
    if (!autoFocus || !inputRef.current) return;
    const el = inputRef.current;
    el.focus();
    openPad();
  }, [autoFocus, focusSeq]);

  return (
    // Down on the left of the value, up on the right, each as tall as the value.
    <div className="flex items-center gap-1">
      <span className="w-3 shrink-0 text-center text-[10px]" style={{ color: keypadOpen ? highlightColor : color }}>{label}</span>
      <button type="button" onClick={() => adjust(-1)} aria-label={`Decrease ${label}`} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white/10 active:scale-90">
        <ChevronLeft className="h-4 w-4" style={{ color }} />
      </button>
      <NumericValueField ref={inputRef} label={`${label} value`} value={draft} active={keypadOpen} onOpen={openPad} onKey={pressKey} onClose={closePad} color={color} highlightColor={highlightColor} className="h-8 text-[11px]" />
      <button type="button" onClick={() => adjust(1)} aria-label={`Increase ${label}`} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white/10 active:scale-90">
        <ChevronRight className="h-4 w-4" style={{ color }} />
      </button>
      <HudNumberPad open={keypadOpen} onKey={pressKey} onClose={closePad} decimal signed />
    </div>
  );
}