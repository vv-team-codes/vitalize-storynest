# Runs tests/e2e/render.html in headless Chrome and saves the film.
import base64, json, subprocess, sys, time, os
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
out_dir = sys.argv[1] if len(sys.argv) > 1 else '/tmp/e2e'
os.makedirs(out_dir, exist_ok=True)
srv = subprocess.Popen(['npx', 'vite', '--port', '5199', '--strictPort'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(4)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        for q in ['lang=en&ratio=16:9', 'lang=ta&ratio=9:16']:
            pg = b.new_page()
            pg.on('console', lambda m: print('console:', m.text) if m.type == 'error' else None)
            pg.goto(f'http://localhost:5199/tests/e2e/render.html?{q}')
            pg.wait_for_function('window.__done', timeout=120000)
            d = pg.evaluate('window.__done')
            print(pg.inner_text('#log'))
            if 'error' in d: print('ERROR', d['error']); sys.exit(1)
            tag = q.split('&')[0].split('=')[1]
            path = f"{out_dir}/film_{tag}.{d['ext']}"
            open(path, 'wb').write(base64.b64decode(d['b64']))
            open(f"{out_dir}/film_{tag}.srt", 'w').write(d['srt'])
            json.dump({k: v for k, v in d.items() if k != 'b64'}, open(f"{out_dir}/film_{tag}.json", 'w'), indent=1)
            print('saved', path)
        b.close()
finally:
    srv.terminate()
