"""Render PDF pages to PNG for transcription. Usage: python -I render_pages.py <pdf> <outprefix> [dpi] [first-last]"""
import sys, pymupdf
pdf, out = sys.argv[1], sys.argv[2]
dpi = int(sys.argv[3]) if len(sys.argv) > 3 else 150
d = pymupdf.open(pdf)
a, b = (map(int, sys.argv[4].split('-')) if len(sys.argv) > 4 else (1, len(d)))
for i in range(a - 1, b):
    d[i].get_pixmap(dpi=dpi).save(f"{out}_p{i+1:02d}.png")
print(len(d), 'pages; rendered', a, '-', b)
