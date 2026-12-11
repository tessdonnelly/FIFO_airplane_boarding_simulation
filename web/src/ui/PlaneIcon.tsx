/** An airliner seen from above, nose up. Takes its color from the surrounding text. */
export function PlaneIcon() {
  return (
    <svg className="plane-icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M32 2c-3 0-5 4-5 9v13L4 38v6l23-7v13l-7 5v5l12-3 12 3v-5l-7-5V37l23 7v-6L37 24V11c0-5-2-9-5-9z"
      />
    </svg>
  );
}
