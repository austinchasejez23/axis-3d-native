import { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { useTheme } from '@/lib/theme';
import { helpHintActive, stopHelpHint } from '@/lib/helpHint';

// New users: three slow flashes over four seconds, every two minutes, for the
// first ten minutes after the app starts.
const FLASH_FIRST_MS = 4000;
const FLASH_MS = 4000;
const FLASH_EVERY_MS = 120000;
const FLASH_WINDOW_MS = 600000;

// The information button: at the top, above the transform values, in the
// same height the tip line used.
export default function HelpButton({ helpOpen, onHelp }) {
  const { uiColor, highlightColor, hintsEnabled } = useTheme();
  const [helpFlash, setHelpFlash] = useState(false);
  useEffect(() => {
    if (helpOpen) stopHelpHint();
    if (!hintsEnabled || !helpHintActive()) return undefined;
    let timer;
    const schedule = (delay) => {
      // performance.now() counts from when the app started.
      if (performance.now() + delay >= FLASH_WINDOW_MS) return;
      timer = setTimeout(() => {
        setHelpFlash(true);
        timer = setTimeout(() => { setHelpFlash(false); schedule(FLASH_EVERY_MS); }, FLASH_MS);
      }, delay);
    };
    schedule(FLASH_FIRST_MS);
    return () => { clearTimeout(timer); setHelpFlash(false); };
  }, [helpOpen, hintsEnabled]);
  return (
    <button type="button" onClick={onHelp} aria-label="Help" aria-pressed={!!helpOpen}
      className={`pointer-events-auto flex h-7 shrink-0 items-center gap-1.5 rounded-xl px-2.5 font-mono text-[10px] leading-none whitespace-nowrap active:scale-95 transition-transform touch-none ${helpFlash ? 'axis-help-flash' : ''}`}
      style={{ background: 'rgba(9,13,22,0.38)', border: '1px solid rgba(255,255,255,0.07)', color: uiColor, textShadow: '0 1px 3px rgba(0,0,0,0.35)', '--axis-help-flash': highlightColor }}>
      <Info className="h-4 w-4 shrink-0" strokeWidth={2} />
      <span>Information/help</span>
    </button>
  );
}
