"""Turn the extracted text of a re-typeset paper (e.g. the Cavalier CDS-II 2025 GK copy) into question rows.

  python -I research/scripts/parse_text_paper.py <text-file> <annotations.py> <stem>

The text file is PyMuPDF's get_text() output: "Q.n", a category line, the question lines, then "(a)".."(d)" each
followed by the option text. Page headers/footers are dropped. Match-the-list tables (extracted row by row as
"A. x" / "1. y" pairs) are regrouped into List-I then List-II, and "I. place" / "thing" pair tables are joined
with " : ". annotations.py defines ANN = {n: (proposed, [topics], explanation, notes)}.
Writes research/transcription/<stem>.jsonl (refuses to overwrite).
"""
import re, sys, json, pathlib, runpy

text_file, ann_file, stem = sys.argv[1:4]
root = pathlib.Path(__file__).resolve().parents[1]
out = root / 'transcription' / f'{stem}.jsonl'
assert not out.exists(), f'{out} exists'
ANN = runpy.run_path(ann_file)['ANN']

lines = pathlib.Path(text_file).read_text(encoding='utf-8').splitlines()
# drop page furniture
furniture = {'THE CAVALIER', 'Defence Exam Coaching', 'CDS II 2025 General Knowledge', 'www.cavalier.in/cds-pyq/2025-ii-gk'}
lines = [l.rstrip() for l in lines if l.strip() and l.strip() not in furniture and not re.match(r'Page \d+ of \d+$', l.strip())]

blocks, cur = {}, None
for l in lines:
    m = re.match(r'Q\.(\d+)$', l.strip())
    if m:
        cur = int(m.group(1)); blocks[cur] = []; continue
    if cur is not None:
        blocks[cur].append(l)

def regroup(body):
    """Interleaved 'A. x' / '1. y' rows -> List-I block then List-II block."""
    letters = [l for l in body if re.match(r'[A-D]\. ', l)]
    nums = [l for l in body if re.match(r'[1-4]\. ', l)]
    if len(letters) == 4 and len(nums) == 4 and any(l.startswith('List-I') for l in body):
        head = [l for l in body if l.startswith('List-')]
        rest = [l for l in body if l not in letters and l not in nums and not l.startswith('List-')]
        intro = [l for l in rest if not l.startswith('Code')]
        return intro + [head[0]] + letters + [head[1]] + nums
    return body

rows = []
for n in sorted(blocks):
    b = blocks[n][1:]  # first line is the category label
    i = b.index('(a)')
    q, opts = b[:i], b[i:]
    o, key = {}, None
    for l in opts:
        m = re.match(r'\(([a-d])\)$', l.strip())
        if m:
            key = m.group(1).upper(); o[key] = []; continue
        if key and l.strip().startswith('The Cavalier'):
            break
        o[key].append(l.strip())
    o = {k: ' '.join(v) for k, v in o.items()}
    # join wrapped lines: a new line starts a numbered item, a list header, or a sentence after a ':'
    joined = []
    for l in regroup(q):
        if joined and not re.match(r'(\d+\.|[A-D]\.|[IV]+\.|List-|Select|Which|How many|Code|\(|Consider|Identify|Arrange)', l) and not joined[-1].endswith(':'):
            joined[-1] += (' : ' if re.match(r'[IV]+\. ', joined[-1]) and ' : ' not in joined[-1] else ' ') + l
        else:
            joined.append(l)
    # "I. Girnar" + "Sudarshana Lake" pair tables
    text = '\n'.join(joined)
    text = re.sub(r'\n(\([A-Za-z ]+\))\n(\([A-Za-z -]+\))\n', lambda m: f'\n{m.group(1)} : {m.group(2)}\n', text)
    if 'List-I' in text:
        text = text.replace('\nCode: A B C D', '')
        for k in o:
            d = o[k].split()
            if len(d) == 4 and all(x.isdigit() for x in d):
                o[k] = f'A-{d[0]}, B-{d[1]}, C-{d[2]}, D-{d[3]}'
    prop, topics, expl, notes = ANN[n]
    r = {"n": n, "text": text, "options": o, "proposed": prop, "topics": topics, "explanation": expl}
    if notes:
        r['notes'] = notes
    assert set(o) == {'A', 'B', 'C', 'D'} and all(o.values()), f'Q{n} options {o}'
    rows.append(r)

assert [r['n'] for r in rows] == list(range(1, len(rows) + 1)), 'question numbers not contiguous'
out.write_text(''.join(json.dumps(r, ensure_ascii=False) + '\n' for r in rows), encoding='utf-8')
print(len(rows), 'questions ->', out.name)
