"""Run with uv run --with playwright test/browser.py on Windows with Edge."""
from playwright.sync_api import sync_playwright
import subprocess, os

server = subprocess.Popen(['node','server.mjs'],env=dict(os.environ,AGENT_VAULT_PORT='14317'))
try:
 with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge')
    page=b.new_page(reduced_motion='reduce')
    page.set_default_timeout(3500)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('dialog',lambda d:d.accept())
    page.add_init_script("""window.reads=0;
      const orig=File.prototype.text;
      File.prototype.text=function(){reads++;return orig.call(this)};
      window.showDirectoryPicker=async()=> (await navigator.storage.getDirectory()).getDirectoryHandle('sandbox',{create:true});
    """)
    page.goto('http://127.0.0.1:14317')
    click=lambda id:page.locator('#'+id).click()
    fixture=dict(name='opencode.json',mimeType='application/json',buffer=b'{"messages":[{"role":"user","content":"synthetic"}]}')
    page.set_input_files('#importFiles',fixture)
    click('selectAll')
    assert page.evaluate('reads')==0
    click('approveImport')
    page.wait_for_selector('#chatList button')
    page.locator('#chatList button').first.click()
    page.set_input_files('#importFiles',fixture)
    click('selectAll')
    click('approveImport')
    page.wait_for_selector('#report:text("Yinelenen")')
    assert page.inner_text('#chatCount')=='1'
    click('heroToggle')
    page.fill('#task','CSS bug')
    page.locator('#team > summary').click()
    click('reviewJob')
    click('testJob')
    click('runTeam')
    page.wait_for_function("() => document.querySelector('#results').textContent.split('geçti').length===3")
    page.evaluate("()=>{document.querySelector('#runTeam').click(); document.querySelector('#stopTeam').click()}")
    assert 'İptal' in page.inner_text('#results')
    click('installSkills')
    page.wait_for_function("() => document.querySelector('#status').textContent.includes('Profil yazıldı')")
    assert page.evaluate("""async()=> (await (await (await showDirectoryPicker()).getFileHandle('AGENTS.md')).getFile()).text()""").find('hero-design')>=0
    click('pickVault')
    click('saveToVault')
    page.wait_for_function("() => document.querySelector('#status').textContent.includes('yeni not')")
    assert page.evaluate("""async()=>{for await(const f of (await (await showDirectoryPicker()).getDirectoryHandle('Agent Vault')).values())return (await f.getFile()).text()}""").find('synthetic')>=0
    page.reload()
    assert page.get_attribute('#heroToggle','aria-pressed')=='true'
    click('heroToggle')
    page.wait_for_function("() => document.querySelector('#undoProfile').disabled")
    assert page.evaluate("async()=>!(await Array.fromAsync((await showDirectoryPicker()).keys())).includes('AGENTS.md')")
    sha='a'*40
    def github(route):
        url=route.request.url
        if 'raw.githubusercontent' in url:
            route.fulfill(body='---\nname: example\ndescription: Sample\n---\n'+sha,headers={'access-control-allow-origin':'*'})
        elif 'commits/HEAD' in url:
            route.fulfill(json={'sha':sha,'commit':{'tree':{'sha':sha}}},headers={'access-control-allow-origin':'*'})
        else:
            route.fulfill(json={'tree':[{'path':'example/SKILL.md','type':'blob'},{'path':'LICENSE','type':'blob'}]},headers={'access-control-allow-origin':'*'})
    page.route('https://api.github.com/**',github)
    page.route('https://raw.githubusercontent.com/**',github)
    page.fill('#skillUrl','https://skills.sh/demo/repo/example')
    for sha in ['a'*40,'b'*40]:
        click('fetchSkill')
        click('keepSkill')
        click('applySkill')
        page.wait_for_function("() => document.querySelector('#status').textContent.includes('SKILL.md eklendi')")
        click('removeSkill')
        page.wait_for_function("() => document.querySelector('#status').textContent.includes('Sürüm kaldırıldı')")
    page.locator('#skillList button').first.click()
    click('applySkill')
    page.wait_for_function("() => document.querySelector('#status').textContent.includes('SKILL.md eklendi')")
    assert page.inner_text('#skillPreview').endswith('a'*40)
    page.evaluate("()=>{window.showDirectoryPicker=async()=>{throw new DOMException('denied','NotAllowedError')}}")
    click('pickVault')
    assert 'İzin reddedildi' in page.inner_text('#status')
    page.reload()
    page.keyboard.press('Tab')
    assert page.evaluate("document.activeElement.matches('.brand')")
    assert page.evaluate("getComputedStyle(document.documentElement).scrollBehavior")=='auto'
    for width in [1280,720,375,320]:
        page.set_viewport_size(dict(width=width,height=900))
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        if os.getenv('AV_SHOTS'):
            page.screenshot(path=os.path.join(os.environ['TEMP'],f'av-{width}.png'))
    print('PASS',errors)
    assert not errors
    b.close()
finally:
 server.terminate()

