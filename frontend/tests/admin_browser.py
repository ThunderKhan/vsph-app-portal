"""Real management UI acceptance against a NEW disposable synthetic MariaDB.
Build frontend/ and backend/ first. Set PORTAL_MODE=local and identical
PORTAL_DATABASE_URL/PORTAL_TEST_DATABASE_URL targeting a disposable loopback
vsph_portal_test_* database. This script migrates and seeds its own synthetic
fixtures, starts local listeners, and generates transient passwords. Never
point it at existing accounts or real data. Optional PORTAL_SCREENSHOTS_DIR
and PLAYWRIGHT_CHROMIUM_EXECUTABLE; all captures exclude credentials.
"""
import os, pathlib, subprocess, time, urllib.request, urllib.parse, secrets, re, tempfile
from playwright.sync_api import sync_playwright
F=pathlib.Path(__file__).resolve().parents[1]
B=F.parent/'backend'
origin='http://127.0.0.1:5173'; api=origin+'/portal-api'
pw=secrets.token_urlsafe(30); new=secrets.token_urlsafe(30)
env={**os.environ,'PORTAL_TEST_PASSWORD':pw}; secret_values=[pw,new]
shots=pathlib.Path(os.environ['PORTAL_SCREENSHOTS_DIR']) if os.environ.get('PORTAL_SCREENSHOTS_DIR') else pathlib.Path(tempfile.mkdtemp(prefix='vsph-synthetic-admin-'))
shots.mkdir(exist_ok=True)
url=urllib.parse.urlsplit(env['PORTAL_DATABASE_URL'])
assert env.get('PORTAL_MODE')=='local' and env.get('PORTAL_PORT','8000')=='8000' and env['PORTAL_DATABASE_URL']==env['PORTAL_TEST_DATABASE_URL'] and url.scheme=='mysql' and url.hostname in ('127.0.0.1','localhost','::1') and re.fullmatch(r'/vsph_portal_test_[a-z0-9_]+',url.path), 'Use only an isolated local disposable DB.'
subprocess.run(['npm','run','migrate'],cwd=B,env=env,check=True,stdout=subprocess.DEVNULL)
subprocess.run(['node','tests/browser-fixtures.js'],cwd=B,env=env,check=True)
with tempfile.TemporaryDirectory() as tmp:
    log=pathlib.Path(tmp)/'api.log'
    with log.open('wb') as file:
        a=subprocess.Popen(['node','src/server.js'],cwd=B,env=env,stdout=file,stderr=file)
        v=subprocess.Popen(['npm','run','preview','--','--host','127.0.0.1','--port','5173','--strictPort'],cwd=F,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        try:
            for url in ('http://127.0.0.1:8000/portal-api/session',origin):
                for _ in range(100):
                    try: urllib.request.urlopen(url,timeout=1).close(); break
                    except Exception: time.sleep(.2)
                else: raise RuntimeError('listener unavailable')
            with sync_playwright() as p:
                b=p.chromium.launch(headless=True, **({'executable_path':os.environ['PLAYWRIGHT_CHROMIUM_EXECUTABLE']} if os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE') else {}))
                def context(**kwargs):
                    c=b.new_context(**kwargs); return c
                owner=context(viewport={'width':1600,'height':1066})
                q=owner.new_page(); q.set_default_timeout(12000)
                errors=[]; console=[]
                q.on('pageerror',lambda e:errors.append(str(e)));q.on('console',lambda m:console.append(m.text))
                def login(c,email,password):
                    current=c.request.get(api+'/session').json()
                    r=c.request.post(api+'/auth/login',headers={'Origin':origin,'X-CSRFToken':current['csrf_token']},data={'email':email,'password':password,'remember_me':False})
                    assert r.status==200
                    return r.json()
                logins=login(owner,'portal-owner@example.invalid',pw)
                def open_page(path,title):
                    q.goto(origin+path,wait_until='domcontentloaded');q.get_by_role('heading',name=title,exact=True).wait_for(); print('PAGE',title,flush=True)
                def dialog():
                    d=q.locator('dialog[open]');d.wait_for();return d
                def submit(d,name):
                    d.get_by_role('button',name=name,exact=True).click();print('CLICK',name,flush=True)
                def snap():
                    r=owner.request.get(api+'/manage');assert r.status==200
                    data=r.json();assert data['user_id']==logins['user']['id'];return data
                def secret_absent(page):
                    for value in secret_values:
                        assert not page.evaluate('s=>[...document.querySelectorAll("input")].some(e=>e.value===s)||document.documentElement.outerHTML.includes(s)||location.href.includes(s)||JSON.stringify(localStorage).includes(s)||JSON.stringify(sessionStorage).includes(s)',value)
                def shot(page,name):
                    secret_absent(page);page.screenshot(path=str(shots/name),full_page=True,animations='disabled')
                def avatar_src(container):
                    avatar=container.locator('img.account-avatar')
                    avatar.wait_for()
                    assert avatar.get_attribute('alt')=='' and avatar.get_attribute('aria-hidden')=='true'
                    src=avatar.get_attribute('src')
                    assert src and src.startswith('data:image/svg+xml')
                    return src
                def mark_signature(container):
                    mark=container.locator('svg.admin-organization-mark')
                    mark.wait_for()
                    assert mark.get_attribute('aria-hidden')=='true' and mark.get_attribute('focusable')=='false'
                    return mark.get_attribute('data-mark-variant'),mark.inner_html()
                open_page('/admin','Organizations')
                nav=q.get_by_role('navigation',name='Main navigation')
                disclosure=nav.get_by_role('button',name='Administration',exact=True)
                assert disclosure.get_attribute('aria-expanded')=='false'
                disclosure.click();assert disclosure.get_attribute('aria-expanded')=='true'
                assert nav.locator('#dashboard-admin-links a').all_text_contents()==['Organizations','Applications','Users']
                assert nav.get_by_role('link',name='Organizations',exact=True).get_attribute('aria-current')=='page'
                assert not q.locator('.admin-tabs').count()
                q.get_by_role('button',name='Add organization',exact=True).click();d=dialog()
                d.get_by_label('Organization key').fill('synthetic-team');d.get_by_label('Organization name').fill('Synthetic Learning Team')
                submit(d,'Add organization');d.wait_for(state='hidden');q.get_by_role('row',name=re.compile('Synthetic Learning Team')).wait_for()
                org=next(x for x in snap()['organizations'] if x['key']=='synthetic-team')
                org_mark=mark_signature(q.get_by_role('row',name=re.compile('Synthetic Learning Team')))
                assert org_mark[0]==str((org['id']-1)%4)
                shot(q,'organizations.png');print('PASS organization',flush=True)
                open_page('/admin/applications','Applications')
                q.get_by_role('button',name='Add app',exact=True).click();d=dialog()
                d.get_by_label('App key').fill('synthetic-reports');print('FIELD app key',flush=True)
                d.get_by_label('App name').fill('Synthetic Reporting');d.get_by_label('Description (optional)').fill('Internal reporting example');d.get_by_label('Portal entry path').fill('//unsafe.invalid/login')
                submit(d,'Add app');d.get_by_text('Use a safe portal path',exact=False).wait_for()
                d.get_by_label('Portal entry path').fill('/synthetic-reports/login');submit(d,'Add app');d.wait_for(state='hidden')
                row=q.get_by_role('row',name=re.compile('Synthetic Reporting'));row.wait_for();assert next(x for x in snap()['apps'] if x['key']=='synthetic-reports')['enabled'] is False
                row.get_by_role('button',name='Enable Synthetic Reporting',exact=True).click();d=dialog();submit(d,'Enable');d.wait_for(state='hidden');row.get_by_text('Active',exact=True).wait_for()
                shot(q,'applications.png');print('PASS app validation + disabled/enable',flush=True)
                q.get_by_role('link',name='For you',exact=True).click();q.get_by_role('region',name='Your apps').get_by_role('button',name='Open Synthetic Reporting').wait_for();print('PASS immediate catalog refresh',flush=True)
                open_page('/admin/users','Users')
                actor=avatar_src(q.locator('.dashboard-avatar-mark'))
                assert avatar_src(q.get_by_role('row',name=re.compile('Portal Owner')))==actor
                assert len({avatar_src(row) for row in q.locator('.admin-table-wrap tbody tr').all()})==4
                q.get_by_role('button',name='Create user',exact=True).click();d=dialog()
                email='synthetic-reader@example.invalid';d.get_by_label('Email',exact=True).fill(email);d.get_by_label('Display name',exact=True).fill('Synthetic Reader')
                submit(d,'Create user');q.get_by_role('dialog',name='User created').wait_for();d=dialog()
                field=d.locator('#temporary-password');assert field.get_attribute('type')=='password'
                temp=field.input_value();assert len(temp)>=15;secret_values.append(temp);d.get_by_role('button',name='Done').click();d.wait_for(state='hidden')
                q.get_by_role('row',name=re.compile('Synthetic Reader')).get_by_text('Password change required').wait_for()
                usr=next(x for x in snap()['users'] if x['email']==email);shot(q,'users.png');print('PASS create pending user + ephemeral secret',flush=True)
                reader_avatar=avatar_src(q.get_by_role('row',name=re.compile('Synthetic Reader')))
                assert reader_avatar!=actor
                open_page('/admin','Organizations')
                q.get_by_role('button',name='Manage Synthetic Learning Team').click()
                details=q.get_by_role('region',name='Synthetic Learning Team organization resources')
                assert mark_signature(details.locator('.admin-detail-heading'))==org_mark
                details.get_by_label('Add a member').select_option(str(usr['id']))
                details.get_by_role('button',name='Add member',exact=True).click();q.get_by_text('Member added.',exact=True).wait_for()
                assert avatar_src(details.locator('.admin-account-identity'))==reader_avatar
                details.get_by_label('Make an app available').select_option('synthetic-reports')
                details.get_by_role('button',name='Add app',exact=True).click();q.get_by_text('App made available. No access granted yet.',exact=True).wait_for()
                open_page('/admin/users','Users')
                q.get_by_role('button',name='Manage access for '+email,exact=True).click()
                q.wait_for_url(origin+'/admin/users/'+str(usr['id']))
                q.get_by_role('region',name='Account access').wait_for()
                assert avatar_src(q.locator('.admin-detail-heading .admin-account-identity'))==reader_avatar
                assert mark_signature(q.locator('.admin-association-list .admin-organization-identity'))==org_mark
                print('PASS stable shared decorative identity marks across table, detail, roster and membership',flush=True)
                q.get_by_text('No organization-scoped app grants.',exact=True).wait_for()
                q.get_by_label('Organization and app').select_option(str(org['id'])+':synthetic-reports')
                q.get_by_role('button',name='Grant app access',exact=True).click();q.get_by_text('Organization app access granted.',exact=True).wait_for()
                q.get_by_role('button',name='Revoke Synthetic Reporting through Synthetic Learning Team').wait_for()
                shot(q,'access.png');print('PASS actual explicit scoped grant',flush=True)
                # Direct SPA back/forward route transitions must not carry
                # an unsaved association selection to a different account.
                zero=next(x for x in snap()['users'] if x['email']=='portal-zero@example.invalid')
                q.get_by_label('App',exact=True).select_option('crm')
                assert q.get_by_label('App',exact=True).input_value()=='crm'
                q.evaluate("path=>{history.pushState(null,'',path);window.dispatchEvent(new PopStateEvent('popstate'))}",'/admin/users/'+str(zero['id']))
                q.get_by_role('heading',name=zero['email'],exact=True).wait_for()
                assert q.get_by_label('App',exact=True).input_value()==''
                assert q.get_by_text('No organization-scoped app grants.',exact=True).count()==1
                q.evaluate("history.back()")
                q.get_by_role('heading',name='Synthetic Reader',exact=True).wait_for()
                assert q.get_by_label('App',exact=True).input_value()==''
                q.get_by_role('button',name='Revoke Synthetic Reporting through Synthetic Learning Team').wait_for()
                print('PASS direct A→B→A user route resets unsaved selections and preserves actual grants',flush=True)
                # Separate account and route guard; no admin or launcher requests before activation.
                user=context(viewport={'width':390,'height':844},has_touch=True);u=user.new_page();u.set_default_timeout(12000)
                pending=login(user,email,temp);assert pending['user']['must_change_password']
                u.goto(origin+'/admin/users',wait_until='domcontentloaded');u.wait_for_url(origin+'/change-password');u.get_by_role('heading',name='Change your password').wait_for()
                assert user.request.get(api+'/apps').status==403 and user.request.get(api+'/manage').status==403
                shot(u,'forced-change.png')
                def change(current,password):
                    u.get_by_label('Current password',exact=True).fill(current)
                    u.get_by_label('New password',exact=True).fill(password)
                    u.get_by_label('Confirm new password',exact=True).fill(password)
                    u.get_by_role('button',name='Change password',exact=True).click()
                change(temp,'weak');u.get_by_text('Use 15–1,024 characters with at least 8 different characters.',exact=True).wait_for()
                change('wrong-synthetic-current',new);u.get_by_text('That current password is incorrect. Try again.',exact=True).wait_for()
                change(temp,new);u.wait_for_url(origin+'/login');u.get_by_text('Password changed. Sign in with your new password.',exact=True).wait_for();secret_absent(u)
                # Fresh login in visible UI; old password denied then real new one accepted.
                u.get_by_label('Email',exact=True).fill(email);u.get_by_label('Password',exact=True).fill(temp);u.get_by_role('button',name='Sign in',exact=True).click();u.get_by_text('Email or password is incorrect. Try again.',exact=True).wait_for()
                u.get_by_label('Password',exact=True).fill(new);u.get_by_role('button',name='Sign in',exact=True).click();u.wait_for_url(origin+'/dashboard')
                u.get_by_role('region',name='Your apps').get_by_role('button',name='Open Synthetic Reporting').wait_for()
                assert u.get_by_role('region',name='Your apps').get_by_role('button').count()==1
                u.goto(origin+'/admin/users/'+str(usr['id']),wait_until='domcontentloaded');u.wait_for_url(origin+'/dashboard');assert not u.get_by_role('button',name='Administration').count()
                u.goto(origin+'/admin/access',wait_until='domcontentloaded');u.wait_for_url(origin+'/dashboard')
                print('PASS actual force-change, invalid old credentials, valid new login, normal admin denial',flush=True)
                # Revoke/disable: explicit grant direct path plus server-side user session check.
                open_page('/admin/users','Users')
                q.get_by_role('button',name='Manage access for '+email,exact=True).click()
                q.wait_for_url(origin+'/admin/users/'+str(usr['id']))
                q.get_by_role('region',name='Account access').wait_for()
                q.get_by_role('button',name='Revoke Synthetic Reporting through Synthetic Learning Team').click()
                d=dialog();submit(d,'Revoke grant');d.wait_for(state='hidden');q.get_by_text('No organization-scoped app grants.',exact=True).wait_for()
                u.reload(wait_until='domcontentloaded');u.get_by_text('No apps are available to this account.',exact=False).wait_for()
                q.get_by_label('App',exact=True).select_option('synthetic-reports');q.get_by_role('button',name='Grant direct access',exact=True).click();q.get_by_text('Direct access granted.',exact=True).wait_for()
                u.reload(wait_until='domcontentloaded');u.get_by_role('region',name='Your apps').get_by_role('button',name='Open Synthetic Reporting').wait_for()
                open_page('/admin/applications','Applications');q.get_by_role('button',name='Disable Synthetic Reporting').click();d=dialog();submit(d,'Disable');d.wait_for(state='hidden');q.get_by_role('row',name=re.compile('Synthetic Reporting')).get_by_text('Disabled',exact=True).wait_for()
                u.reload(wait_until='domcontentloaded');u.get_by_text('No apps are available to this account.',exact=False).wait_for()
                print('PASS revoke, direct grant, and disable affect actual launcher',flush=True)
                # Existing user or reserved admin cannot access management; mobile focus and no overflow.
                mobile=context(viewport={'width':320,'height':740},has_touch=True,reduced_motion='reduce')
                login(mobile,'portal-owner@example.invalid',pw);m=mobile.new_page();m.set_default_timeout(12000)
                m.goto(origin+'/admin',wait_until='domcontentloaded');m.get_by_role('heading',name='Organizations',exact=True).wait_for();assert m.evaluate('document.documentElement.scrollWidth<=innerWidth')
                m.get_by_role('button',name='Add organization').click();m.locator('dialog[open]').wait_for();m.keyboard.press('Escape');m.locator('dialog[open]').wait_for(state='hidden')
                m.goto(origin+'/admin/users/'+str(usr['id']),wait_until='domcontentloaded');m.get_by_role('region',name='Account access').wait_for();assert m.evaluate('document.documentElement.scrollWidth<=innerWidth');shot(m,'mobile-access.png')
                assert not errors, 'Browser errors detected';file.flush();assert all(s not in log.read_text(errors='replace') and all(s not in line for line in console) for s in secret_values)
                print('PASS mobile layout and native dialog, no credential logs',flush=True)
                b.close()
        finally:
            for proc in (v,a):
                proc.terminate()
                try:proc.wait(timeout=10)
                except subprocess.TimeoutExpired:proc.kill();proc.wait()
