"""Run from mobile/ when the site's policy copy changes."""
import json, re, html
from pathlib import Path

pages = {}
for page in sorted(Path('../src/app/legal').glob('*/page.tsx')):
    body = page.read_text().split('<h1',1)[1]
    blocks = []
    for tag, raw in re.findall(r'<(h2|h3|p|li)\b[^>]*>(.*?)</\1>',body,re.S):
        if 'new Date()' in raw:
            continue
        value = html.unescape(' '.join(re.sub('<[^>]*>', '', raw).split()))
        blocks.append([tag,value])
    pages[page.parent.name] = blocks
Path('legal.json').write_text(json.dumps(pages,indent=2,ensure_ascii=False)+'\n')
