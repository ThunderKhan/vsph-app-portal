"""Persistent real browser list-export and atomic bulk-status smoke on synthetic data."""
import json
import os
from pathlib import Path


def admin_bulk_smoke(context, page, origin, owner_id, user_email):
    api = origin + "/portal-api"
    shots = Path(os.environ["PORTAL_SCREENSHOTS_DIR"]) if os.environ.get("PORTAL_SCREENSHOTS_DIR") else None

    def snapshot():
        response = context.request.get(api + "/manage")
        assert response.status == 200
        data = response.json()
        assert data["user_id"] == owner_id
        return data

    def export_json(resource, scope, count):
        page.get_by_role("button", name="Export", exact=True).click()
        menu = page.get_by_role("menu", name="Export " + resource)
        menu.wait_for()
        if shots and resource == "organizations" and scope == "selected":
            page.screenshot(path=str(shots / "bulk-export-selected-menu.png"), animations="disabled")
        with page.expect_download() as waiting:
            menu.get_by_role("menuitem", name="Download JSON", exact=True).click()
        download = waiting.value
        payload = json.loads(Path(download.path()).read_text(encoding="utf-8"))
        assert set(payload) == {"resource", "scope", "count", "records"}
        assert payload["resource"] == resource and payload["scope"] == scope
        assert payload["count"] == count == len(payload["records"])
        allowed = {"organizations": {"name","key","members","available_apps","status","created_at","updated_at"}, "applications": {"name","description","launch_path","status","created_at","updated_at"}, "users": {"display_name","email","role","status","created_at","updated_at"}}[resource]
        assert all(set(item) == allowed for item in payload["records"])
        return payload["records"]

    def bulk(verb, singular, plural, cancel=False):
        page.get_by_role("button", name="Bulk actions", exact=True).click()
        menu = page.get_by_role("menu", name="Bulk status actions")
        if shots and singular == "organization" and cancel:
            menu.wait_for()
            page.screenshot(path=str(shots / "bulk-status-menu.png"), animations="disabled")
        menu.get_by_role("menuitem", name=verb + " selected", exact=True).click()
        modal = page.get_by_role("dialog", name=verb + " 1 " + singular + "?", exact=True)
        modal.wait_for()
        assert modal.get_by_role("list", name="Selected records").get_by_role("listitem").count() == 1
        if cancel:
            modal.get_by_role("button", name="Cancel", exact=True).click()
            modal.wait_for(state="hidden")
            return
        modal.get_by_role("button", name=verb + " selected", exact=True).click()
        modal.wait_for(state="hidden")
        # Real status is verified from the API below; reload must clear the checked row.
        page.get_by_text("1 " + singular + " " + verb.lower() + "d.", exact=True).wait_for()
        page.locator('.admin-table-wrap[aria-label="' + plural + '"]').wait_for()
        assert not any(page.locator(".admin-table-wrap tbody input[type=checkbox]").evaluate_all("els=>els.map(e=>e.checked)"))

    initial = snapshot()
    organization = next(o for o in initial["organizations"] if o["key"] != "vsph" and o["enabled"])
    application = next(a for a in initial["apps"] if a["key"] == "crm")
    user = next(u for u in initial["users"] if u["email"] == user_email)
    assert organization["enabled"] and application["enabled"] and user["active"] and user["id"] != owner_id
    resources = [
        ("/admin", "Organizations", "organizations", "organization", "Organizations", "organizations", "id", organization, "name", "enabled"),
        ("/admin/applications", "Applications", "applications", "application", "Application registry", "apps", "key", application, "name", "enabled"),
        ("/admin/users", "Users", "users", "user", "Portal users", "users", "id", user, "email", "active"),
    ]
    for route, title, resource, singular, region, collection, identifier, target, label, flag in resources:
        page.goto(origin + route, wait_until="domcontentloaded")
        page.get_by_role("heading", name=title, exact=True).wait_for()
        page.locator('.admin-table-wrap[aria-label="' + region + '"]').wait_for()
        check = page.get_by_role("checkbox", name="Select " + target[label], exact=True)
        check.check()
        old = snapshot()
        rows = export_json(resource, "selected", 1)
        assert rows[0][label] == target[label]
        assert check.is_checked() and snapshot() == old
        bulk("Disable", singular, region, cancel=True)
        assert check.is_checked() and snapshot() == old
        bulk("Disable", singular, region)
        after = snapshot()
        assert not next(row for row in after[collection] if row[identifier] == target[identifier])[flag]
        assert all(row[flag] == next(prior[flag] for prior in old[collection] if prior[identifier] == row[identifier]) for row in after[collection] if row[identifier] != target[identifier])
        undo = page.get_by_role("button", name="Undo", exact=True)
        undo.wait_for()
        if shots and resource == "organizations":
            page.screenshot(path=str(shots / "undo-status-confirmation.png"), animations="disabled")
        undo.focus()
        page.keyboard.press("Enter")
        page.get_by_text("Previous account status restored. Revoked sessions stay signed out." if resource == "users" else "Previous status restored.",exact=True).wait_for()
        assert next(row for row in snapshot()[collection] if row[identifier] == target[identifier])[flag]
        assert undo.count() == 0
        check.check()
        bulk("Disable", singular, region)
        check.check()
        bulk("Enable", singular, region)
        after = snapshot()
        assert next(row for row in after[collection] if row[identifier] == target[identifier])[flag]
        assert all(after[name] == old[name] for name in ("memberships", "organization_apps", "grants"))
        assert len(export_json(resource, "all", len(after[collection]))) == len(after[collection])
        # No-op is legitimate and produces no new audit event.
        check.check()
        before_audit = context.request.get(api + "/manage/audit?limit=25").json()
        page.get_by_role("button", name="Bulk actions", exact=True).click()
        page.get_by_role("menu", name="Bulk status actions").get_by_role("menuitem", name="Enable selected").click()
        modal = page.get_by_role("dialog", name="Enable 1 " + singular + "?", exact=True)
        modal.get_by_role("button", name="Enable selected", exact=True).click()
        page.get_by_text("The selected " + singular + " is already enabled.", exact=True).wait_for()
        page.locator('.admin-table-wrap[aria-label="' + region + '"]').wait_for()
        assert context.request.get(api + "/manage/audit?limit=25").json() == before_audit
        print("PASS actual " + resource + " selected/all JSON, cancellation, unrelated-row preservation, confirmed disable/enable and no-op audit", flush=True)
    own_email = next(row["email"] for row in initial["users"] if row["id"] == owner_id)
    page.get_by_role("checkbox", name="Select " + own_email, exact=True).check()
    page.get_by_role("button", name="Bulk actions", exact=True).click()
    assert page.get_by_role("menuitem", name="Disable selected", exact=True).is_disabled()
    page.keyboard.press("Escape")
    assert next(row for row in snapshot()["users"] if row["id"] == owner_id)["active"]
    assert context.request.get(api + "/manage/audit?limit=25").status == 200
    print("PASS own-account disable protected by actual selection UI and audit remains readable", flush=True)
