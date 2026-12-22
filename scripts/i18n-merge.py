"""Merges a partial translation (nested JSON) into src/i18n/<lang>.json, keeping English key order.
Usage: python3 scripts/i18n-merge.py si part.json"""
import json, sys, collections

O = collections.OrderedDict
lang, part = sys.argv[1], sys.argv[2]
en = json.load(open('src/i18n/en.json'), object_pairs_hook=O)
cur = json.load(open(f'src/i18n/{lang}.json'), object_pairs_hook=O)
new = json.load(open(part), object_pairs_hook=O)


def merge(a, b):
    for k, v in b.items():
        if isinstance(v, dict) and isinstance(a.get(k), dict):
            merge(a[k], v)
        else:
            a[k] = v


def order(ref, d):
    out = O()
    for k in ref:
        if k in d:
            out[k] = order(ref[k], d[k]) if isinstance(ref[k], dict) and isinstance(d[k], dict) else d[k]
    for k in d:
        if k not in out:
            out[k] = d[k]
    return out


merge(cur, new)
json.dump(order(en, cur), open(f'src/i18n/{lang}.json', 'w'), indent=2, ensure_ascii=False)
open(f'src/i18n/{lang}.json', 'a').write('\n')
