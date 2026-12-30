"""Manual browser smoke: start a local production build server first; requires Python Playwright + Chromium."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

parser = argparse.ArgumentParser()
parser.add_argument("--url", default="http://127.0.0.1:4199/")
parser.add_argument("--chromium", required=True)
parser.add_argument("--screenshots", required=True)
args = parser.parse_args()
screens = Path(args.screenshots)
screens.mkdir(parents=True, exist_ok=True)
root = Path(__file__).resolve().parents[1]
catalog = json.loads((root / "data/catalog.json").read_text())
registry = json.loads((root / "data/use-cases.json").read_text())
entries = registry["entries"]
agents = catalog["agents"]
errors = []
with sync_playwright() as p:
    for width, height in [(1440, 1000), (1024, 800), (768, 900), (390, 844), (320, 740)]:
        browser = p.chromium.launch(executable_path=args.chromium, args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--single-process"])
        page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1)
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.goto(args.url)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"Agent Explorer overflow at {width}px"
        nav = page.get_by_role("navigation", name="Intelligence views")
        expect(nav.get_by_role("button")).to_have_count(4)
        nav.get_by_role("button", name="Use-case Registry").click()
        expect(page.locator("main > section")).to_have_count(len(agents))
        expect(page.locator("main article.release")).to_have_count(len(entries))
        page.locator("main").scroll_into_view_if_needed()
        page.screenshot(path=str(screens / f"{width}-registry.png"))
        for category in catalog["categories"]:
            page.get_by_role("button", name=category["name"], exact=True).click()
            subset = [a for a in agents if a["categoryId"] == category["id"]]
            expect(page.locator("main > section")).to_have_count(len(subset))
            expect(page.get_by_label("Agent").locator("option")).to_have_count(1 + len(subset))
        page.get_by_role("button", name="All categories").click()
        for kind in ["community-report", "vendor-case-study", "documented-tutorial"]:
            page.get_by_label("Evidence").select_option(kind)
            expect(page.locator("main article.release")).to_have_count(sum(e["kind"] == kind for e in entries))
        page.get_by_label("Evidence").select_option("all")
        for domain in sorted({e["domain"] for e in entries}):
            page.get_by_label("Domain").select_option(domain)
            expect(page.locator("main article.release")).to_have_count(sum(e["domain"] == domain for e in entries))
        page.get_by_label("Domain").select_option("all")
        for agent in agents:
            page.goto(args.url + "#use-cases/" + agent["id"])
            expect(page.locator("main > section")).to_have_count(1)
            expect(page.locator("main > section h3")).to_have_text(agent["name"])
            expect(page.locator("main article.release")).to_have_count(sum(e["agentId"] == agent["id"] for e in entries))
            if not any(e["agentId"] == agent["id"] for e in entries):
                expect(page.locator("main .empty")).to_contain_text("No qualifying story")
            page.locator("main summary").click()
            expect(page.locator("main details[open]")).to_have_count(1)
            expect(page.locator("main details[open] a").first).to_have_attribute("href", __import__("re").compile(r"^https://"))
            if agent["id"] in ("tomo", "alien"):
                page.locator("main > section").scroll_into_view_if_needed()
                page.screenshot(path=str(screens / f"{width}-{agent['id']}.png"))
            page.get_by_role("button", name="Official releases & capabilities").click()
            expect(page.locator("main h2.detail-heading")).to_have_text(agent["name"])
            page.get_by_role("button", name="Explore reported use cases").click()
            expect(page.locator("main > section h3")).to_have_text(agent["name"])
            expect(page).to_have_url(__import__("re").compile(r"#use-cases/" + agent["id"] + "$"))
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"Horizontal overflow at {width}px for {agent['id']}"
        page.goto(args.url + "#use-cases")
        page.get_by_label("Agent").select_option("tomo")
        expect(page.locator("main > section h3")).to_have_text(next(a["name"] for a in agents if a["id"]=="tomo"))
        page.get_by_label("Evidence").select_option("documented-tutorial")
        expect(page.locator("main article.release")).to_have_count(sum(e["agentId"]=="tomo" and e["kind"]=="documented-tutorial" for e in entries))
        page.get_by_label("Evidence").select_option("all")
        page.get_by_label("Agent").select_option("all")
        expect(page.locator("main > section")).to_have_count(len(agents))
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"Horizontal overflow at {width}px overview"
        print(f"PASS {width}x{height}: navigation, {len(catalog['categories'])} categories, three evidence kinds, all domains, all {len(agents)} deep links and return, source disclosure, empty/filter states, no page overflow")
        page.close()
        browser.close()
assert not errors, errors
