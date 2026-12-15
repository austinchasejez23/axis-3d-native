import { useEffect, useRef, useState } from 'react';
import { Check, Flashlight, Lightbulb, Sun, X } from 'lucide-react';
import { theme, useTheme } from '@/lib/theme';
import { hexToHsv, hsvToHex } from '@/lib/color';
import { MAX_LIGHT_RANGE } from '@/lib/sceneLights';
import ModelingPanel from '@/components/modeler/ModelingPanel';
import InlineSlider from '@/components/modeler/InlineSlider';
import RoundColorPicker from '@/components/modeler/RoundColorPicker';
import { blockedButton } from '@/lib/unavailable';
import { toDisplayUnit } from '@/lib/units';

// Range runs from 1 to the longest range on a ratio scale, so short ranges
// for small models and long ones for full-size models are both easy to set.
// Default brightness slider: the middle is Default lighting's usual
// brightness; the left end is a quarter as bright, the right end twice as bright.
const brightnessToSlider = (k) => (k <= 1 ? 50 - 50 * (Math.log(k) / Math.log(0.25)) : 50 + 50 * Math.log2(k));
const sliderToBrightness = (v) => (v <= 50 ? Math.pow(0.25, (50 - v) / 50) : Math.pow(2, (v - 50) / 50));
const rangeToSlider = (range) => (Math.log(Math.max(1, range)) / Math.log(MAX_LIGHT_RANGE)) * 100;
const sliderToRange = (value) => Math.max(1, Math.round(MAX_LIGHT_RANGE ** (value / 100) * 2) / 2);

const TYPES = [
  { id: 'spot', label: 'Spot', Icon: Flashlight },
  { id: 'point', label: 'Point', Icon: Lightbulb },
  { id: 'directional', label: 'Directional', Icon: Sun },
];

