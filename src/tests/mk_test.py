"""Make a test copy of the page with local fonts (sandboxes often can't reach Google Fonts).

    python3 src/build.py && python3 src/tests/mk_test.py
    cd src/tests && npm install && python3 -m http.server 8765    # then, in another shell:
    node src/tests/search_repeats.js     (and the other *.js files; screenshots land in src/tests/shots/)
"""
import os, re

HERE = os.path.dirname(os.path.abspath(__file__))
page = open(os.path.join(HERE, '..', 'out', 'artifact.html'), encoding='utf8').read()
page = re.sub(r"const GIPHY_KEY = '[^']*';", "const GIPHY_KEY = 'TESTKEY';", page)   # the GIF picker is on in the test copy (its API is faked)
page = page.replace('__DEN_VERSION__', 'test00000001')   # a version, so fresh.js can check for a newer one
F = 'node_modules/@fontsource'
faces = []
for st in ('normal', 'italic'):
    faces.append(f"@font-face{{font-family:'Instrument Serif';font-style:{st};font-weight:400;src:url({F}/instrument-serif/files/instrument-serif-latin-400-{st}.woff2) format('woff2')}}")
for w in (400, 500, 600):
    for st in ('normal', 'italic'):
        faces.append(f"@font-face{{font-family:'EB Garamond';font-style:{st};font-weight:{w};src:url({F}/eb-garamond/files/eb-garamond-latin-{w}-{st}.woff2) format('woff2')}}")
    faces.append(f"@font-face{{font-family:'IBM Plex Mono';font-style:normal;font-weight:{w};src:url({F}/ibm-plex-mono/files/ibm-plex-mono-latin-{w}-normal.woff2) format('woff2')}}")
# the themes' faces (Blood moon: Grenze Gotisch, Crimson Pro; Codex: IM Fell English, UnifrakturMaguntia; Golden phase below)
for w in (400, 500, 600, 700):
    faces.append(f"@font-face{{font-family:'Grenze Gotisch';font-style:normal;font-weight:{w};src:url({F}/grenze-gotisch/files/grenze-gotisch-latin-{w}-normal.woff2) format('woff2')}}")
for w in (400, 500, 600):
    for st in ('normal', 'italic'):
        faces.append(f"@font-face{{font-family:'Crimson Pro';font-style:{st};font-weight:{w};src:url({F}/crimson-pro/files/crimson-pro-latin-{w}-{st}.woff2) format('woff2')}}")
for st in ('normal', 'italic'):
    faces.append(f"@font-face{{font-family:'IM Fell English';font-style:{st};font-weight:400;src:url({F}/im-fell-english/files/im-fell-english-latin-400-{st}.woff2) format('woff2')}}")
faces.append(f"@font-face{{font-family:'UnifrakturMaguntia';font-style:normal;font-weight:400;src:url({F}/unifrakturmaguntia/files/unifrakturmaguntia-latin-400-normal.woff2) format('woff2')}}")
# Golden phase: Playfair Display, Jost
for w in (400, 500, 600, 700):
    for st in ('normal', 'italic'):
        faces.append(f"@font-face{{font-family:'Playfair Display';font-style:{st};font-weight:{w};src:url({F}/playfair-display/files/playfair-display-latin-{w}-{st}.woff2) format('woff2')}}")
for w in (400, 500, 600):
    for st in ('normal', 'italic'):
        faces.append(f"@font-face{{font-family:'Jost';font-style:{st};font-weight:{w};src:url({F}/jost/files/jost-latin-{w}-{st}.woff2) format('woff2')}}")
# Water lilies: Quicksand, Nunito
for w in (400, 500, 600, 700):
    faces.append(f"@font-face{{font-family:'Dancing Script';font-style:normal;font-weight:{w};src:url({F}/dancing-script/files/dancing-script-latin-{w}-normal.woff2) format('woff2')}}")
faces.append(f"@font-face{{font-family:'Great Vibes';font-style:normal;font-weight:400;src:url({F}/great-vibes/files/great-vibes-latin-400-normal.woff2) format('woff2')}}")
for w in (500, 600, 700):
    faces.append(f"@font-face{{font-family:'Quicksand';font-style:normal;font-weight:{w};src:url({F}/quicksand/files/quicksand-latin-{w}-normal.woff2) format('woff2')}}")
