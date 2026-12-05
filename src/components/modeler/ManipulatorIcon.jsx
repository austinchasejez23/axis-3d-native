// Icon of the manipulator toggle: a cube with three arrows pointing out from
// it, like the move handles the manipulator puts on a selection.
export default function ManipulatorIcon({ className = '', strokeWidth = 2, style = undefined }) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M12 7.6l4.2 2.4v4.8L12 17.2l-4.2-2.4V10z" />
      <path d="M7.8 10L12 12.4l4.2-2.4M12 12.4v4.8" />
      <path d="M12 5.4L12 1.4M10.33 3.26L12 1.4L13.67 3.26" />
      <path d="M6.4 17.4L2.4 19.7M4.84 20.22L2.4 19.7L3.18 17.32" />
      <path d="M17.6 17.4L21.6 19.7M20.82 17.32L21.6 19.7L19.16 20.22" />
    </svg>
  );
}
