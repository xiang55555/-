"""Exercise both the source tree and the standalone build with intercepted AI calls."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import json
import os
import shutil
import sys
import threading
from playwright.sync_api import sync_playwright

server = ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as a:
    browser = a.chromium.launch(executable_path=shutil.which('chromium'))
    p = browser.new_page(viewport={'width': 1440, 'height': 900})
    p.set_default_timeout(10000)
    errors, requests = [], []
    p.on('pageerror', lambda e: errors.append(str(e)))

    def capture(name):
        if os.getenv("PREVIEWS"):
            p.wait_for_timeout(250)
            p.screenshot(path=str(Path(os.environ["PREVIEWS"]) / (name+'.png')))

    def reply(r):
        data = json.loads(r.request.post_data_json['messages'][1]['content'])
        requests.append(data)
        if len(requests) == 2:
            return r.fulfill(json={'choices': [{'message': {'content': 'bad json'}}]})
        if len(requests) == 3:
            return r.fulfill(status=429, body='busy')
        turn = data['下一轮']
        ids = [*turn['必选编号']]
        if turn['数量'] == 6:
            ids += [0, 6, 1, 4, 2][:6-len(ids)]
        names = [turn['候选'][i][3] for i in ids]
        if len(ids) == 2:
            names = ['稳住心神','灵气散开']
        if '本次行动' in data:
            story = '你' + data['本次行动'] + '，再低头时，发现袖口沾着几粒金色的沙子。风从身后吹来，把沙子吹成了一条细线。'
        else:
            story = '你刚踏上石阶，身后的小船就消失了。一个提着竹篮的孩子拦住你，指着前方岔路说：“昨晚我爹就是从这里走丢的。”'
        plan = [[i, names[j], [4, 5, 2, 3, 1, 3][j]] for j, i in enumerate(ids)]
        content = json.dumps(dict(story=story, wheel=plan), ensure_ascii=False)
        r.fulfill(json={'choices': [{'message': {'content': content}}]})

    p.route('https://api.openai.com/**', reply)
    p.goto('http://127.0.0.1:' + str(server.server_port) + '/' + (sys.argv[1] if len(sys.argv) > 1 else 'index.html'))
    p.evaluate('document.fonts.ready')
    capture('title02')
    p.click('#book')
    assert '第二人称' in p.locator('#body').inner_text()
    p.click('#close')
    p.click('#start')
    p.fill('#secret', 'test-example')
    p.click('.primary')
    p.wait_for_selector('#game')
    assert p.locator('#time').text_content() == '第 1 日 · 清晨'
    assert p.locator('.glyph').count() == 6
    assert p.locator('#intent,[data-pick],.choices').count() == 0
    capture('board02')
    p.click('#leads')
    assert '还没记下' in p.locator('#body').text_content()
    p.click('#close')
    p.click('#bag')
    p.click('[data-item="凝神散"]')
    p.click('#close')
    p.click('#wheel')
    p.wait_for_timeout(350)
    r = p.locator('#wheel').bounding_box()
    x, y = (r['x'] + r['width'] / 2, r['y'] + r['height'] / 2)
    p.mouse.move(x, y - 140)
    p.mouse.down()
    p.mouse.move(x + 140, y, steps=12)
    p.mouse.up()
    assert p.locator('#disc').get_attribute('transform') != 'rotate(0)'
    p.wait_for_selector('#retry')
    assert p.evaluate('state.roll!==null && state.turn===0 && state.bag.凝神散===1')
    awarded = p.evaluate('state.plan[state.roll].reward.凝神散 || 0')
    p.click('#retry')
    p.wait_for_function("document.getElementById('narrative').textContent.includes('429')")
    p.click('#retry')
    p.wait_for_function('state.turn===1')
    assert requests[1]==requests[2]==requests[3]
    assert p.evaluate('state.buffs.凝神散===3 && state.roll===null')
    assert p.evaluate('state.bag.凝神散') == awarded
    assert '凝神散 · 3' in p.locator('#tags').inner_text()
    assert 'test-example' not in p.evaluate('JSON.stringify(localStorage)')
    p.reload()
    p.click('#continue')
    p.fill('#secret', 'test-example')
    p.click('.primary')
    p.wait_for_selector('#game')
    assert p.evaluate('state.turn===1')
    p.set_viewport_size({'width': 1280, 'height': 720})
    assert p.locator('#time').text_content() == '第 1 日 · 上午'
    for selector in ['#time','#odds','#history','#leads','#stats button','#tags button']:
        p.click(selector)
        p.click('#close')
    # Simulate a near-breakthrough save and guarantee the next two stops for UI coverage.
    p.evaluate("""() => {
      state.stage=1; state.xp=50;
      state.plan=G.offers(state).map((o,i)=>({...o,label:i?'气息不稳':'收拢灵气',weight:1}));
      paint();
    }""")
    assert p.locator('#hub').text_content() == '破境'
    capture('challenge02')
    p.evaluate("state.roll=0; resolveTurn()")
    p.wait_for_function("state.turn===2")
    assert p.locator('#hub').text_content() == '渡劫'
    assert p.locator('.glyph').count()==2
    p.evaluate("state.roll=0; resolveTurn()")
    p.wait_for_function("state.turn===3")
    assert p.evaluate('state.trial===null && state.stage===2')
    p.evaluate('''() => {
      state.stage=4;state.trial='雷劫'
      state.plan=G.offers(state).map((o,i)=>({...o,label:i?'躲闪不及':'扛住天雷',weight:1}))
      state.roll=0;return resolveTurn()
    }''')
    assert p.locator('#hub').text_content()=='终章'
    assert p.evaluate('state.end')=='飞升上界'
    p.click('#finish')
    assert p.locator('#home').is_visible()
    print('Browser errors', errors, 'requests', len(requests))
    assert not errors
    browser.close()
