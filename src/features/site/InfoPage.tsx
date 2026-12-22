import type { ComponentChildren } from 'preact';
import { hasMsg, tx } from '../../i18n';
import { Mascot } from '../../ui/Sym';
import { Band } from '../shell/Band';

/** Numbered sections from en.json: pages.<id>.sections.0.title / .text, 1, 2… until one is missing. */
export function sectionsOf(id: string): number[] {
  const out: number[] = [];
  for (let i = 0; hasMsg(`pages.${id}.sections.${i}.title`); i++) out.push(i);
  return out;
}

/** A plain content page in the site's style: coloured band, then cards. */
export function InfoPage({
  id,
  colour,
  children,
  faq,
}: {
  id: string;
  colour: string;
  children?: ComponentChildren;
  faq?: boolean;
}) {
  return (
    <section class="view on info-page" id={`v-${id}`}>
      <Band
        colour={colour}
        title={tx(`pages.${id}.title`)}
        lead={<p>{tx(`pages.${id}.lead`)}</p>}
        art={<Mascot class="art bob" aria-hidden="true" />}
      />
      <div class="wrap">
        {children}
        {sectionsOf(id).map((i) =>
          faq ? (
            <details class="card faq" key={i} id={`${id}-${i}`}>
              <summary>{tx(`pages.${id}.sections.${i}.title`)}</summary>
              <p>{tx(`pages.${id}.sections.${i}.text`)}</p>
            </details>
          ) : (
            <div class="card" key={i} id={`${id}-${i}`}>
              <h3>{tx(`pages.${id}.sections.${i}.title`)}</h3>
              <p>{tx(`pages.${id}.sections.${i}.text`)}</p>
            </div>
          ),
        )}
      </div>
    </section>
  );
}

export const About = () => <InfoPage id="about" colour="var(--lemon)" />;
export const Faq = () => <InfoPage id="faq" colour="var(--sky)" faq />;
export const Terms = () => <InfoPage id="terms" colour="var(--mint)" />;