for w in (400, 600, 700):
    for st in ('normal', 'italic'):
        faces.append(f"@font-face{{font-family:'Nunito';font-style:{st};font-weight:{w};src:url({F}/nunito/files/nunito-latin-{w}-{st}.woff2) format('woff2')}}")
# Birth of Venus: Cormorant Garamond, Alegreya, Alegreya Sans
faces.append(f"@font-face{{font-family:'Special Elite';font-style:normal;font-weight:400;src:url({F}/special-elite/files/special-elite-latin-400-normal.woff2) format('woff2')}}")
for w in (500, 600, 700):
    for st in ('normal', 'italic'):
        faces.append(f"@font-face{{font-family:'Cormorant Garamond';font-style:{st};font-weight:{w};src:url({F}/cormorant-garamond/files/cormorant-garamond-latin-{w}-{st}.woff2) format('woff2')}}")
for w in (400, 500, 600, 700):
    for st in ('normal', 'italic'):
        faces.append(f"@font-face{{font-family:'Alegreya';font-style:{st};font-weight:{w};src:url({F}/alegreya/files/alegreya-latin-{w}-{st}.woff2) format('woff2')}}")
for w, st in ((400, 'normal'), (500, 'normal'), (400, 'italic')):
    faces.append(f"@font-face{{font-family:'Alegreya Sans';font-style:{st};font-weight:{w};src:url({F}/alegreya-sans/files/alegreya-sans-latin-{w}-{st}.woff2) format('woff2')}}")
# Glass sky: Open Sans
for w in (300, 400, 600, 700):
    for st in ('normal', 'italic'):
        faces.append(f"@font-face{{font-family:'Open Sans';font-style:{st};font-weight:{w};src:url({F}/open-sans/files/open-sans-latin-{w}-{st}.woff2) format('woff2')}}")
# Christmas: Ballet for the title (Special Elite above)
faces.append(f"@font-face{{font-family:'Ballet';font-style:normal;font-weight:400;src:url({F}/ballet/files/ballet-latin-400-normal.woff2) format('woff2')}}")
# Externe Evil: Cinzel for the title, Barlow for the rest
for w in (600, 700):
    faces.append(f"@font-face{{font-family:'Cinzel';font-style:normal;font-weight:{w};src:url({F}/cinzel/files/cinzel-latin-{w}-normal.woff2) format('woff2')}}")
for w, st in ((400, 'normal'), (500, 'normal'), (600, 'normal'), (400, 'italic')):
    faces.append(f"@font-face{{font-family:'Barlow';font-style:{st};font-weight:{w};src:url({F}/barlow/files/barlow-latin-{w}-{st}.woff2) format('woff2')}}")
head = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><style>'
        + ''.join(faces) + '</style></head><body>')
open(os.path.join(HERE, 'index.html'), 'w', encoding='utf8').write(head + page + '</body></html>')
# the other semesters, each in its folder (efm1-s1/index.html), from src/out/artifact-<id>.html
import json
for s in json.load(open(os.path.join(HERE, '..', 'semesters.json'), encoding='utf8'))[1:]:
    src = os.path.join(HERE, '..', 'out', f"artifact-{s['id']}.html")
    if not os.path.exists(src):
        continue
    sp = open(src, encoding='utf8').read().replace('__DEN_VERSION__', 'test00000001')
    sp = re.sub(r"const GIPHY_KEY = '[^']*';", "const GIPHY_KEY = 'TESTKEY';", sp)
    up = '../' * s['path'].count('/')
    os.makedirs(os.path.join(HERE, s['path']), exist_ok=True)
    open(os.path.join(HERE, s['path'], 'index.html'), 'w', encoding='utf8').write(head.replace('url(node_modules', 'url(' + up + 'node_modules') + sp + '</body></html>')
    print('test page written to', os.path.join(HERE, s['path'], 'index.html'))
link = os.path.join(HERE, 'img')
if not os.path.exists(link):
    os.symlink(os.path.join('..', '..', 'img'), link)
print('test page written to', os.path.join(HERE, 'index.html'))