// Lighting: same docked sheet as the other tool panels. Every change applies
// live; Check keeps it, X puts the lights back the way they were on opening.
export default function LightingPanel({ state, managerRef, onClose }) {
  const { uiColor, highlightColor, defaultLightingEnabled, defaultLightBrightness, shadowsEnabled, shadowIntensity, unit } = useTheme();
  const [opening] = useState(() => {
    const manager = managerRef.current;
    return manager ? {
      lights: manager.serializeSceneLights(), selectedId: manager.selectedLightId, defaultLightingEnabled: theme.defaultLightingEnabled,
      shadowsEnabled: !!theme.shadowsEnabled, shadowIntensity: theme.shadowIntensity,
      defaultLightBrightness: theme.defaultLightBrightness,
    } : null;
  });
  // Small color wheel that pops up at the left, above the panel (the phone's
  // own color picker covered the whole viewport).
  const [wheelOpen, setWheelOpen] = useState(false);
  const wheelRef = useRef(null);
  const swatchRef = useRef(null);
  useEffect(() => {
    if (!wheelOpen) return undefined;
    const closeOnOutsideTap = (event) => {
      // The swatch toggles the wheel itself; every other tap outside closes it.
      if (wheelRef.current?.contains(event.target) || swatchRef.current?.contains(event.target)) return;
      setWheelOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideTap, true);
    return () => document.removeEventListener('pointerdown', closeOnOutsideTap, true);
  }, [wheelOpen]);
  const light = state?.selected;
  if (!light) return null;
  const manager = managerRef.current;

  const begin = (active) => { if (active) manager?.beginSceneLightControl(); };
  const change = (patch, recordUndo = false) => manager?.updateSelectedSceneLight(patch, recordUndo);
  const cancel = () => {
    if (manager && opening) {
      const lightsChanged = JSON.stringify(manager.serializeSceneLights()) !== JSON.stringify(opening.lights);
      const modeChanged = theme.defaultLightingEnabled !== opening.defaultLightingEnabled;
      const defaultShadowsChanged = !!theme.shadowsEnabled !== opening.shadowsEnabled || theme.shadowIntensity !== opening.shadowIntensity;
      if (defaultShadowsChanged) theme.set({ shadowsEnabled: opening.shadowsEnabled, shadowIntensity: opening.shadowIntensity });
      if (theme.defaultLightBrightness !== opening.defaultLightBrightness) theme.set({ defaultLightBrightness: opening.defaultLightBrightness });
      if (lightsChanged || modeChanged) {
        manager.pushUndo();
        if (lightsChanged) manager.restoreSceneLights(opening.lights, opening.selectedId);
        if (modeChanged) theme.set({ defaultLightingEnabled: opening.defaultLightingEnabled });
        manager.applyShadows();
        manager.editVersion = (manager.editVersion || 0) + 1;
      }
    }
    onClose();
  };

  // Default lighting on shows the fixed studio wash on its own, with the
  // user's own lights kept but switched off. Every control stays live: the
  // first change to a light turns Default off and brings that lighting back.
  const spot = light.type === 'spot';
  const hue = Math.round(hexToHsv(light.color).h);
  const actionBtn = 'modeling-value flex h-8 w-8 shrink-0 items-center justify-center rounded-lg active:scale-95';
  const rowBtn = 'modeling-value flex h-8 min-w-0 items-center justify-center gap-1.5 rounded-lg px-1 text-[12px] font-semibold active:scale-95 aria-disabled:opacity-35';
  const lightCount = state.lights.length;

  return (
    <ModelingPanel label="Lighting controls" keypadOpen={false} docked>
      {wheelOpen && (
        <div ref={wheelRef} className="modeling-sheet absolute bottom-[calc(100%+0.5rem)] left-1.5 rounded-2xl p-2"
          onPointerDownCapture={() => begin(true)}>
          <RoundColorPicker color={light.color} onChange={(color) => change({ color })} size={136} />
        </div>
      )}
      <div className="py-2">
        <div className="mb-2 flex items-center gap-1.5">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 pl-0.5" style={{ color: uiColor }}>
            <Sun className="h-5 w-5 shrink-0" strokeWidth={1.75} />
            <h2 className="text-[16px] font-bold tracking-tight leading-none">Lighting</h2>
            {lightCount > 1 && (
              <span className="ml-1 text-[12px] font-semibold leading-none tabular-nums" style={{ opacity: 0.6 }}>
                Light {state.selectedIndex + 1} of {lightCount}
              </span>
            )}
          </div>
          <div className="ml-2 flex shrink-0 items-center gap-3">
            <button type="button" onClick={cancel} aria-label="Cancel lighting changes" className={actionBtn} style={{ color: uiColor }}>
              <X className="h-6 w-6" strokeWidth={2.5} />
            </button>
            <button type="button" onClick={onClose} aria-label="Apply lighting" className={actionBtn} style={{ color: highlightColor, borderColor: highlightColor }}>
              <Check className="h-6 w-6" strokeWidth={2.5} />
            </button>
          </div>
        </div>

        <div className="mb-1.5 flex items-center gap-1.5">
          <div className="grid min-w-0 flex-1 grid-cols-3 gap-1">
            {TYPES.map(({ id, label, Icon }) => {
              const active = light.type === id;
              return (
                <button key={id} type="button" onClick={() => change({ type: id }, true)} aria-pressed={active}
                  className={rowBtn} style={{ color: active ? highlightColor : uiColor, borderColor: active ? highlightColor : undefined }}>
                  <Icon className="h-4 w-4 shrink-0 max-[359px]:hidden" strokeWidth={1.8} />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
          <button ref={swatchRef} type="button" onClick={() => setWheelOpen((open) => !open)} aria-label="Pick light color" aria-expanded={wheelOpen}
            className="modeling-value flex h-8 w-8 shrink-0 items-center justify-center rounded-lg active:scale-95"
            style={{ borderColor: wheelOpen ? highlightColor : undefined }}>
            <span className="h-5 w-5 rounded-full" style={{ background: light.color, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.35)' }} />
          </button>
        </div>

        <div className="modeling-value mb-1.5 grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-lg px-2.5 py-2">
          <InlineSlider grow compact label="Intensity" value={light.intensity} display={light.intensity.toFixed(2)} min={0} max={5} step={0.05}
            onChange={(intensity) => change({ intensity })} onActiveChange={begin} />
          <InlineSlider grow compact label="Range" value={rangeToSlider(light.range)} display={`${toDisplayUnit(light.range, unit).toFixed(unit === 'in' ? 1 : 0)} ${unit}`} min={0} max={100} step={0.1}
            onChange={(value) => change({ range: sliderToRange(value) })} onActiveChange={begin} />
          <InlineSlider grow compact label={spot ? 'Cone' : 'Radius'} value={light.radius} display={spot ? `${Math.round(light.radius)}°` : light.radius.toFixed(1)}
            min={spot ? 5 : 0.1} max={spot ? 85 : 5} step={spot ? 1 : 0.1} disabled={light.type === 'directional'} disabledReason="Directional light has no radius"
            onChange={(radius) => change({ radius })} onActiveChange={begin} />
          {/* While Default lighting is on, Shadow and Shadows set Default's own
              shadows instead of switching Default off. */}
          <InlineSlider grow compact label="Shadow"
            value={Math.round((defaultLightingEnabled ? (shadowIntensity ?? 0.6) : light.shadowIntensity) * 100)}
            display={`${Math.round((defaultLightingEnabled ? (shadowIntensity ?? 0.6) : light.shadowIntensity) * 100)}%`} min={0} max={100}
            disabled={defaultLightingEnabled ? !shadowsEnabled : !light.shadows} disabledReason="Turn on Shadows to set shadow strength"
            onChange={(value) => (defaultLightingEnabled ? theme.set({ shadowIntensity: value / 100 }) : change({ shadowIntensity: value / 100 }))}
            onActiveChange={defaultLightingEnabled ? undefined : begin} />
          <InlineSlider grow compact hue label="Hue" value={hue} display={`${hue}°`} min={0} max={360}
            onChange={(value) => change({ color: hsvToHex(value, 100, 100) })} onActiveChange={begin} />
          <InlineSlider grow compact label="Color strength" value={Math.round(light.colorIntensity * 100)} display={`${Math.round(light.colorIntensity * 100)}%`} min={0} max={100}
            onChange={(value) => change({ colorIntensity: value / 100 })} onActiveChange={begin} />
          {/* Default lighting's own brightness; it stays Default lighting.
              Grey while Default is off. */}
          <div className="col-span-2 min-w-0">
            <InlineSlider grow compact label="Default brightness" value={brightnessToSlider(defaultLightBrightness)}
              display={`${Math.round(defaultLightBrightness * 100)}%`} min={0} max={100} step={0.5}
              disabled={!defaultLightingEnabled} disabledReason="Turn on Default to set its brightness"
              onChange={(value) => theme.set({ defaultLightBrightness: Math.abs(value - 50) < 1.5 ? 1 : sliderToBrightness(value) })} />
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1">
          <button type="button"
            onClick={() => (defaultLightingEnabled ? theme.set({ shadowsEnabled: !shadowsEnabled }) : change({ shadows: !light.shadows }, true))}
            aria-pressed={defaultLightingEnabled ? !!shadowsEnabled : !!light.shadows} aria-label="Toggle shadows"
            className={rowBtn} style={{ color: (defaultLightingEnabled ? shadowsEnabled : light.shadows) ? highlightColor : uiColor, borderColor: (defaultLightingEnabled ? shadowsEnabled : light.shadows) ? highlightColor : undefined }}>
            <span className="truncate">Shadows</span>
          </button>
          <button type="button" onClick={() => manager?.duplicateSelectedSceneLight()} aria-label="Duplicate light" className={rowBtn} style={{ color: uiColor }}>
            <span className="truncate">Duplicate</span>
          </button>
          <button type="button" {...blockedButton(lightCount <= 1, 'The scene needs at least one light', () => manager?.deleteSelectedSceneLight())} aria-label="Delete light" className={rowBtn} style={{ color: uiColor }}>
            <span className="truncate">Delete</span>
          </button>
          <button type="button" onClick={() => theme.set({ defaultLightingEnabled: !defaultLightingEnabled })}
            aria-pressed={defaultLightingEnabled} aria-label="Toggle default lighting"
            className={rowBtn} style={{ color: defaultLightingEnabled ? highlightColor : uiColor, borderColor: defaultLightingEnabled ? highlightColor : undefined }}>
            <span className="truncate">Default</span>
          </button>
        </div>
      </div>
    </ModelingPanel>
  );
}
