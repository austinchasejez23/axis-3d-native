import { Check, X, Trash2, Layers } from 'lucide-react';
import { useTheme } from '@/lib/theme';
import ModelingPanel from '@/components/modeler/ModelingPanel';
import { DrawFaceVerticesIcon, CreateFaceVerticesIcon } from '@/lib/toolIcons';
import { blockedButton } from '@/lib/unavailable';

// Vertex tools' Draw face. Same panel layout as Add Vertex: icon + title,
// X then Check, and a row with the tool's buttons.
export default function PointFacePanel({ state, onConfirm, onCancel, onSetBase, onDeleteLast, onCreateFace }) {
  const { uiColor, highlightColor } = useTheme();
  if (!state) return null;
  const status = state.picking ? 'Tap a face or reference image'
    : !state.hasBase ? 'Set a base'
      : `${state.count} ${state.count === 1 ? 'point' : 'points'}`;
  const rowButton = 'flex h-10 shrink-0 flex-col items-center justify-center gap-0 rounded-md px-1 aria-disabled:opacity-35 active:scale-95';

  return (
    <ModelingPanel label="Draw Face controls" keypadOpen={false}>
      <div className="py-2">
        <div className="mb-2 flex items-center gap-1.5">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 pl-0.5" style={{ color: uiColor }}>
            <DrawFaceVerticesIcon className="h-[23px] w-[23px] shrink-0" strokeWidth={1.8} />
            <h2 className="text-[17px] font-bold tracking-tight leading-none">Draw Face</h2>
          </div>
          <div className="ml-2 flex shrink-0 items-center gap-3">
            <button type="button" onClick={onCancel} aria-label="Cancel draw face" className="modeling-value flex h-8 w-8 shrink-0 items-center justify-center rounded-lg active:scale-95" style={{ color: uiColor }}>
              <X className="h-6 w-6" strokeWidth={2.5} />
            </button>
            <button type="button" {...blockedButton(state.faces === 0, 'Create a face first', onConfirm)} aria-label="Apply draw face" className="modeling-value flex h-8 w-8 shrink-0 items-center justify-center rounded-lg active:scale-95 aria-disabled:opacity-40" style={{ color: highlightColor, borderColor: highlightColor }}>
              <Check className="h-6 w-6" strokeWidth={2.5} />
            </button>
          </div>
        </div>
        <div className="modeling-value flex min-h-12 items-center gap-1.5 rounded-lg px-2 py-1.5">
          <div className="min-w-0 flex-1 text-[12px] font-semibold leading-tight" style={{ color: uiColor }}>{status}</div>
          <button
            type="button"
            onClick={() => onSetBase?.(!state.picking)}
            aria-label="Set base"
            aria-pressed={!!state.picking}
            className={`${rowButton} min-w-[58px]`}
            style={{ color: state.picking ? highlightColor : uiColor }}
          >
            <Layers className="h-5 w-5" strokeWidth={2} />
            <span className="text-[11px] font-semibold whitespace-nowrap">Set Base</span>
          </button>
          <button
            type="button"
            {...blockedButton(state.count === 0, 'No points to delete', onDeleteLast)}
            aria-label="Delete last point"
            className={`${rowButton} min-w-[70px]`}
            style={{ color: uiColor }}
          >
            <Trash2 className="h-5 w-5" strokeWidth={2} />
            <span className="text-[11px] font-semibold whitespace-nowrap">Delete Last</span>
          </button>
          <button
            type="button"
            {...blockedButton(state.count < 3, 'Place at least 3 points to create a face', onCreateFace)}
            aria-label="Create face"
            className={`${rowButton} min-w-[70px]`}
            style={{ color: uiColor }}
          >
            <CreateFaceVerticesIcon className="h-5 w-5" strokeWidth={1.8} />
            <span className="text-[11px] font-semibold whitespace-nowrap">Create Face</span>
          </button>
        </div>
      </div>
    </ModelingPanel>
  );
}
