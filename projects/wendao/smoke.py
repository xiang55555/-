"""Browser smoke test with simulated AI, including malformed output and rate limiting."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading
server = ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever, daemon=True).start()
import json, sys, shutil
from playwright.sync_api import sync_playwright
with sync_playwright() as a:
    b = a.chromium.launch(executable_path=shutil.which('chromium'))
    p = b.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    reqs = []

    def reply(r):
        reqs.append(json.loads(r.request.post_data_json['messages'][1]['content']))
        if len(reqs) == 2:
            r.fulfill(json={'choices': [{'message': {'content': 'bad json'}}]})
        elif '事件' in reqs[-1]:
            acts = json.dumps({'events': [{'scene': '一枚碎玉在你脚边轻轻震动。远处的灯火逐一熄灭，风中传来熟悉的声音。', 'actions': [{'label': '拾起碎玉问路', 'pick': 1}, {'label': '借风循声追去', 'pick': 0}]} for e in reqs[-1]['事件']]}, ensure_ascii=False)
            r.fulfill(json={'choices': [{'message': {'content': acts}}]})
        elif len(reqs) == 4:
            r.fulfill(status=429, body='busy')
        else:
            r.fulfill(json={'choices': [{'message': {'content': '你踩着石阶拾级而上，山风卷走了最后一丝雾气。远处有个挑灯的老人，正对着你轻轻招手。'}}]})
    p.route('https://api.openai.com/**', reply)
    p.goto('http://127.0.0.1:' + str(server.server_port) + '/' + (sys.argv[1] if len(sys.argv) > 1 else 'index.html'))
    p.evaluate('document.fonts.ready')
    p.click('#start')
    p.fill('#secret', 'test-example')
    p.click('.primary')
    p.wait_for_selector('#game')
    assert p.locator('#time').text_content() == '第 1 日 · 清晨'
    p.click('#leads')
    assert '纸页尚空' in p.locator('#body').text_content()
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
    p.wait_for_selector('#replan')
    assert p.evaluate('state.roll!==null && state.turn===0')
    p.click('#replan')
    p.wait_for_selector('#intent')
    assert p.locator('[data-pick="0"]').text_content().startswith('拾起碎玉问路')
    p.click('#odds')
    p.click('#close')
    p.fill('#intent', '在林间高歌')
    p.click('[data-pick="0"]')
    p.wait_for_selector('#err:not(:empty)')
    assert p.evaluate('state.turn===0 && state.bag.凝神散===1 && state.roll!==null')
    p.click('[data-pick="0"]')
    p.wait_for_selector('#decide .token')
    assert reqs[1] == reqs[2] and reqs[3] == reqs[4] and (reqs[4]['意图'] == '在林间高歌') and (reqs[4]['本次用'] == '凝神散') and (reqs[4]['选择'] == '拾起碎玉问路')
    assert p.evaluate('state.turn===1 && state.bag.凝神散===0 && state.roll===null')
    assert 'test-example' not in p.evaluate('JSON.stringify(localStorage)')
    p.reload()
    p.click('#continue')
    p.fill('#secret', 'test-example')
    p.click('.primary')
    p.wait_for_selector('#game')
    assert p.evaluate('state.turn===1')
    p.set_viewport_size({'width': 1280, 'height': 720})
    assert p.locator('#time').text_content() == '第 1 日 · 上午'
    p.click('#time')
    p.click('#close')
    p.click('#history')
    p.click('#close')
    p.click('#leads')
    p.click('#close')
    p.click('#stats button')
    p.click('#close')
    p.click('#tags button')
    p.click('#close')
    print('errors', errors, 'packet count', len(reqs))
    assert not errors
