/**
 * Model Lab symbol, small-size cut (brand/logo/modellab-symbol-small.svg): the hollow ring is the
 * pinned baseline, the cobalt dot the live prediction, inside a chart corner.
 */
export function LogoMark({ size = 26 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 256 256" aria-hidden="true" focusable="false">
      <path className="logo-mark__frame" d="M16 28A16 16 0 0 1 48 28V208H228A16 16 0 0 1 228 240H32A16 16 0 0 1 16 224Z" />
      <path
        className="logo-mark__frame"
        fillRule="evenodd"
        d="M64 146A46 46 0 1 0 156 146A46 46 0 1 0 64 146ZM90 146A20 20 0 1 0 130 146A20 20 0 1 0 90 146Z"
      />
      <path className="logo-mark__dot" d="M144 66A46 46 0 1 0 236 66A46 46 0 1 0 144 66Z" />
    </svg>
  );
}
