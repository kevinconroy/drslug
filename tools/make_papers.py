#!/usr/bin/env python3
"""Makes the PDFs in papers/: each practice exam, its answer key, and the tutor guides.

    python3 tools/make_papers.py                     all of them, into papers/
    python3 tools/make_papers.py --own FILE OUT      a version kept somewhere else, into OUT

It opens the game in a browser and prints what js/mockprint.js makes, so the PDFs always match the game. Run it after any change to the questions or the lessons.
Needs: pip install playwright pypdf, then playwright install chromium"""
import functools, http.server, json, os, pathlib, sys, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
NAMES = {'m1': 'midterm-1', 'm2': 'midterm-2', 'f': 'final'}

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def main():
    own = json.load(open(sys.argv[2])) if sys.argv[1:2] == ['--own'] else None
    out = pathlib.Path(sys.argv[3]) if own else ROOT / 'papers'; out.mkdir(parents=True, exist_ok=True)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 816, 'height': 1056}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); pg.wait_for_timeout(600)
        pg.evaluate("()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
        def make(name, js, arg, title, foot):
            pg.evaluate(js, arg); pg.evaluate('t=>{document.title=t}', title)
            pg.pdf(path=str(out / name), format='Letter', margin={'top': '1.3cm', 'bottom': '1.7cm', 'left': '1.7cm', 'right': '1.7cm'}, display_header_footer=True, header_template='<span></span>', print_background=True, tagged=True,
                   footer_template=f'<div style="width:100%;margin:0 1.7cm;font:8.5pt Arial,Helvetica,sans-serif;color:#333;display:flex;justify-content:space-between"><span>{foot}</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>')
            print(name, os.path.getsize(out / name) // 1024, 'KB')
        PUT = "([id,f,P,key])=>{document.getElementById('printout').innerHTML=MOCKPRINT.paper(MOCKQ.build(id,f,P||undefined),key)}"
        for e, n in NAMES.items():
            title = n.replace('-', ' ').capitalize()
            for f in (['t'] if own else 'abc'):
                v = 'Taylor’s Version' if own else f'Version {f.upper()}'; file = f'{n}-taylors-version' if own else f'{n}-version-{f}'
                for key in (False, True):
                    make(f'{file}{"-answer-key" if key else ""}.pdf', PUT, [e, f, own[e] if own else None, key], f'{title}, {v}{", answer key" if key else ""}', f'{title}, {v}{", answer key" if key else ""}')
            if not own: make(f'{n}-tutor-guide.pdf', "id=>{document.getElementById('printout').innerHTML=MOCKPRINT.guide(id)}", e, f'Tutor guide, {title}', 'Dr. Slug’s Chemistry, slugchemistry.com')
        b.close()
    if errs: sys.exit('Page errors: ' + '; '.join(errs[:3]))

main()
