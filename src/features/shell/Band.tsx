import type { ComponentChildren } from 'preact';
import { Wave } from '../../ui/Wave';

/** The coloured page header band with its art and the wave underneath. */
export function Band({
  colour,
  title,
  lead,
  art,
}: {
  colour: string;
  title: string;
  lead: ComponentChildren;
  art?: ComponentChildren;
}) {
  return (
    <>
      <div class="band" style={`--c:${colour}`}>
        <div class="wrap">
          <div>
            <h2>{title}</h2>
            {lead}
          </div>
          {art}
        </div>
      </div>
      <Wave colour={colour} />
    </>
  );
}
