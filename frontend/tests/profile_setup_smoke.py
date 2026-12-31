"""Actual browser profile/theme/default registry smoke on disposable fixtures."""

import os
from pathlib import Path

def profile_setup_smoke(context, page, origin, owner_id, restore_name=True):
    api=origin+"/portal-api"
    original=context.request.get(api+"/session").json()
    assert original["user"]["id"]==owner_id and original["email_enabled"] is False
    email=original["user"]["email"]
    name=original["user"]["display_name"]
    target="Verified Portal Owner"
    if name==target: target="Updated Portal Owner"
    page.goto(origin+"/profile",wait_until="domcontentloaded")
    page.get_by_role("heading",name="Profile",exact=True).wait_for()
    assert page.get_by_role("region",name="Email address",exact=True).get_by_text(email,exact=True).is_visible()
    assert page.get_by_role("button",name="Upload photo",exact=True).is_disabled()
    assert page.get_by_role("button",name="Change email",exact=True).is_disabled()
    def set_name(next_name):
        page.get_by_label("Display name",exact=True).fill(next_name)
        page.get_by_role("button",name="Save changes",exact=True).click()
        page.get_by_text("Display name updated.",exact=True).wait_for()
        assert context.request.get(api+"/session").json()["user"]["display_name"]==next_name
        assert page.get_by_role("button",name="Account menu for "+next_name,exact=True).count()==1
    set_name(target)
    if restore_name and name is not None: set_name(name)
    else: name=target
    page.goto(origin+"/settings",wait_until="domcontentloaded")
    page.get_by_role("heading",name="Appearance",exact=True).wait_for()
    page.get_by_role("radio",name="Dark",exact=True).check()
    page.wait_for_function("document.documentElement.dataset.theme==='dark'&&document.documentElement.style.colorScheme==='dark'")
    assert page.evaluate("localStorage.getItem('vsph-portal-theme')")=="dark"
    page.reload(wait_until="domcontentloaded")
    page.get_by_role("radio",name="Dark",exact=True).wait_for()
    assert page.get_by_role("radio",name="Dark",exact=True).is_checked()
    assert page.evaluate("document.documentElement.dataset.theme")=="dark"
    # Actual dark placeholder colors, including the admin filter search that
    # would otherwise inherit a low-contrast browser default.
    page.goto(origin+"/admin",wait_until="domcontentloaded")
    search=page.locator('.admin-toolbar-search input')
    search.wait_for()
    assert search.evaluate("e=>getComputedStyle(e,'::placeholder').color")=="rgb(169, 189, 212)"
    if os.environ.get('PORTAL_SCREENSHOTS_DIR'):
        page.screenshot(path=str(Path(os.environ['PORTAL_SCREENSHOTS_DIR'])/'organizations-dark-final.png'),animations='disabled')
    page.goto(origin+"/settings",wait_until="domcontentloaded")
    page.get_by_role("radio",name="Light",exact=True).check()
    assert page.evaluate("document.documentElement.dataset.theme")=="light"
    page.get_by_role("radio",name="System",exact=True).check()
    page.emulate_media(color_scheme="dark")
    page.wait_for_function("document.documentElement.dataset.theme==='dark'")
    page.emulate_media(color_scheme="light")
    page.wait_for_function("document.documentElement.dataset.theme==='light'")
    assert page.evaluate("localStorage.getItem('vsph-portal-theme')") is None
    for key in ("crm","lms"):
        response=context.request.get(api+"/apps/"+key+"/launch-contexts")
        assert response.status==200
        assert response.json()=={"user_id":owner_id,"app_key":key,"mode":"native","contexts":[]}
    snapshot=context.request.get(api+"/manage").json()
    default=next(o for o in snapshot["organizations"] if o["key"]=="vsph")
    assert default["name"]=="VSPH Global" and default["brand_mark"]=="vsph"
    assert not any(item["organization_id"]==default["id"] for item in snapshot["memberships"])
    assert {item["app_key"] for item in snapshot["organization_apps"] if item["organization_id"]==default["id"]}=={"crm","lms"}
    page.goto(origin+"/admin",wait_until="domcontentloaded")
    mark=page.locator('.admin-organization-mark[data-brand-mark=vsph]')
    mark.wait_for()
    assert mark.get_attribute("src")=="/branding/vsph-mark.svg" and mark.get_attribute("aria-hidden")=="true"
    print("PASS actual self-service profile name, local System/Light/Dark persistence and live media, disabled upload/email, native SSO fallback and durable VSPH branding without implicit grants",flush=True)
    return name
