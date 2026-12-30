"""Run against a built dashboard with Playwright and Chromium installed."""
import json
import os
from pathlib import Path
from subprocess import Popen
from time import sleep
from urllib.request import urlopen
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:4179'
env = dict(os.environ, GAPFINDER_PORT='4179', GEMINI_API_KEY='', TAVILY_API_KEY='')
server = Popen(['node', 'dist/web.js'], env=env)
try:
    for _ in range(80):
        if server.poll() is not None:
            raise RuntimeError('Server exited')
        try:
            with urlopen(base + '/api/status', timeout=1) as res:
                assert not json.load(res)['ready']
            break
        except OSError:
            sleep(.25)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), headless=True)
        page = browser.new_page(viewport={'width': 1240, 'height': 850})
        page.set_default_timeout(10000)
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.goto(base, wait_until='networkidle')
        if os.getenv('SCREEN_DIR'):
            page.screenshot(path=str(Path(os.environ['SCREEN_DIR'])/'home.png'))
        page.get_by_text('Try sample report').click()
        page.get_by_text('Save project', exact=True).click()
        page.get_by_text('Unsave', exact=True).wait_for()
        page.reload(wait_until='networkidle')
        page.get_by_text('Saved', exact=True).click()
        page.locator('.entries button').click()
        page.locator('article').get_by_text('Interview practice on slow connections').wait_for()
        assert page.locator('article blockquote').count() == 2
        with page.expect_download() as exported:
            page.get_by_text('JSON', exact=True).click()
        entry = json.loads(exported.value.path().read_text())
        data = entry['result']
        assert data['mode'] == 'demo' and data['innovationScores']['overallScore'] == 72
        assert len(page.pdf(format='A4')) > 5000
        if os.getenv('SCREEN_DIR'):
            page.screenshot(path=str(Path(os.environ['SCREEN_DIR'])/'report.png'))
        page.set_viewport_size({'width': 380, 'height': 800})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.get_by_text('Run again').click()
        page.locator('.entries button').nth(1).wait_for()
        page.on('dialog', lambda d: d.accept())
        page.get_by_label('Delete report').click()
        assert page.locator('.entries button').count() == 1
        print('History, save, export, print, mobile width, rerun and delete passed')
        page.set_viewport_size({'width': 850, 'height': 800})
        for route, payload, expected in [
            ('idea-summary', data['ideaAnalysis'], 'Education'),
            ('competitor-list', {'competitors':data['competitors']}, 'LoopDesk'),
            ('competitor-profile', {'profiles':data['profiles']}, 'LoopDesk'),
            ('competitor-comparison', data['comparison'], 'LoopDesk'),
            ('pipeline-progress', data, 'DEMO'),
            ('pipeline-progress', data['marketGaps'], 'Record first'),
            ('pipeline-progress', data['innovationScores'], 'Innovation score'),
            ('pipeline-progress', data['report'], data['report']['title'])
        ]:
            page.goto(base + '/' + route, wait_until='networkidle')
            page.evaluate("""value => window.postMessage({type:'NITRO_INJECT_OPENAI',
                data:{toolOutput:{structuredContent:value},theme:'light',maxHeight:900}}, '*')""", payload)
            page.get_by_text(expected).first.wait_for()
            print(route, 'passed')
        assert not errors, errors
        browser.close()
finally:
    server.terminate()
    server.wait(timeout=10)
