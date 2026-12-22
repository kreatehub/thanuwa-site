let q = '';
for (let x = 1200; x > 0; x -= 60) q += `Q${x - 30} 30 ${x - 60} 8`;

/** The scalloped edge under each coloured band. */
export function Wave({ colour }: { colour: string }) {
  return (
    <svg class="wv" viewBox="0 0 1200 26" preserveAspectRatio="none" aria-hidden="true">
      <path d={`M0 0H1200V8${q}Z`} fill={colour} />
      <path d={`M1200 8${q}`} fill="none" stroke="var(--ol)" stroke-width="3" />
    </svg>
  );
}
