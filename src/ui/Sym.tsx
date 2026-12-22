import type { SVGAttributes } from 'preact';

type SvgProps = Omit<SVGAttributes<SVGSVGElement>, 'viewBox' | 'id'>;

/** Draws a symbol from the inline illustration sprite in index.html. */
export function Sym({ id, viewBox, ...rest }: { id: string; viewBox: string } & SvgProps) {
  return (
    <svg viewBox={viewBox} {...rest}>
      <use href={`#${id}`} />
    </svg>
  );
}

export const Mascot = (p: SvgProps) => <Sym id="mascot" viewBox="0 0 210 280" {...p} />;
export const Icon64 = ({ id, ...p }: { id: string } & SvgProps) => <Sym id={id} viewBox="0 0 64 64" {...p} />;
