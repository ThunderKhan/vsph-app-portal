"""Selection-aware local output gate for existing disposable admin browser fixtures."""
import csv
import io
import json
import os
import re
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect


def record_export_browser_smoke(context, page, origin, owner_id):
    # Test setup makes genuine mutations in only the disposable database. The
    # exports themselves must be read-only and never include password output.
    db = urlsplit(os.environ["PORTAL_DATABASE_URL"])
    assert origin == "http://127.0.0.1:5173" and os.environ["PORTAL_DATABASE_URL"] == os.environ["PORTAL_TEST_DATABASE_URL"]
    assert db.hostname in ("localhost", "127.0.0.1") and re.fullmatch(r"/vsph_portal_test_[a-z0-9_]+", db.path)
    api = origin + "/portal-api"
    token = context.request.get(api + "/session").json()["csrf_token"]
    def create(path, body):
        response = context.request.post(api + "/manage" + path, headers={"Origin": origin, "X-CSRFToken": token}, data=body)
        assert response.status == 201, (path, response.status)
        return response.json()
    create("/organizations", {"name": "Export Check Alpha", "key": "export-check-alpha"})
    beta_org = create("/organizations", {"name": "=Export Check β", "key": "export-check-beta"})
    create("/organizations", {"name": "Unrelated Export Fixture", "key": "export-unrelated"})
    create("/apps", {"name": "Export Check App", "key": "export-check-app", "description": "Résumé", "launch_path": "/export-check-app/login"})
    created = create("/users", {"email": "export-check@example.invalid", "display_name": "Export Check User", "role": "user"})
    beta_id = beta_org["organization"]["id"]
    for link in (f"members/{created['user']['id']}", "apps/export-check-app"):
        linked = context.request.put(f"{api}/manage/organizations/{beta_id}/{link}", headers={"Origin": origin, "X-CSRFToken": token})
        assert linked.status == 204
    canary = created["temporary_password"]
    snapshot = context.request.get(api + "/manage").json()
    assert snapshot["user_id"] == owner_id
    history = context.request.get(api + "/manage/audit?limit=25").json()
    context.grant_permissions(["clipboard-read", "clipboard-write"], origin=origin)
    output = page.get_by_role("button", name="Export", exact=True)
    def open_list(path, noun):
        page.goto(origin + path, wait_until="domcontentloaded")
        page.get_by_role("searchbox", name="Search " + noun).wait_for()
        expect(output).to_be_enabled()
    def menu(noun, scope):
        output.click()
        panel = page.get_by_role("menu", name="Export " + noun)
        panel.wait_for()
        expect(panel.get_by_text(scope, exact=True)).to_be_visible()
        assert panel.get_by_role("menuitem").count() == 5
        return panel
    def download(noun, scope, option):
        panel = menu(noun, scope)
        with page.expect_download() as wait:
            panel.get_by_role("menuitem", name=option, exact=True).click()
        artifact = wait.value
        text = Path(artifact.path()).read_text(encoding="utf-8-sig")
        assert canary not in text and token not in text
        assert artifact.suggested_filename.startswith("vsph-" + noun + "-")
        return text

    open_list("/admin", "organizations")
    page.get_by_role("searchbox", name="Search organizations").fill("Export Check")
    expect(page.locator("table[data-record-table=organizations] tbody tr")).to_have_count(2)
    beta = page.get_by_role("checkbox", name="Select =Export Check β", exact=True)
    beta.check()
    payload = json.loads(download("organizations", "1 selected organization", "Download JSON"))
    assert payload["resource"] == "organizations" and payload["scope"] == "selected" and payload["count"] == 1
    assert set(payload["records"][0]) == {"name", "key", "members", "available_apps", "status", "created_at", "updated_at"}
    assert payload["records"][0]["name"] == "=Export Check β" and payload["records"][0]["key"] == "export-check-beta"
    assert payload["records"][0]["members"] == 1 and payload["records"][0]["available_apps"] == 1
    rows = list(csv.DictReader(io.StringIO(download("organizations", "1 selected organization", "Download CSV"))))
    assert len(rows) == 1 and rows[0]["Organization"] == "'=Export Check β"
    menu("organizations", "1 selected organization").get_by_role("menuitem", name="Copy selected").click()
    page.get_by_text("1 organization copied", exact=True).wait_for()
    clipboard = page.evaluate("navigator.clipboard.readText()")
    assert "=Export Check β" in clipboard and "Export Check Alpha" not in clipboard and canary not in clipboard
    beta.uncheck()
    txt = download("organizations", "2 matching organizations", "Download TXT")
    assert "Export Check Alpha" in txt and "=Export Check β" in txt and "Unrelated Export Fixture" not in txt
    page.get_by_role("checkbox", name="Select all matching organizations").check()
    selected = json.loads(download("organizations", "2 selected organizations", "Download JSON"))
    assert selected["count"] == 2 and selected["scope"] == "selected" and {x["key"] for x in selected["records"]} == {"export-check-alpha", "export-check-beta"}
    alpha_row = next(item for item in selected["records"] if item["key"] == "export-check-alpha")
    assert alpha_row["members"] == 0 and alpha_row["available_apps"] == 0
    # Print only the selected matching table, not the administration shell.
    page.evaluate("()=>{window.__recordPrint=window.print;window.__recordPrinted=false;window.print=()=>{window.__recordPrinted=true}}")
    menu("organizations", "2 selected organizations").get_by_role("menuitem", name="Print / Save as PDF").click()
    page.wait_for_function("window.__recordPrinted===true")
    page.emulate_media(media="print")
    expect(page.locator(".admin-record-print-sheet")).to_be_visible()
    expect(page.locator("#root")).to_be_hidden()
    assert page.locator(".admin-record-print-sheet tbody tr").count() == 2
    print_content = page.locator(".admin-record-print-sheet").inner_text()
    assert "Export Check Alpha" in print_content and "=Export Check β" in print_content and "Unrelated Export Fixture" not in print_content
    page.emulate_media(media="screen")
    page.evaluate("()=>{window.dispatchEvent(new Event('afterprint'));window.print=window.__recordPrint;delete window.__recordPrint}")
    page.get_by_text("Print dialog opened for 2 organizations.", exact=True).wait_for()
    page.get_by_role("searchbox", name="Search organizations").fill("No such export record")
    expect(output).to_be_disabled()
    print("PASS selected/filtered scope, select-all matching, UTF-8 formula-safe CSV, actual clipboard, TXT, print-only sheet, zero results", flush=True)

    open_list("/admin/applications", "applications")
    apps = json.loads(download("applications", f"All applications ({len(snapshot['apps'])})", "Download JSON"))
    assert apps["scope"] == "all" and apps["count"] == len(snapshot["apps"])
    assert {(a["name"],a["launch_path"]) for a in apps["records"]} == {(a["name"],a["launch_path"]) for a in snapshot["apps"]}
    assert all(set(a) == {"name", "description", "launch_path", "status", "created_at", "updated_at"} for a in apps["records"])
    open_list("/admin/users", "users")
    page.get_by_role("searchbox", name="Search users").fill("export-check@example.invalid")
    expect(page.locator("table[data-record-table=users] tbody tr")).to_have_count(1)
    person = json.loads(download("users", "1 matching user", "Download JSON"))
    assert person["scope"] == "filtered" and person["count"] == 1
    assert person["records"][0]["email"] == "export-check@example.invalid" and person["records"][0]["status"] == "Password change required"
    assert set(person["records"][0]) == {"display_name", "email", "role", "status", "created_at", "updated_at"}
    assert context.request.get(api + "/manage/audit?limit=25").json() == history, "Exports must be read-only"
    # A fresh server-side mutation invalidates an already displayed selection.
    open_list("/admin", "organizations")
    page.get_by_role("searchbox", name="Search organizations").fill("Export Check Alpha")
    expect(page.locator("table[data-record-table=organizations] tbody tr")).to_have_count(1)
    page.get_by_role("checkbox", name="Select Export Check Alpha", exact=True).check()
    original = next(o for o in snapshot["organizations"] if o["key"] == "export-check-alpha")
    response = context.request.patch(api + "/manage/organizations/" + str(original["id"]), headers={"Origin": origin, "X-CSRFToken": token}, data={"name": "Export Change Alpha"})
    assert response.status == 200
    emitted = []
    page.on("download", lambda item: emitted.append(item.suggested_filename))
    menu("organizations", "1 selected organization").get_by_role("menuitem", name="Download JSON").click()
    page.get_by_text("The list changed. Refresh it before exporting.", exact=True).wait_for()
    assert not emitted
    print("PASS complete application records and pending-user allowlist, stale list refuses output, no export writes", flush=True)
    return canary
