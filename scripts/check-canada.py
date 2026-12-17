"""Use the built app and its real, staged release. No access to production writes."""
import json
import shutil
import time
from pathlib import Path
from urllib.request import urlopen

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:4173/canada-food-system-observatory/"
root = Path("public/data")
manifest = json.loads((root / "manifest.json").read_text())
tables = ["CA-13", "CA-14", "CA-15", "CA-16"]
for sid in tables:
    assert "comparisons/" + sid + ".json" in manifest["files"], sid
for _ in range(35):
    try:
        urlopen(BASE, timeout=1).close()
        break
    except OSError:
        time.sleep(.3)

issues = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("google-chrome"))
    for width in (1366, 390, 320, 768):
        page = browser.new_page(viewport={"width":width, "height":900}, reduced_motion="reduce")
        page.set_default_timeout(8000)
        page.on("pageerror", lambda error: issues.append(str(error)))
        page.route("https://**/*", lambda route: route.abort())

        def check(label):
            page.wait_for_timeout(120)
            bad = page.evaluate("""() => {
                if (document.documentElement.scrollWidth <= innerWidth + 1) return []
                return Array.from(document.querySelectorAll('body *')).filter(e =>
                    e.getBoundingClientRect().right>innerWidth+1 && !e.closest('.tablewrap,.table-scroll,.leaflet-container')
                ).map(e=>e.tagName+'.'+e.className+' '+e.textContent.slice(0,28)).slice(0,6)
            }""")
            if bad:
                issues.append((label, width, bad))
            print("CHECK", width, label, page.locator('h1').first.inner_text()[:60] if page.locator('h1').count() else '',flush=True)

        def accessibility(label):
            page.add_script_tag(path="node_modules/axe-core/axe.min.js")
            problems = page.evaluate("""async () => {
                const a = await axe.run(document, {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})
                return a.violations.map(v => [v.id,v.impact,v.nodes.slice(0,3).map(n => n.target)])
            }""")
            print("A11Y",width,label,problems,flush=True)
            issues.extend((width,label,p) for p in problems if p[1] in ('critical','serious'))

        page.goto(BASE)
        page.locator(".history-svg").wait_for()
        check("overview")
        accessibility("overview")
        if width < 876:
            page.locator("#menu-btn").click()
            assert page.locator("#nav").is_visible()
            page.keyboard.press("Escape")
        for n in range(6):
            choice = page.locator(".choose a").nth(n)
            choice.click()
            page.wait_for_function("n => document.querySelectorAll('.choose a')[n]?.hasAttribute('aria-current')", arg=n)
            page.locator(".history-svg").wait_for()
            page.locator(".trace input").press("Home")
            page.wait_for_function("document.querySelector('.trace input')?.value === '0'")
            # Include the middle grid lines, which may have more digits than the top label.
            page.wait_for_function("""() => {
              const svg = document.querySelector('.history-svg')
              return svg && [...svg.querySelectorAll('text')].every(node => {
                const r = node.getBBox()
                return r.x >= 0 && r.x + r.width <= svg.viewBox.baseVal.width
              })
            }""")
            page.locator(".plot-table summary").click()
            assert page.locator(".plot-table td").count() > 0
            check("chart " + str(n))
        page.locator(".actions a").last.click()
        for n in range(4):
            page.locator(".compare .switch a").nth(n).click()
            page.wait_for_function("n => document.querySelectorAll('.compare .switch a')[n]?.hasAttribute('aria-current')", arg=n)
            page.locator(".ranked button").first.wait_for()
            page.locator(".fields select").nth(0).select_option(index=1)
            # Wait for the controlled select and its hash navigation.
            page.wait_for_function("document.querySelectorAll('.fields select')[0]?.selectedIndex === 1")
            page.locator(".fields select").nth(1).select_option(index=1)
            page.wait_for_function("document.querySelectorAll('.fields select')[1]?.selectedIndex === 1")
            page.locator(".ranked button").nth(1).click()
            page.wait_for_function("document.querySelectorAll('.ranked button')[1]?.getAttribute('aria-pressed') === 'true'")
            check("compare " + str(n))
            if n == 0: accessibility("compare")
            # Crop, farm and trade series have year-on-year comparisons. Retail is a cross-section.
            if n < 3:
                page.locator(".prior > summary").click()
                page.locator(".prior .history-svg").wait_for()
                check("prior " + str(n))
            if width == 1366:
                with page.expect_download() as down:
                    page.locator(".provenance button").click()
                assert "Collected UTC" in Path(down.value.path()).read_text(encoding="utf-8-sig")
                place = page.locator(".fields select").last.input_value()
                page.reload()
                page.locator(".ranked button").first.wait_for()
                assert page.locator(".fields select").last.input_value() == place
        page.goto(BASE+"#/indicators/latest?check=review")
        page.locator(".find-row .chip").click()
        page.locator("input[type=search]").fill("diesel")
        page.wait_for_function("""document.querySelectorAll(".index-card").length === 1 &&
                                document.querySelector(".index-card").href.endsWith('/diesel')""")
        check("search")
        page.locator(".index-card").first.click()
        page.get_by_role("heading",name="Diesel prices",level=1).wait_for()
        check("detail")
        if width in (390,1366):
            for path in ["system","indicators","indicators/latest","indicators/food_affordability",
                         "threats","threats/chains","threats/rail","timelines","timelines/game","briefs","about"]:
                page.goto(BASE+"#/"+path)
                page.wait_for_timeout(300)
                assert page.locator("main").inner_text().strip() and "Page not found" not in page.locator("main").inner_text(), path
                check(path)
                if path == "threats/rail":
                    page.get_by_text("Skip and show the results").click()
                    slider = page.locator(".labgrid input[type=range]").first
                    value = slider.input_value()
                    slider.press("End" if value != slider.get_attribute("max") else "Home")
                    assert value != slider.input_value()
                    page.get_by_text("Back to the starting settings",exact=True).click()
                    assert value == slider.input_value()
                    check("interactive simulation")
        page.close()
    browser.close()
print("Browser issues", issues)
assert not issues
