"""Hosted Docker acceptance. NEVER run against an existing portal database."""
if not __debug__:
    raise SystemExit("This verification requires Python assertions; run without -O or PYTHONOPTIMIZE.")

import json
import http.client
import os
import pathlib
import secrets
import subprocess
import sys
import time
import urllib.error
import urllib.request
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "frontend" / "tests"))
from audit_smoke import audit_browser_smoke
from profile_setup_smoke import profile_setup_smoke
from admin_bulk_smoke import admin_bulk_smoke

ORIGIN = "http://localhost:5173"
API = ORIGIN + "/portal-api"
OWNER = "compose-owner@example.test"
CHANGED = "compose-second@example.test"
ORG = "Compose Smoke Organization"
PADDING_MARKER = "vsph-local-cookie-fixture-"



def compose(*args, env=None, capture=False):
    return subprocess.run(["docker", "compose", *args], cwd=ROOT, env=env,
                          text=True, check=True, stdout=subprocess.PIPE if capture else None).stdout


def read_fixture():
    if os.environ.get("GITHUB_ACTIONS") != "true" or os.environ.get("PORTAL_COMPOSE_SMOKE_DISPOSABLE") != "1":
        raise RuntimeError("Compose acceptance is restricted to the ephemeral hosted test runner.")
    fields = {}
    for line in (ROOT / ".env").read_text(encoding="utf-8").splitlines():
        key, sep, value = line.partition("=")
        if sep:
            fields[key] = value[1:-1] if value.startswith("'") and value.endswith("'") else value
    if fields.get("PORTAL_BOOTSTRAP_EMAIL") != OWNER:
        raise RuntimeError("Synthetic fixture email required.")
    password = fields["PORTAL_BOOTSTRAP_PASSWORD"]
    if len(password) < 15:
        raise RuntimeError("Synthetic password not configured.")
    return password


def wait_ready():
    for _ in range(120):
        try:
            with urllib.request.urlopen(API + "/session", timeout=2) as response:
                payload = json.load(response)
                api_ready = response.status == 200 and payload.get("authenticated") is False
            if api_ready:
                with urllib.request.urlopen("http://127.0.0.1:5173/login", timeout=2) as response:
                    if response.status == 200:
                        return
        except (OSError, urllib.error.URLError, http.client.HTTPException, ValueError):
            # A recreated frontend can briefly accept TCP before nginx serves
            # requests. Retry reset/refused/timeout/HTTP failures until ready;
            # never skip the actual browser and persistence assertions.
            pass
        time.sleep(1)
    raise RuntimeError("Compose API/frontend not ready through the local frontend.")


def assert_private_ports():
    for service in ("db", "backend", "frontend"):
        ident = compose("ps", "-q", service, capture=True).strip()
        assert ident, f"{service} is not running"
        output = subprocess.check_output(["docker", "inspect", "--format",
                                          "{{json .NetworkSettings.Ports}}", ident], text=True)
        ports = json.loads(output)
        mapped = [mapping for values in ports.values() if values for mapping in values]
        if service == "frontend":
            assert mapped == [{"HostIp":"127.0.0.1","HostPort":"5173"}], "Frontend port not loopback-only"
        else:
            assert not mapped, f"{service} unexpectedly publishes a host port"


