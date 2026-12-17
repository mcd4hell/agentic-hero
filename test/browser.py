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
    click('installSkills')
    page.wait_for_function("() => document.querySelector('#status').textContent.includes('Profil yazıldı')")
    assert page.evaluate("""async()=> (await (await (await showDirectoryPicker()).getFileHandle('AGENTS.md')).getFile()).text()""").find('hero-design')>=0
    click('pickVault')
    click('saveToVault')
    page.wait_for_function("() => document.querySelector('#status').textContent.includes('yeni not')")
    assert page.evaluate("""async()=>{for await(const f of (await (await showDirectoryPicker()).getDirectoryHandle('Agent Vault')).values())return (await f.getFile()).text()}""").find('synthetic')>=0
    click('undoProfile')
    page.wait_for_function("() => document.querySelector('#undoProfile').disabled")
    assert page.evaluate("async()=>!(await Array.fromAsync((await showDirectoryPicker()).keys())).includes('AGENTS.md')")
    page.evaluate("()=>{window.showDirectoryPicker=async()=>{throw new DOMException('denied','NotAllowedError')}}")
    click('pickVault')
    assert 'İzin reddedildi' in page.inner_text('#status')
    print('PASS',errors)
    assert not errors
    b.close()
finally:
 server.terminate()

