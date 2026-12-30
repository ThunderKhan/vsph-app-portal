"""Hosted Docker acceptance. NEVER run against an existing portal database."""
import json
import http.client
import os
import pathlib
import secrets
import subprocess
import time
import urllib.error
import urllib.request
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost:5173"
API = ORIGIN + "/portal-api"
OWNER = "compose-owner@example.test"
CHANGED = "compose-second@example.test"
ORG = "Compose Smoke Organization"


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
        page = context.new_page()
        page.set_default_timeout(15000)
        errors, external = [], []
        page.on("pageerror", lambda _error: errors.append(True))
        page.on("request", lambda request: external.append(True) if not request.url.startswith(ORIGIN + "/") else None)
        login(page, OWNER, password)
        first = snapshot(context)
        assert len(first["users"]) == 1 and first["users"][0]["role"] == "superadmin"
        owner_id = first["users"][0]["id"]
        assert first["user_id"] == owner_id
        session = context.request.get(API + "/session").json()
        token = session["csrf_token"]
        rejected = context.request.post(API + "/auth/logout", headers={"Origin":"https://untrusted.example","X-CSRFToken":token})
        assert rejected.status == 403
        cookie = next(item for item in context.cookies() if item["name"] == "local-vsph-portal-session")
        assert cookie["httpOnly"] and cookie["sameSite"] == "Strict" and cookie["path"] == "/portal-api/"
        # Direct history route is served by the production build's SPA fallback.
        page.goto(ORIGIN + "/admin", wait_until="domcontentloaded")
        page.get_by_role("heading", name="Organizations", exact=True).wait_for()
        page.get_by_role("button", name="Add organization", exact=True).click()
        modal = page.locator("dialog[open]")
        modal.get_by_label("Organization key").fill("compose-smoke-org")
        modal.get_by_label("Organization name").fill(ORG)
        modal.get_by_role("button", name="Add organization", exact=True).click()
        modal.wait_for(state="hidden")
        page.get_by_role("row", name=ORG, exact=False).wait_for()
        saved = next(item for item in snapshot(context)["organizations"] if item["key"] == "compose-smoke-org")
        print("PASS real Docker cold start, login, private ports, proxy host/origin, management mutation", flush=True)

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
        assert len(retained["users"]) == 1 and retained["users"][0]["email"] == OWNER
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
    assert password not in logs and second not in logs, "Bootstrap credential appeared in logs"
    print("PASS docker compose down/up --build preserves users, original password, sessions, organizations; changed bootstrap skipped; no credential logs", flush=True)


if __name__ == "__main__":
    main()
