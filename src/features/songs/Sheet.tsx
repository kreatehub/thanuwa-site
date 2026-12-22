import { isBarLine, parseChordPro } from '../../chordpro/parse';
import { transposeChord } from '../../theory/transpose';
import { Playable } from '../../ui/Playable';
import { hasMsg, tx } from '../../i18n';

/** Translates common section names ("Verse 2", "Chorus") into the chosen language; other labels stay as written. */
export function sectionLabel(label: string): string {
  const m =
    /^\s*(pre[- ]?chorus|verse|chorus|intro|outro|bridge|solo|instrumental|interlude|riff|ending)\b\s*(.*)$/i.exec(
      label,
    );
  if (!m) return label;
  const key = `sheet.sections.${m[1]!.toLowerCase().replace(/[- ]/g, '')}`;
  return hasMsg(key) ? `${tx(key)}${m[2] ? ' ' + m[2] : ''}` : label;
}

/** Renders a ChordPro body: section labels, bar grids and chord-over-syllable lines. */
export function Sheet({ body, tr = 0, easy = false }: { body: string; tr?: number; easy?: boolean }) {
  return (
    <>
      {parseChordPro(body).lines.map((line, i) => {
        if (line.type === 'section')
          return (
            <div key={i} class="sec">
              {sectionLabel(line.label)}
            </div>
          );
        if (line.type === 'gap') return <div key={i} style="height:10px" />;
        if (isBarLine(line.segments))
          return (
            <div key={i} class="bars">
              {line.segments
                .filter((g) => g.chord)
                .map((g, j) => {
                  const c = transposeChord(g.chord, tr);
                  return (
                    <Playable key={j} class="c" chord={c} easy={easy}>
                      {c}
                    </Playable>
                  );
                })}
            </div>
          );
        return (
          <div key={i} class="ln" translate={false}>
            {line.segments.map((s, j) => {
              const c = s.chord ? transposeChord(s.chord, tr) : '';
              return (
                <span key={j} class="sg">
                  {c ? (
                    <Playable class="c" chord={c} easy={easy}>
                      {c}
                    </Playable>
                  ) : (
                    <span class="c">{'\u00a0'}</span>
                  )}
                  <span class="l">{s.lyric || '\u00a0'}</span>
                </span>
              );
            })}
          </div>
        );
      })}
    </>
  );
}
