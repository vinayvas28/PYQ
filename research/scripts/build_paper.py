"""Build research/extracted/<year>.json from transcription + metadata (+ official key if present).

  python -I research/scripts/build_paper.py 2024

Inputs
  research/meta/<year>.json            paper metadata + sources
  research/transcription/<year>.jsonl  one question per line (verbatim text, options, topics, proposed answer, explanation)
  research/keys/<year>.json            optional official key: {"series": "A", "answers": "DBBAC...X..."}  (X = dropped)

Rules (see RESEARCH_SOURCES.md)
  official key letter  -> answer = key, OFFICIALLY_VERIFIED; disagreement with our proposed answer is noted
  official key 'X'     -> dropped, DISPUTED, answer null
  no official key      -> answer = proposed (may be null), NEEDS_REVIEW, answerSource says it is provisional
"""
import json, sys, hashlib, pathlib

root = pathlib.Path(__file__).resolve().parents[1]
year = sys.argv[1]
meta = json.loads((root / 'meta' / f'{year}.json').read_text(encoding='utf-8'))
rows = [json.loads(l) for l in (root / 'transcription' / f'{year}.jsonl').read_text(encoding='utf-8').splitlines() if l.strip()]
key_path = root / 'keys' / f'{year}.json'
key = json.loads(key_path.read_text(encoding='utf-8')) if key_path.exists() else None

def sha(rel):
    p = root.parent / rel
    return hashlib.sha256(p.read_bytes()).hexdigest() if rel and p.exists() else None

for s in ('questionPaper', 'answerKey'):
    if meta.get(s) and meta[s].get('localPath'):
        meta[s]['sha256'] = sha(meta[s]['localPath'])

if key:
    assert len(key['answers']) == meta['totalQuestions'], 'key length != totalQuestions'
    assert key['series'] == meta['series'], 'key series must match the transcribed booklet series'

out, disagreements = [], []
for r in sorted(rows, key=lambda r: r['n']):
    q = {k: r[k] for k in ('n', 'text', 'options', 'topics')}
    q['explanation'] = r.get('explanation')
    q['hasFigure'] = r.get('hasFigure', False)
    notes = r.get('notes')
    if key:
        k = key['answers'][r['n'] - 1]
        if k == 'X':
            q.update(answer=None, dropped=True, status='DISPUTED', answerSource=f"Dropped in UPSC final answer key (Series {key['series']})")
        else:
            q.update(answer=k, dropped=False, status='OFFICIALLY_VERIFIED', answerSource=f"UPSC final answer key, Series {key['series']}")
            if r.get('proposed') and r['proposed'] != k:
                disagreements.append(r['n'])
                q['explanation'] = None  # our explanation argued for a different option; rewrite before trusting it
                notes = ((notes + ' ') if notes else '') + f"Official key ({k}) differs from the maintainer's provisional answer ({r['proposed']}); explanation needs rewriting."
    else:
        q.update(answer=r.get('proposed'), dropped=False, status='NEEDS_REVIEW',
                 answerSource='Provisional answer worked out by the maintainer; no official UPSC key located yet' if r.get('proposed') else None)
    q['notes'] = notes
    out.append(q)

meta['questions'] = out
dest = root / 'extracted' / f'{year}.json'
dest.write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding='utf-8')
print(f"{dest.name}: {len(out)} questions, key={'yes' if key else 'no'}, disagreements={disagreements}")
