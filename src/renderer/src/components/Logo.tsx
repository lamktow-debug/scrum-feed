// Logo: ba thẻ xếp chồng và một dòng highlight vàng. Không nền: màu theo chữ hiện tại.
export function Logo({ size = 28, paper = 'var(--sidebar)' }: { size?: number; paper?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Scrum Feed">
      <rect x="17" y="6" width="30" height="9" rx="3" fill="currentColor" opacity=".3" />
      <rect x="13" y="13" width="38" height="11" rx="3.5" fill="currentColor" opacity=".55" />
      <rect x="9" y="22" width="46" height="36" rx="6" fill="currentColor" />
      <rect x="15" y="29" width="34" height="3.4" rx="1.7" fill={paper} />
      <rect x="14" y="37" width="28" height="8" rx="2.5" fill="#FFD84D" />
      <rect x="16" y="39.5" width="24" height="3" rx="1.5" fill="currentColor" />
      <rect x="15" y="49" width="20" height="3.4" rx="1.7" fill={paper} />
    </svg>
  )
}
