"""Append transcribed questions to research/transcription/<stem>.jsonl.

  python -I research/scripts/addq.py cds2024-I < batch.txt

stdin is a Python list literal of tuples:
  (n, text, A, B, C, D, proposed, [topic slugs], explanation, notes-or-None)
Refuses duplicate question numbers and prints which numbers are still missing.
"""
import sys, json, ast, pathlib

stem = sys.argv[1]
p = pathlib.Path(__file__).resolve().parents[1] / 'transcription' / f'{stem}.jsonl'
have = {json.loads(l)['n'] for l in p.read_text(encoding='utf-8').splitlines() if l.strip()} if p.exists() else set()
rows = ast.literal_eval(sys.stdin.buffer.read().decode('utf-8'))
for row in rows:
    assert len(row) == 10, f'bad tuple length for {row[0]}'
    assert row[0] not in have, f'duplicate {row[0]}'
    have.add(row[0])
with p.open('a', encoding='utf-8') as f:
    for n, text, a, b, c, d, prop, topics, expl, notes in rows:
        r = {"n": n, "text": text, "options": {"A": a, "B": b, "C": c, "D": d}, "proposed": prop, "topics": topics, "explanation": expl}
        if notes:
            r["notes"] = notes
        f.write(json.dumps(r, ensure_ascii=False) + '\n')
print(len(have), 'questions in', p.name, '| missing below max:', sorted(set(range(1, max(have) + 1)) - have))
