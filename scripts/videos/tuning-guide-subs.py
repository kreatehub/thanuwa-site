"""Writes public/videos/tuning-guide.<lang>.vtt from the narration (English) and its translations,
timed by public/videos/tuning-guide.timing.json. Each clip is split into cues of a sentence or two,
timed in proportion to their length."""
import json
import re

timing = json.load(open('public/videos/tuning-guide.timing.json'))
texts = {'en': [l.split('|', 1)[1].strip() for l in open('scripts/videos/tuning-guide.txt') if '|' in l]}
texts.update(json.load(open('scripts/videos/tuning-guide.subs.json')))


def ts(s):
    return f'{int(s // 3600):02d}:{int(s % 3600 // 60):02d}:{s % 60:06.3f}'


for lang, lines in texts.items():
    assert len(lines) == len(timing), lang
    out = ['WEBVTT', '']
    for seg, text in zip(timing, lines):
        parts = [p for p in re.split(r'(?<=[.!?])\s+', text) if p]
        cues, cur = [], ''
        for p in parts:  # join short sentences so a cue is about one line of reading
            if cur and len(cur) + len(p) > 90:
                cues.append(cur)
                cur = p
            else:
                cur = f'{cur} {p}'.strip()
        cues.append(cur)
        total = sum(len(c) for c in cues)
        t = seg['start']
        span = seg['end'] - seg['start']
        for c in cues:
            d = span * len(c) / total
            out += [f'{ts(t)} --> {ts(t + d)}', c, '']
            t += d
    open(f'public/videos/tuning-guide.{lang}.vtt', 'w').write('\n'.join(out))
    print(lang, 'ok')
