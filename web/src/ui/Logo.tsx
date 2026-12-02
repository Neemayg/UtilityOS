/** The UtilityOS mark: a "U" whose right stem ends in a folded page corner. */
export function LogoMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="logo-mark">
      <rect width="64" height="64" rx="15" fill="#3D5AFE" />
      <path d="M21 14 V37 a11 11 0 0 0 22 0 V22.5" fill="none" stroke="#fff" strokeWidth="9.5" />
      <path d="M38.25 14 L47.75 23.5 H38.25 Z" fill="#C5CEFF" />
    </svg>
  );
}
