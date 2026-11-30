'tuse client';

type MicIconProps = {
  size?: number;
  strokeWidth?: number;
  className?: string;
};

/** Shared VoiceTrip microphone glyph: white outlined microphone, no emoji. */
export default function MicIcon({
  size = 24,
  strokeWidth = 2,
  className = '',
}: MicIconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        x="9"
        y="2.75"
        width="6"
        height="12"
        rx="3"
        stroke="currentColor"
        strokeWidth={strokeWidth}
      />
      <path
        d="M5.75 11.25a6.25 6.25 0 0 0 12.5 0M12 17.5v3.75M9 21.25h6"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
