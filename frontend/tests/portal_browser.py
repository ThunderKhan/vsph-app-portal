"""Manual real-browser acceptance for the isolated portal sign-in preview.

Requires Python Playwright and its Chromium browser. Build with npm run build
first, then python tests/portal_browser.py from frontend/. Optionally use
PLAYWRIGHT_CHROMIUM_EXECUTABLE and PORTAL_SCREENSHOTS_DIR.
No remote host or real credential is used.
"""
import os
from pathlib import Path
import socket
import subprocess
import time
import urllib.error
import urllib.request

from playwright.sync_api import sync_playwright

FRONTEND = Path(__file__).resolve().parents[1]


def main():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    origin = f"http://127.0.0.1:{port}"
    server = subprocess.Popen(
        ["npm", "run", "preview", "--", "--host", "127.0.0.1", "--port", str(port), "--strictPort"],
        cwd=FRONTEND,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        for _ in range(60):
            try:
                urllib.request.urlopen(origin, timeout=1).close()
                break
            except (urllib.error.URLError, TimeoutError):
                time.sleep(0.25)
        else:
            raise RuntimeError("Static preview server did not start")

        options = {"headless": True}
        if os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE"):
            options["executable_path"] = os.environ["PLAYWRIGHT_CHROMIUM_EXECUTABLE"]
        screenshots = os.environ.get("PORTAL_SCREENSHOTS_DIR")
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(**options)
            context = browser.new_context(viewport={"width": 1600, "height": 1066})
            page = context.new_page()
            external = []
            writes = []
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))

            def intercept(route):
                request = route.request
                if request.method not in ("GET", "HEAD"):
                    writes.append(request.method)
                    route.abort()
                elif not request.url.startswith(origin + "/"):
                    external.append(request.url)
                    route.abort()
                else:
                    route.continue_()

            page.route("**/*", intercept)
            page.goto(origin, wait_until="networkidle")
            page.get_by_role("heading", name="Sign in to VSPH").wait_for()
            assert page.title() == "Sign in | VSPH App Portal"
            assert page.get_by_role("img", name="VSPH").evaluate("(image) => image.naturalWidth > 0")
            assert page.locator("link[rel=icon]").get_attribute("href") == "/branding/vsph-mark.svg"
            assert page.get_by_text("Preview only. Use fictional credentials.").is_visible()
            assert page.locator("aside").bounding_box()["x"] < page.locator(".signin-panel").bounding_box()["x"]
            assert page.evaluate("document.documentElement.scrollWidth<=window.innerWidth")
            assert page.get_by_role("button", name="Try sign-in", exact=True).is_visible()
            contrast = page.get_by_label("Work email").evaluate("""input => {
              const canvas=document.createElement('canvas');
              canvas.width=canvas.height=1;
              const ctx=canvas.getContext('2d');
              ctx.fillStyle=getComputedStyle(input).borderTopColor;
              ctx.fillRect(0,0,1,1);
              const channels=Array.from(ctx.getImageData(0,0,1,1).data).slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
              const luminance=.2126*channels[0]+.7152*channels[1]+.0722*channels[2];
              return 1.05/(luminance+.05);
            }""")
            assert contrast >= 3, contrast
            page.keyboard.press("Tab")
            assert page.evaluate("document.activeElement.id==='email'")
            assert page.get_by_label("Work email").evaluate("input => getComputedStyle(input).outlineStyle !== 'none'")
            shape_supported = page.evaluate("CSS.supports('corner-shape: squircle') && CSS.supports('border-radius: calc(1px * 1.840896415)')")
            radius_factor = 1.840896415 if shape_supported else 1
            for selector, baseline in ((".signin-panel", 28), ("#email", 10), (".primary-action", 10), (".password-toggle", 8)):
                radius = page.locator(selector).evaluate("el => parseFloat(getComputedStyle(el).borderTopLeftRadius)")
                assert abs(radius - baseline * radius_factor) < 0.1, (selector, radius)
                box = page.locator(selector).bounding_box()
                assert radius * 2 <= min(box["width"], box["height"]), (selector, radius, box)
            page.locator(".signin-panel").hover(position={"x": 10, "y": 100})
            assert page.locator(".signin-panel").evaluate("el => getComputedStyle(el).transform") == "none"
            if page.evaluate("matchMedia('(hover: hover) and (pointer: fine)').matches"):
                page.get_by_role("button", name="Try sign-in").hover()
                page.wait_for_timeout(350)
                assert page.locator(".primary-action").evaluate("el => Math.abs(new DOMMatrix(getComputedStyle(el).transform).a - 1.01) < .005")
                page.mouse.down()
                page.wait_for_timeout(350)
                assert page.locator(".primary-action").evaluate("el => Math.abs(new DOMMatrix(getComputedStyle(el).transform).a - .99) < .005")
                page.mouse.move(1, 1)
                page.mouse.up()
                page.get_by_role("button", name="Try sign-in").hover()
                page.emulate_media(reduced_motion="reduce")
                page.wait_for_function("getComputedStyle(document.querySelector('.primary-action')).transform === 'none'")
                assert page.locator(".primary-action").evaluate("el => getComputedStyle(el).transitionDuration") == "0s"
                page.emulate_media(reduced_motion="no-preference")
            if shape_supported:
                # Simulate an engine selecting the round fallback by omitting
                # the feature-gated rule. Reload restores the enhanced shape.
                page.evaluate("""() => {
                  for (const sheet of document.styleSheets) {
                    for (let i=sheet.cssRules.length-1;i>=0;i--) {
                      const rule=sheet.cssRules[i];
                      if (rule.conditionText?.includes('corner-shape')) sheet.deleteRule(i);
                    }
                  }
                }""")
                assert page.locator(".signin-panel").evaluate("el => parseFloat(getComputedStyle(el).borderTopLeftRadius)") == 28
                page.reload(wait_until="networkidle")
            page.mouse.move(1, 1)
            page.evaluate("document.activeElement?.blur()")
            if screenshots:
                output = Path(screenshots)
                output.mkdir(parents=True, exist_ok=True)
                page.screenshot(path=str(output / "portal-login-desktop.png"), animations="disabled", full_page=True)

            page.get_by_role("button", name="Try sign-in", exact=True).click()
            assert page.get_by_label("Work email").evaluate("input=>input.validity.valueMissing")
            assert page.evaluate("document.activeElement.id==='email'")
            assert not page.get_by_role("status").count()
            page.get_by_label("Work email").fill("invalid-email")
            page.get_by_role("button", name="Try sign-in", exact=True).click()
            assert page.get_by_label("Work email").evaluate("input=>input.validity.typeMismatch")
            assert not page.get_by_role("status").count()
            page.get_by_label("Work email").fill("preview@example.invalid")
            page.get_by_label("Password", exact=True).fill("fictional-test-value")
            show = page.get_by_role("button", name="Show password")
            show.click()
            assert page.get_by_label("Password", exact=True).get_attribute("type") == "text"
            assert page.get_by_role("button", name="Hide password").get_attribute("aria-pressed") == "true"
            page.get_by_role("button", name="Hide password").click()
            assert page.get_by_label("Password", exact=True).get_attribute("type") == "password"
            page.get_by_role("button", name="Try sign-in", exact=True).click()
            assert page.get_by_role("status").is_visible()
            assert page.get_by_label("Work email").input_value() == ""
            assert page.get_by_label("Password", exact=True).input_value() == ""
            assert page.url == origin + "/"
            assert page.evaluate("localStorage.length===0 && sessionStorage.length===0")
            assert not context.cookies()
            assert not writes, writes
            assert not external, external
            assert not errors, errors

            page.reload(wait_until="networkidle")
            for width, height in ((1366, 768), (768, 1024), (390, 844), (320, 640)):
                page.set_viewport_size({"width": width, "height": height})
                page.get_by_role("heading", name="Sign in to VSPH").wait_for()
                assert page.evaluate("document.documentElement.scrollWidth<=window.innerWidth"), width
                assert page.get_by_role("button", name="Try sign-in", exact=True).is_visible(), width
                for selector in (".signin-panel", "#email", ".primary-action", ".password-toggle"):
                    radius = page.locator(selector).evaluate("el => parseFloat(getComputedStyle(el).borderTopLeftRadius)")
                    box = page.locator(selector).bounding_box()
                    assert radius * 2 <= min(box["width"], box["height"]), (width, selector, radius, box)
                if width <= 660:
                    assert page.locator("aside").bounding_box()["y"] < page.locator(".signin-panel").bounding_box()["y"]
                if screenshots and width == 390:
                    page.screenshot(path=str(output / "portal-login-mobile.png"), animations="disabled", full_page=True)
            assert not errors, errors
            assert not external, external
            assert not writes, writes
            browser.close()
        print("PASS: desktop, tablet and mobile layout; VSPH artwork/fav; local password reveal; truthful preview feedback; contrast/focus, static panel, corners/fallback, reduced motion; zero submissions/storage/cookies/remote requests.")
    finally:
        server.terminate()
        server.wait(timeout=10)


if __name__ == "__main__":
    main()
