/** Circular progress ring with a percentage in the middle. */
export function Ring({ p, size }: { p: number; size?: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <svg class="ring" viewBox="0 0 84 84" style={size ? { width: `${size}px`, height: `${size}px` } : undefined}>
      <circle class="bg" cx="42" cy="42" r={r} />
      <circle
        class="fg"
        cx="42"
        cy="42"
        r={r}
        stroke-dasharray={c}
        stroke-dashoffset={c * (1 - p)}
        transform="rotate(-90 42 42)"
      />
      <circle class="ob" cx="42" cy="42" r="39" fill="none" />
      <text x="42" y="49" text-anchor="middle" font-family="Lilita One,Nunito" font-size="20" fill="currentColor">
        {Math.round(p * 100)}%
      </text>
    </svg>
  );
}
