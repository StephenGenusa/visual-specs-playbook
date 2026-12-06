"""Captures a PNG of an example page with a headless browser (Playwright).

    python3 tools/screenshot.py PAGE.html OUT.png [--hash step=40] [--size 1400x860]
                                [--selector CSS] [--wait 600] [--eval JS]

Run from examples/. The page is opened from disk; it makes no network requests.
"""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

p = argparse.ArgumentParser()
p.add_argument("page")
p.add_argument("out")
p.add_argument("--hash", default="")
p.add_argument("--size", default="1400x860")
p.add_argument("--selector")
p.add_argument("--wait", type=int, default=500)
p.add_argument("--eval", dest="js")
p.add_argument("--full", action="store_true")
a = p.parse_args()

w, h = (int(x) for x in a.size.split("x"))
url = Path(a.page).resolve().as_uri() + ("#" + a.hash if a.hash else "")
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=1)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("request", lambda r: errors.append("network request: " + r.url) if not r.url.startswith(("file:", "data:", "blob:")) else None)
    page.goto(url)
    if a.js:
        page.evaluate(a.js)
    page.wait_for_timeout(a.wait)
    target = page.locator(a.selector) if a.selector else page
    target.screenshot(path=a.out, **({} if a.selector else {"full_page": a.full}))
    browser.close()
for e in errors:
    print("PAGE ERROR:", e)
print("wrote", a.out)
