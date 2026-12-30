"""Reusable browser audit gate for already-seeded disposable test portals."""
import json
from pathlib import Path


def audit_browser_smoke(context, page, origin, owner_id):
    api = origin + "/portal-api/manage/audit"
    # This caller has completed genuine mutations, not audit fixture inserts.
    expected = context.request.get(api + "?limit=25").json()
    assert expected["user_id"] == owner_id and expected["events"]
    assert any(event["status"]["kind"] == "http" for event in expected["events"])
    nav = page.get_by_role("navigation", name="Main navigation")
    audit_link = nav.get_by_role("link", name="Audit log", exact=True)
    assert audit_link.count() == 1
    assert audit_link.evaluate("el=>!el.closest('#dashboard-admin-links')&&el.closest('.dashboard-general-group')!==null")
    audit_link.click(no_wait_after=True)
    page.wait_for_url(origin + "/audit-log")
    table = page.get_by_role("region", name="Audit events")
    table.wait_for()
    assert audit_link.get_attribute("aria-current") == "page"
    assert table.locator("tbody tr").evaluate_all("rows=>rows.map(row=>Number(row.dataset.auditId))") == [event["id"] for event in expected["events"]]
    assert not table.get_by_role("checkbox").count()
    assert not table.get_by_role("button", name="Edit", exact=True).count()

    # Real filter across the server snapshot, not merely the rendered page.
    wanted = context.request.get(api + "?limit=100&outcome=success&as_of_id=" + str(expected["as_of_id"])).json()
    all_events = list(wanted["events"])
    cursor = wanted["next_before_id"]
    while cursor is not None:
        previous = cursor
        older = context.request.get(api + "?limit=100&outcome=success&as_of_id=" + str(wanted["as_of_id"]) + "&before_id=" + str(cursor)).json()
        assert older["user_id"] == owner_id and older["as_of_id"] == wanted["as_of_id"]
        all_events.extend(older["events"])
        cursor = older["next_before_id"]
        assert cursor is None or cursor < previous
    assert all_events
    page.get_by_role("button", name="Filter", exact=True).click()
    page.get_by_role("dialog", name="Filter audit log").get_by_role("button", name="Outcome", exact=True).click()
    editor = page.get_by_role("dialog", name="Edit Outcome")
    editor.get_by_role("button", name="Success", exact=True).click()
    editor.get_by_role("button", name="Apply", exact=True).click()
    page.get_by_role("group", name="Active audit filters").wait_for()
    page.wait_for_function(
        "ids=>JSON.stringify([...document.querySelectorAll('.audit-table-wrap tbody tr')].map(row=>Number(row.dataset.auditId)))===JSON.stringify(ids)",
        arg=[event["id"] for event in all_events[:25]],
    )
    page.get_by_role("button", name="Export", exact=True).click()
    menu = page.get_by_role("menu", name="Export audit log")
    menu.wait_for()
    with page.expect_download() as waiting:
        menu.get_by_role("menuitem", name="Download JSON", exact=True).click()
    downloaded = waiting.value
    assert downloaded.suggested_filename.endswith(".json")
    payload = json.loads(Path(downloaded.path()).read_text(encoding="utf-8"))
    assert payload == {"as_of_id": wanted["as_of_id"], "filters": {"outcome": "success"}, "events": all_events}
    page.get_by_text("Download started for " + str(len(all_events)) + " audit events.", exact=True).wait_for()
    assert context.request.get(api + "?limit=25").json() == expected, "Read/filters/export must not append audit events"
    print("PASS actual read-only Audit log, independent sidebar route, server filter and all-matching verified JSON download", flush=True)
    return expected