def padding_cookies(count, size):
    value = (PADDING_MARKER * (size // len(PADDING_MARKER) + 1))[:size]
    return [{"name": f"compose_padding_{index}", "value": value, "url": ORIGIN + "/"} for index in range(count)]


def cookie_header(cookies):
    return "; ".join(item["name"] + "=" + item["value"] for item in cookies)


def test_header_limits():
    medium = cookie_header(padding_cookies(4, 3500))
    near = cookie_header(padding_cookies(9, 3450))
    over = cookie_header(padding_cookies(10, 3500))
    assert 8 * 1024 < len(medium) < 16 * 1024
    assert 28 * 1024 < len(near) < 32 * 1024
    assert len(over) > 32 * 1024
    for header in (medium, near):
        with urllib.request.urlopen(urllib.request.Request(ORIGIN + "/login", headers={"Cookie": header}), timeout=5) as response:
            assert response.status == 200
            assert response.headers["X-Frame-Options"] == "DENY"
            assert response.headers["Referrer-Policy"] == "no-referrer"
            assert response.headers["X-Content-Type-Options"] == "nosniff"
        with urllib.request.urlopen(urllib.request.Request(API + "/session", headers={"Cookie": header}), timeout=5) as response:
            assert response.status == 200 and json.load(response)["authenticated"] is False
    for path in (ORIGIN + "/login", API + "/session"):
        try:
            urllib.request.urlopen(urllib.request.Request(path, headers={"Cookie": over}), timeout=5).close()
            raise AssertionError("Over-limit Cookie header accepted")
        except urllib.error.HTTPError as error:
            assert error.code == 400
            error.close()
    print("PASS bounded localhost header allowance: 14 KiB and 30 KiB document/API requests accepted; >32 KiB rejected", flush=True)


def install_browser_padding(context):
    context.add_cookies(padding_cookies(8, 3700))
    stored = [item for item in context.cookies(ORIGIN + "/login") if item["name"].startswith("compose_padding_")]
    assert len(stored) == 8
    assert 28 * 1024 < len(cookie_header(stored)) < 32 * 1024


def login(page, email, password):
    page.goto(ORIGIN + "/login", wait_until="domcontentloaded")
    page.get_by_role("heading", name="Sign in to VSPH").wait_for()
    page.get_by_label("Email", exact=True).fill(email)
    page.get_by_label("Password", exact=True).fill(password)
    page.get_by_role("button", name="Sign in", exact=True).click()
    page.wait_for_url(ORIGIN + "/dashboard")
    page.get_by_role("region", name="Your apps").get_by_role("button", name="Open VSPH CRM").wait_for()


def snapshot(context):
    response = context.request.get(API + "/manage")
    assert response.status == 200
    return response.json()


def main():
    password = read_fixture()
    second = secrets.token_urlsafe(36)
    wait_ready()
    assert_private_ports()
    test_header_limits()
    # Origin and Host restrictions survive the real nginx -> Express proxy.
    bad = urllib.request.Request(API + "/session", headers={"Host":"untrusted.example"})
    try:
        urllib.request.urlopen(bad, timeout=5).close()
        raise AssertionError("Proxy accepted an untrusted Host")
    except urllib.error.HTTPError as error:
        assert error.code == 403
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width":1440,"height":900})
        install_browser_padding(context)
        page = context.new_page()
        page.set_default_timeout(15000)
        errors, external = [], []
        page.on("pageerror", lambda _error: errors.append(True))
        page.on("request", lambda request: external.append(True) if not request.url.startswith((ORIGIN + "/", "blob:" + ORIGIN + "/", "data:")) else None)
        login(page, OWNER, password)
        first = snapshot(context)
        assert len(first["users"]) == 1 and first["users"][0]["role"] == "superadmin"
        owner_id = first["users"][0]["id"]
        assert first["user_id"] == owner_id
        session = context.request.get(API + "/session").json()
        token = session["csrf_token"]
        rejected = context.request.post(API + "/auth/logout", headers={"Origin":"https://untrusted.example","X-CSRFToken":token})
        assert rejected.status == 403
        csrf_rejected = context.request.post(API + "/auth/logout", headers={"Origin":ORIGIN,"X-CSRFToken":"invalid"})
        assert csrf_rejected.status == 403
        cookie = next(item for item in context.cookies() if item["name"] == "local-vsph-portal-session")
        assert cookie["httpOnly"] and cookie["sameSite"] == "Strict" and cookie["path"] == "/portal-api/"
        # Passing Cookie unchanged must preserve the backend's rejection of
        # duplicate auth cookie names rather than accidentally selecting one.
        pair = cookie["name"] + "=" + cookie["value"]
        duplicate = cookie_header(padding_cookies(8, 3700)) + "; " + pair + "; " + pair
        with urllib.request.urlopen(urllib.request.Request(API + "/session", headers={"Cookie":duplicate}), timeout=5) as response:
            assert response.status == 200 and json.load(response)["authenticated"] is False
        assert snapshot(context)["user_id"] == owner_id
        profile_name = profile_setup_smoke(context, page, ORIGIN, owner_id, restore_name=False)
        # Legacy Access bookmark canonically becomes Users; a collapsed rail
        # opens the disclosure and only its three real navigation destinations.
        page.goto(ORIGIN + "/admin/access", wait_until="domcontentloaded")
        page.wait_for_url(ORIGIN + "/admin/users")
        page.get_by_role("heading", name="Users", exact=True).wait_for()
        nav = page.get_by_role("navigation", name="Main navigation")
        disclosure = nav.get_by_role("button", name="Administration", exact=True)
        assert disclosure.get_attribute("aria-expanded") == "false"
        disclosure.click()
        assert disclosure.get_attribute("aria-expanded") == "true"
        assert nav.locator("#dashboard-admin-links a").all_text_contents() == ["Organizations", "Applications", "Users"]
        assert nav.get_by_role("link", name="Users", exact=True).get_attribute("aria-current") == "page"
        assert not page.locator(".admin-tabs").count()
        def avatar_src(container):
            avatar = container.locator("img.account-avatar")
            avatar.wait_for()
            assert avatar.get_attribute("aria-hidden") == "true" and avatar.get_attribute("alt") == ""
            src = avatar.get_attribute("src")
            assert src and src.startswith("data:image/svg+xml")
            return src
        owner_avatar = avatar_src(page.locator(".dashboard-avatar-mark"))
        assert avatar_src(page.get_by_role("row", name=OWNER, exact=False)) == owner_avatar
        nav.get_by_role("link", name="Organizations", exact=True).click()
        page.wait_for_url(ORIGIN + "/admin")
        page.get_by_role("heading", name="Organizations", exact=True).wait_for()
        page.get_by_role("button", name="Add organization", exact=True).click()
        modal = page.locator("dialog[open]")
        modal.get_by_label("Organization key").fill("compose-smoke-org")
        modal.get_by_label("Organization name").fill(ORG)
        modal.get_by_role("button", name="Add organization", exact=True).click()
        modal.wait_for(state="hidden")
        page.get_by_role("row", name=ORG, exact=False).wait_for()
        saved = next(item for item in snapshot(context)["organizations"] if item["key"] == "compose-smoke-org")
        org_mark = page.get_by_role("row", name=ORG, exact=False).locator("svg.admin-organization-mark")
        assert org_mark.get_attribute("data-mark-variant") == str((saved["id"] - 1) % 4)
        assert org_mark.get_attribute("aria-hidden") == "true"
        org_mark_signature = org_mark.inner_html()
        # Real per-user access route: organization availability and separate
        # membership, explicit scoped/direct grants, revoke and reload.
        page.get_by_role("button", name="Edit " + ORG, exact=True).click()
        organization = page.get_by_role("region", name=ORG + " organization resources")
        page.wait_for_url(ORIGIN + "/admin/organizations/" + str(saved["id"]))
        organization.wait_for()
        assert organization.locator("time").evaluate_all("els=>els.map(e=>e.dateTime)") == [saved["created_at"], saved["updated_at"]]
        assert organization.locator(".admin-detail-heading svg.admin-organization-mark").inner_html() == org_mark_signature
        organization.get_by_label("Make an app available").select_option("lms")
        organization.get_by_role("button", name="Add app", exact=True).click()
        page.get_by_text("App made available. No access granted yet.", exact=True).wait_for()
        nav.get_by_role("link", name="Applications", exact=True).click()
        page.wait_for_url(ORIGIN + "/admin/applications")
        page.get_by_role("heading", name="Applications", exact=True).wait_for()
        page.get_by_role("region", name="Application registry").wait_for()
        builtin = next(item for item in snapshot(context)["apps"] if item["key"] == "crm")
        def edit_builtin(old_name, name, description):
            page.get_by_role("button", name="Edit " + old_name, exact=True).click()
            page.wait_for_url(ORIGIN + "/admin/applications/crm")
            editor = page.locator(".admin-user-page")
            editor.wait_for()
            assert not page.locator("dialog[open]").count()
            assert editor.get_by_label("App key", exact=True).evaluate('el=>el.readOnly&&el.value==="crm"')
            assert editor.get_by_label("Portal entry path", exact=True).evaluate('el=>el.readOnly&&el.value==="/crm/v2/login"')
            editor.get_by_label("App name", exact=True).fill(name)
            editor.get_by_label("Description (optional)", exact=True).fill(description)
            editor.get_by_role("button", name="Save changes", exact=True).click()
            editor.get_by_role("heading",name=name,exact=True).wait_for()
            page.get_by_role("link",name="Back to applications",exact=True).click()
            page.wait_for_url(ORIGIN + "/admin/applications")
            row = page.get_by_role("row", name=name, exact=False)
            row.wait_for()
            assert row.locator(".admin-app-cell small").all_text_contents() == ([description] if description else [])
            assert "/crm/v2/login" in row.inner_text() and not row.locator(".admin-status span").count()
            stored = next(item for item in snapshot(context)["apps"] if item["key"]=="crm")
            assert (stored["name"],stored["description"],stored["launch_path"],stored["builtin"]) == (name,description,"/crm/v2/login",True)
        edit_builtin(builtin["name"], "Compose CRM label", "Synthetic description")
        edit_builtin("Compose CRM label", builtin["name"], builtin["description"])
        page.get_by_role("link",name=builtin["name"],exact=False).click()
        page.wait_for_url(ORIGIN + "/admin/applications/crm")
        detail=page.get_by_role("region",name=builtin["name"]+" application details")
        detail.wait_for()
        assert "/crm/v2/login" in detail.inner_text() and "Not recorded" in detail.inner_text()
        page.get_by_role("link",name="Back to applications",exact=True).click()
        page.wait_for_url(ORIGIN + "/admin/applications")
        print("PASS editable built-in display metadata, immutable product path and clean app table", flush=True)
        nav.get_by_role("link", name="Users", exact=True).click()
        page.wait_for_url(ORIGIN + "/admin/users")
        page.get_by_role("button", name="Create user", exact=True).click()
        modal = page.locator("dialog[open]")
        user_email = "compose-reader@example.test"
        modal.get_by_label("Email", exact=True).fill(user_email)
        modal.get_by_label("Display name", exact=True).fill("Compose Reader")
        modal.get_by_role("button", name="Continue", exact=True).click()
        roles=modal.get_by_role("radiogroup",name="Portal role")
        roles.wait_for()
        assert roles.get_by_role("radio",name="User",exact=True).get_attribute("aria-checked")=="true"
        assert not any(item["email"]==user_email for item in snapshot(context)["users"])
        modal.get_by_role("button", name="Create user", exact=True).click()
        page.get_by_role("dialog", name="User created").wait_for()
        assert page.locator("#temporary-password").get_attribute("type") == "password"
        # Do not read, log, screenshot or persist the synthetic temp credential.
        page.get_by_role("dialog", name="User created").get_by_role("button", name="Done", exact=True).click()
        page.locator("#temporary-password").wait_for(state="detached")
        user = next(item for item in snapshot(context)["users"] if item["email"] == user_email)
        reader_avatar = avatar_src(page.get_by_role("row", name=user_email, exact=False))
        assert all(row.locator(".admin-row-actions button").all_text_contents()==["Edit"] for row in page.locator(".admin-table-wrap tbody tr").all())
        assert not page.locator(".admin-status span").count()
        assert not page.get_by_text("Create portal login credentials and manage account roles.",exact=True).count()
        baseline_selection=snapshot(context)
        all_users=page.get_by_role("checkbox",name="Select all users",exact=True)
        page.get_by_role("checkbox",name="Select "+user_email,exact=True).check()
        assert all_users.evaluate("el=>el.indeterminate") and page.url==ORIGIN+"/admin/users"
        all_users.check()
        assert all(page.locator(".admin-table-wrap tbody input[type=checkbox]").evaluate_all("els=>els.map(e=>e.checked)"))
        all_users.uncheck()
        assert not any(page.locator(".admin-table-wrap tbody input[type=checkbox]").evaluate_all("els=>els.map(e=>e.checked)"))
        assert snapshot(context)==baseline_selection
        print("PASS native local checkbox selection, mixed select-all and unchanged database",flush=True)
        page.get_by_role("searchbox",name="Search users").fill(user_email)
        assert page.locator(".admin-table-wrap tbody tr").count()==1
        page.get_by_role("checkbox",name="Select all matching users").check()
        assert page.get_by_role("checkbox",name="Select "+user_email).is_checked()
        page.get_by_role("button",name="Clear table search",exact=True).click()
        assert not any(page.locator(".admin-table-wrap tbody input[type=checkbox]").evaluate_all("els=>els.map(e=>e.checked)"))
        def add_filter(field,value):
            page.get_by_role("button",name="Filter",exact=True).click()
            page.get_by_role("dialog",name="Add filter").get_by_role("button",name=field,exact=True).click()
            editor=page.get_by_role("dialog",name="Edit "+field)
            editor.get_by_role("button",name=value,exact=True).click()
            editor.get_by_role("button",name="Apply",exact=True).click()
        add_filter("Role","User")
        add_filter("Status","Active")
        page.get_by_role("heading",name="No matching results",exact=True).wait_for()
        assert page.get_by_role("checkbox",name="Select all matching users").is_disabled()
        assert not page.locator(".admin-list-empty").count()
        page.get_by_role("button",name="Match all filters; switch to OR",exact=True).click()
        assert page.locator(".admin-table-wrap tbody tr").count()==2
        page.get_by_role("button",name="Clear all",exact=True).click()
        assert snapshot(context)==baseline_selection
        print("PASS real table search, field/value facets, AND/OR, visible selection and no-match recovery",flush=True)
        assert reader_avatar != owner_avatar
        details_path = "/admin/users/" + str(user["id"])
        page.get_by_role("button", name="Edit " + user_email, exact=True).click()
        page.wait_for_url(ORIGIN + details_path)
        page.get_by_role("heading", name="Edit user", exact=True).wait_for()
        access = page.get_by_role("region", name="Account access")
        access.wait_for()
        assert avatar_src(access.locator(".admin-detail-heading")) == reader_avatar
        assert not page.locator("dialog[open]").count() and access.get_by_label("Email",exact=True).evaluate("el=>el.readOnly")
        assert access.locator("time").evaluate_all("els=>els.map(e=>e.dateTime)") == [user["created_at"], user["updated_at"]]
        access.get_by_label("Display name (optional)").fill("Discarded name")
        access.get_by_role("button",name="Cancel",exact=True).click()
        page.wait_for_url(ORIGIN + "/admin/users")
        assert next(item for item in snapshot(context)["users"] if item["id"]==user["id"])["display_name"]=="Compose Reader"
        page.get_by_role("button",name="Edit " + user_email,exact=True).click()
        page.wait_for_url(ORIGIN + details_path)
        access.wait_for()
        access.get_by_label("Display name (optional)").fill("Updated Compose Reader")
        access.get_by_label("Portal role").select_option("admin")
        access.get_by_role("button",name="Save changes",exact=True).click()
        access.get_by_role("heading",name="Updated Compose Reader",exact=True).wait_for()
        edited = next(item for item in snapshot(context)["users"] if item["id"]==user["id"])
        assert edited["display_name"]=="Updated Compose Reader" and edited["role"]=="admin" and edited["must_change_password"]
        access.get_by_label("Portal role").select_option("user")
        access.get_by_role("button",name="Save changes",exact=True).click()
        page.get_by_text("User updated.",exact=True).wait_for()
        access.get_by_label("Portal role").wait_for()
        assert next(item for item in snapshot(context)["users"] if item["id"]==user["id"])["role"]=="user"
        print("PASS single Edit user row action, standalone account save/cancel and role change", flush=True)
        assert nav.get_by_role("link", name="Users", exact=True).get_attribute("aria-current") == "location"
        access.get_by_label("Organization", exact=True).select_option(str(saved["id"]))
        access.get_by_role("button", name="Add membership", exact=True).click()
        page.get_by_text("Membership added. No app access granted yet.", exact=True).wait_for()
        assert access.locator(".admin-association-list svg.admin-organization-mark").inner_html() == org_mark_signature
        print("PASS local stable shared avatars and decorative organization identity across rows, details and memberships", flush=True)
        access.get_by_label("Organization and app", exact=True).select_option(str(saved["id"]) + ":lms")
        access.get_by_role("button", name="Grant app access", exact=True).click()
        page.get_by_text("Organization app access granted.", exact=True).wait_for()
        access.get_by_label("App", exact=True).select_option("crm")
        access.get_by_role("button", name="Grant direct access", exact=True).click()
        page.get_by_text("Direct access granted.", exact=True).wait_for()
        access.get_by_role("button", name="Revoke direct access to VSPH CRM", exact=True).click()
        page.locator("dialog[open]").get_by_role("button", name="Revoke grant", exact=True).click()
        page.get_by_text("Direct grant revoked.", exact=True).wait_for()
        page.goto(ORIGIN + details_path, wait_until="domcontentloaded")
        page.get_by_role("region", name="Account access").get_by_role("button", name="Revoke VSPH LMS through " + ORG, exact=True).wait_for()
        page.get_by_role("link", name="Back to users", exact=True).click()
        page.wait_for_url(ORIGIN + "/admin/users")
        print("PASS actual sidebar disclosure, legacy bookmark, nested user access, organization availability, explicit scoped/direct grants and revoke", flush=True)
        print("PASS real Docker cold start, login with ~29 KiB localhost cookies, CSRF and duplicate cookie rejection, private ports, proxy host/origin, management mutation", flush=True)

        admin_bulk_smoke(context, page, ORIGIN, owner_id, user_email)
        prior_audit = audit_browser_smoke(context, page, ORIGIN, owner_id)
        assert any(event["actor"]["kind"] == "system" and event["status"] == {"kind": "exit", "code": 0} for event in prior_audit["events"])

        cold_logs = compose("logs", "--no-color", "provision", "backend", "frontend", capture=True)
        assert password not in cold_logs and PADDING_MARKER not in cold_logs, "Credential or Cookie fixture appeared in cold-start logs"

        # Only the ephemeral hosted stack. No --volumes: preserve its database.
        compose("down")
        changed_env = {**os.environ, "PORTAL_BOOTSTRAP_EMAIL":CHANGED, "PORTAL_BOOTSTRAP_PASSWORD":second}
        compose("up", "--build", "-d", env=changed_env)
        wait_ready()
        assert_private_ports()
        page.goto(ORIGIN + "/admin", wait_until="domcontentloaded")
        page.get_by_role("row", name=ORG, exact=False).wait_for()
        retained = snapshot(context)
        assert retained["user_id"] == owner_id
        assert next(user for user in retained["users"] if user["id"] == owner_id)["display_name"] == profile_name
        assert context.request.get(API + "/manage/audit?limit=25").json() == prior_audit, "Existing audit events or watermark changed during restart"
        assert len(retained["users"]) == 2 and {item["email"] for item in retained["users"]} == {OWNER,user_email}
        assert any(grant["user_id"]==user["id"] and grant["app_key"]=="lms" and grant["organization_id"]==saved["id"] for grant in retained["grants"])
        assert not any(grant["user_id"]==user["id"] and grant["app_key"]=="crm" and grant["organization_id"] is None for grant in retained["grants"])
        assert any(item["id"] == saved["id"] and item["key"] == "compose-smoke-org" for item in retained["organizations"])
        # Explicitly prove existing password still works after attempted altered bootstrap.
        fresh = browser.new_context()
        fresh_page = fresh.new_page()
        fresh_page.set_default_timeout(15000)
        login(fresh_page, OWNER, password)
        assert snapshot(fresh)["user_id"] == owner_id
        assert not errors and not external
        browser.close()
    logs = compose("logs", "--no-color", "provision", "backend", "frontend", capture=True)
    assert password not in logs and second not in logs and PADDING_MARKER not in logs, "Credential or Cookie fixture appeared in logs"
    print("PASS docker compose down/up --build preserves users, original password, sessions, organizations and audit ledger; changed bootstrap skipped; no credential logs", flush=True)


if __name__ == "__main__":
    main()
