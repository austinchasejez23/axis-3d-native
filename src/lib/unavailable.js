// A control that can't act right now says why instead of doing nothing: the
// reason shows as a prompt under the HUD (the modeler listens for this event).
export const UNAVAILABLE_EVENT = 'axis-unavailable';

// A short message that something did happen (such as how many vertices a
// merge joined). It shows in the same place: under the values at the top of
// the screen, for 3 seconds, then fades.
export function notifyDone(text) {
  notifyUnavailable(text);
}

export function notifyUnavailable(text) {
  if (!text || typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(UNAVAILABLE_EVENT, { detail: { text } }));
}

// Props for a button that is greyed out while `blocked`. It uses aria-disabled
// instead of disabled, because a disabled button swallows the tap and could
// not say why it does nothing. Style it with `aria-disabled:` classes.
export function blockedButton(blocked, reason, onClick) {
  return {
    'aria-disabled': blocked || undefined,
    onClick: (event) => {
      if (blocked) notifyUnavailable(reason);
      else onClick?.(event);
    },
  };
}
