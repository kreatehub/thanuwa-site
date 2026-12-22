import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { t } from '../../i18n';
import { reducedMotion, toast } from '../../ui/feedback';
import { Mascot } from '../../ui/Sym';
import { activeTour, endTour, stepTour } from './tours';

export function TourOverlay() {
  const tour = activeTour.value;
  const ring = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);
  const step = tour?.steps[tour.i];
  const last = tour ? tour.i === tour.steps.length - 1 : false;

  const position = () => {
    const s = activeTour.value?.steps[activeTour.value.i];
    const R = ring.current;
    const C = card.current;
    if (!s || !R || !C) return;
    const r = s.el.getBoundingClientRect();
    const p = 8;
    // Moved with transform rather than left/top: it looks the same, and a moving highlight is not
    // counted as the page shifting (Cumulative Layout Shift).
    R.style.transform = `translate(${r.left - p}px, ${r.top - p}px)`;
    R.style.width = r.width + 2 * p + 'px';
    R.style.height = Math.min(r.height + 2 * p, innerHeight - 20) + 'px';
    const cw = C.offsetWidth;
    const ch = C.offsetHeight;
    let top = r.bottom + p + 12;
    if (top + ch > innerHeight - 10) top = r.top - p - 12 - ch;
    if (top < 10) top = Math.max(10, innerHeight - ch - 90);
    const left = Math.min(Math.max(12, r.left), innerWidth - cw - 12);
    C.style.transform = `translate(${left}px, ${top}px)`;
  };

  useLayoutEffect(() => {
    if (!step) return;
    step.el.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
    nextBtn.current?.focus({ preventScroll: true });
    const id = setTimeout(position, reducedMotion() ? 20 : 380);
    return () => clearTimeout(id);
  }, [step]);

  useEffect(() => {
    if (!tour) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') endTour();
      else if (e.key === 'ArrowRight') nextBtn.current?.click();
      else if (e.key === 'ArrowLeft') stepTour(-1);
    };
    addEventListener('keydown', onKey);
    addEventListener('resize', position);
    addEventListener('scroll', position, true);
    return () => {
      removeEventListener('keydown', onKey);
      removeEventListener('resize', position);
      removeEventListener('scroll', position, true);
    };
  }, [!!tour]);

  const show = tour ? 'block' : 'none';
  const next = () => {
    if (last) {
      endTour();
      toast(t('tour.done'));
    } else stepTour(1);
  };

  return (
    <>
      <div id="tShade" style={{ display: show }} />
      <div id="tRing" ref={ring} style={{ display: show }} />
      <div
        id="tCard"
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tTitle"
        aria-describedby="tText"
        aria-live="polite"
        style={{ display: show }}
      >
        <div class="hd">
          <Mascot aria-hidden="true" />
          <div style="flex:1">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div class="dots" id="tDots" aria-hidden="true">
                {tour?.steps.map((_, i) => (
                  <i key={i} class={i === tour.i ? 'on' : ''} />
                ))}
              </div>
              <span class="sm mu" id="tNum">
                {tour ? t('tour.count', { i: tour.i + 1, n: tour.steps.length }) : ''}
              </span>
            </div>
            <h3 id="tTitle">{step?.title}</h3>
          </div>
        </div>
        <p id="tText">{step?.text}</p>
        <div class="act">
          <button class="btn g s" id="tSkip" onClick={endTour}>
            {t('tour.skip')}
          </button>
          <span style="flex:1" />
          <button
            class="btn s"
            id="tBack"
            style={{ visibility: tour?.i ? 'visible' : 'hidden' }}
            onClick={() => stepTour(-1)}
          >
            {t('common.back')}
          </button>
          <button class="btn p s" id="tNext" ref={nextBtn} onClick={next}>
            {last ? t('tour.finish') : t('tour.next')}
          </button>
        </div>
      </div>
    </>
  );
}
