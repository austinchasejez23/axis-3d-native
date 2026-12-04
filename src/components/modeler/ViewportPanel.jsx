import { useTheme, theme } from '@/lib/theme';
import { Axis3D, Box, Grid3X3, Palette, Ruler, Tags } from 'lucide-react';
import OrthographicIcon from './OrthographicIcon';
import { blockedButton } from '@/lib/unavailable';

// Match the main menu's exact row dimensions, icon size, text size and spacing.
// `blocked`: greyed out; a tap only says why.
function ViewportRow({ label, icon: Icon, onClick, color, pressed = false, blocked = '' }) {
  return (
    <button
      type="button"
      {...blockedButton(!!blocked, blocked, (event) => onClick?.(event))}
      aria-pressed={pressed}
      className="w-full h-12 flex items-center gap-3 pl-3 pr-3 text-left active:scale-95 transition-transform touch-none aria-disabled:opacity-35 aria-disabled:active:scale-100"
      style={{ color }}
    >
      <Icon className="w-5 h-5 shrink-0" strokeWidth={1.8} />
      <span className="text-[14px] font-medium whitespace-nowrap">{label}</span>
    </button>
  );
}

export default function ViewportPanel({ gridEnabled, dimensionsEnabled, onGrid, onToggleDimensions, onColors, orthographic, onToggleOrthographic, onGizmo }) {
  const t = useTheme();
  const toggle = (label, icon, enabled, onChange) => (
    <ViewportRow
      key={label}
      label={label}
      icon={icon}
      pressed={enabled}
      onClick={() => onChange(!enabled)}
      color={enabled ? t.highlightColor : t.uiColor}
    />
  );

  const divider = () => <div className="h-px mx-2" style={{ background: 'rgba(255,255,255,0.10)' }} />;

  return (
    <div>
      <ViewportRow label="Grid" icon={Grid3X3} color={gridEnabled ? t.highlightColor : t.uiColor} onClick={onGrid} />
      {divider()}
      {/* On: orthographic view. Off: perspective view. */}
      {toggle('Orthographic', OrthographicIcon, !!orthographic, () => onToggleOrthographic?.())}
      {divider()}
      {toggle('Tool labels', Tags, t.toolLabelsEnabled, (enabled) => theme.set({ toolLabelsEnabled: enabled }))}
      {divider()}
      {toggle('Wireframe', Box, t.wireframeEnabled, (enabled) => theme.set({ wireframeEnabled: enabled }))}
      {divider()}
      {/* Opens its panel beside it: on/off, World or Local. Greyed out while
          handle mode is on: its handles take the arrows' place. */}
      <ViewportRow label="Transform gizmo" icon={Axis3D} color={t.objectArrowsEnabled && !t.handleModeEnabled ? t.highlightColor : t.uiColor} onClick={onGizmo}
        blocked={t.handleModeEnabled ? 'Transform gizmo is off while the manipulator is on' : ''} />
      {divider()}
      {toggle('Dimensions', Ruler, dimensionsEnabled, onToggleDimensions)}
      {divider()}
      <ViewportRow label="Colors" icon={Palette} color={t.uiColor} onClick={onColors} />
    </div>
  );
}
