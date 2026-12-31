"""Actual local Chromium QA of the built atlas. No external network or vendor runtime use."""
import argparse
from collections import Counter
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
def data(name):
    return json.loads((ROOT / "data" / (name + ".json")).read_text())
CAT, TAX, LENS, LEGACY = map(data, ["catalog", "capability-taxonomy-v2", "controllability-lens", "capabilities"])
AGENTS, THEMES, CAPS = CAT["agents"], LEGACY["themes"], LEGACY["capabilities"]
MODES = ["native", "configurable", "integration-dependent", "custom-build-required", "unsupported", "unverified"]
WIDTHS = [(320, 740), (375, 812), (768, 900), (1024, 800), (1440, 1000)]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--url", default="http://127.0.0.1:4199/")
parser.add_argument("--chromium", required=True)
parser.add_argument("--screenshots", required=True)
parser.add_argument("--results", required=True)
parser.add_argument("--width", type=int, choices=[x[0] for x in WIDTHS])
parser.add_argument("--conflict-fixture",action="store_true",help="Isolated synthetic build only; never accepted vendor data")
parser.add_argument("--age-only",action="store_true",help="Targeted actual corpus age check and content screenshot")
args = parser.parse_args()
assert urlsplit(args.url).hostname in ("127.0.0.1", "localhost"), "Local build only"
screens = Path(args.screenshots)
screens.mkdir(parents=True, exist_ok=True)
results = {"base": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip(),
           "baseTree": subprocess.check_output(["git", "rev-parse", "HEAD^{tree}"], cwd=ROOT, text=True).strip(),
           "browserVersion": "", "syntheticConflictFixture": args.conflict_fixture, "checks": [], "screenshots": [], "errors": [], "externalRequests": []}
def check(label, run):
    try:
        observed = run()
        results["checks"].append({"check": label, "result": "pass", "observed": observed})
    except Exception as e:
        results["checks"].append({"check": label, "result": "fail", "error": str(e)})
        print("FAIL", label, str(e)[:500], flush=True)
def screenshot(page, name):
    path = screens / (name + ".png")
    page.screenshot(path=str(path), animations="disabled")
    results["screenshots"].append({"file": path.name, "sha256": hashlib.sha256(path.read_bytes()).hexdigest()})
def go(page, route):
    page.goto(args.url + route)
    page.locator("main").wait_for()
def overflow(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "Page-wide overflow"
def selector(page, name):
    return page.get_by_label(name, exact=True)
def profile(page, agent):
    go(page, "#atlas-v2/agent/" + agent["id"])
    expect(page.locator(".atlas-v2-heading h3")).to_have_text(agent["name"])
    expect(page.get_by_text("18 / 18 canonical capabilities visible.", exact=False)).to_be_visible()
    themes = page.locator("[data-theme]")
    assert themes.evaluate_all("(els)=>els.map(e=>e.dataset.theme)") == [t["id"] for t in THEMES]
    for t in THEMES:
        rows = page.locator(f'[data-theme="{t["id"]}"] [data-capability]')
        assert rows.evaluate_all("(els)=>els.map(e=>e.dataset.capability)") == [c["id"] for c in CAPS if c["themeId"] == t["id"]]
    overflow(page)
    return distribution(page, 18)
def distribution(page, n):
    # Independently count distinct rendered rows per mode, not number of paths.
    got = page.locator("[data-capability]").evaluate_all("""els=>els.map(e=>({
      id:e.dataset.capability, modes:[...e.querySelectorAll('[data-mode]')].map(g=>({
        mode:g.dataset.mode, active:[...g.querySelectorAll('.atlas-v2-path')].some(p=>! /^(Planned|Withdrawn)/.test(p.querySelector('.atlas-v2-chip')?.textContent??'')), unknown:g.dataset.mode==='unverified'
      }))}))""")
    assert len(got) == n
    counts = {m: sum(any(x["mode"] == m and (x["active"] or x["unknown"]) for x in r["modes"]) for r in got) for m in MODES}
    # Mode groups always qualify or explicitly indicate unverified.
    assert all(r["modes"] for r in got)
    tables = page.get_by_role("region", name="Canonical capability mode distribution")
    dist = tables.locator("tbody tr")
    assert dist.count() == 6
    visible, full = {}, {}
    for m in MODES:
        cells = tables.locator(f'[data-distribution-mode="{m}"] td').all_text_contents()
        full[m], visible[m] = map(int, cells[:2])
        assert 0 <= visible[m] <= n and 0 <= full[m] <= 18
    # Current display excludes planned and withdrawn; unresolved group can coexist.
    assert visible == counts, f"Mode distinct IDs disagreement: display {counts}, table {visible}"
    return {"rows": n, "modeFull": full, "modeVisible": visible, "overlap": sum(visible.values()) > n}
def filters(page):
    page.get_by_label("Canonical theme").select_option(THEMES[0]["id"])
    n = sum(c["themeId"] == THEMES[0]["id"] for c in CAPS)
    a = distribution(page, n)
    assert sum(a["modeFull"].values()) >= 18
    selector(page, "Implementation mode").select_option("unverified")
    got = page.locator("[data-capability]").count()
    if got:
        assert page.locator("[data-capability] [data-mode]:not([data-mode=unverified])").count() == 0
        distribution(page, got)
    page.get_by_role("button", name="Reset all filters").click()
    distribution(page, 18)
    selector(page, "Agent").select_option("hermes")
    expect(page.locator(".atlas-v2-heading h3")).to_have_text(next(a["name"] for a in AGENTS if a["id"]=="hermes"))
    assert page.locator("[data-capability]").count()==18
    selector(page, "Search agents").fill("zz-no-agent")
    expect(page.get_by_text("No matching agents. Reset category or search.")).to_be_visible()
    page.get_by_role("button", name="Reset all filters").click()
    overflow(page)
def domains(page):
    go(page, "#atlas-v2/domains")
    container = page.locator(".atlas-v2-domain-select")
    expect(container.get_by_role("button")).to_have_count(13)
    all_ids = []
    for d in TAX["domains"]:
        container.get_by_role("button", name=re.compile("^"+re.escape(d["name"])+r" \(")).click()
        ids = page.locator("[data-capability]").evaluate_all("(els)=>els.map(e=>e.dataset.capability)")
        expected = [l["id"] for l in TAX["leaves"] if l["domainId"] == d["id"]]
        assert ids == expected, (d["id"], ids, expected)
        all_ids += ids
        overflow(page)
    assert len(set(all_ids)) == 56
    container.get_by_role("button", name="Model / provider facet (1)", exact=True).click()
    assert page.locator("[data-capability]").evaluate_all("(els)=>els.map(e=>e.dataset.capability)") == [f["id"] for f in TAX["facets"]]
    go(page, "#atlas-v2/facet/"+TAX["facets"][0]["id"])
    expect(page.locator("[data-capability]")).to_have_count(1)
    return {"domains": 12, "leaves": 56, "facet": 1}
def comparison(page):
    go(page, "#atlas-v2/compare")
    page.get_by_role("button", name="Reset all filters").click()
    selector(page,"Taxonomy").select_option("canonical")
    page.get_by_role("button", name="Clear selection", exact=True).click()
    expect(page.get_by_text("Select at least one matching agent to compare.")).to_be_visible()
    page.get_by_role("checkbox", name=AGENTS[0]["name"], exact=True).check()
    table = page.get_by_role("region", name="Scrollable side-by-side capability comparison")
    expect(table.locator("thead th")).to_have_count(2)
    expect(table.locator("tbody tr")).to_have_count(18)
    page.get_by_role("button", name="Select all 21 agents").click()
    expect(table.locator("thead th")).to_have_count(22)
    expect(table.locator("tbody tr")).to_have_count(18)
    overflow(page)
    assert table.evaluate("e=>e.scrollWidth > e.clientWidth"), "All-agent matrix must have contained horizontal overflow"
    selector(page,"Taxonomy").select_option("granular")
    expect(table.locator("tbody tr")).to_have_count(57)
    overflow(page)
    selector(page,"Theme or domain").select_option("model-provider-facet")
    expect(table.locator("tbody tr")).to_have_count(1)
    selector(page,"Implementation mode").select_option("native")
    assert table.locator("[data-mode]:not([data-mode=native])").count()==0
    selector(page,"Evidence state").select_option("documented-direct")
    selector(page,"Lifecycle").select_option("released")
    selector(page,"Scope field").select_option("version")
    opts=selector(page,"Scope value").locator("option").all()
    if len(opts)>1: selector(page,"Scope value").select_option(index=1)
    overflow(page)
    page.get_by_role("button",name="Reset all filters").click()
    expect(table.locator("tbody tr")).to_have_count(57)
    return {"maxAgents":21,"canonicalTargets":18,"granularAndFacetTargets":57}
def controls(page):
    go(page,"#atlas-v2/controls")
    table = page.get_by_role("region",name="Scrollable control probe comparison")
    expect(table.locator("tbody tr")).to_have_count(7)
    for g in LENS["groups"]:
        selector(page,"Control group").select_option(g["id"])
        probe = next(p for p in LENS["probes"] if p["groupId"]==g["id"])
        expect(table.locator("tbody tr")).to_have_count(1)
        expect(table.locator("tbody tr")).to_have_attribute("data-probe",probe["id"])
        selector(page,"Control action").select_option(probe["action"])
        expect(table.locator("tbody tr")).to_have_attribute("data-control-action",probe["action"])
        link=table.get_by_role("link",name=re.compile("Open capability evidence:")).first
        link.click()
        expect(page.get_by_label("Exact control probe")).to_contain_text(probe["id"])
        expect(page.locator("#atlas-detail-heading")).to_be_focused()
        page.get_by_role("link",name="← Back to controllability").first.click()
        expect(table.locator("tbody tr")).to_have_attribute("data-probe",probe["id"])
        selector(page,"Control action").select_option("all")
        overflow(page)
    page.get_by_role("button",name="Reset all filters").click()
    expect(table.locator("tbody tr")).to_have_count(7)
    return {"groups":7,"typedProbeDrilldowns":7}
def continuity(page):
    go(page, "#atlas-v2/agent/openclaw")
    row=page.locator('[data-theme=continuity] [data-capability=state-recovery]')
    expect(row).to_contain_text("Deep Research recovery")
    link=row.get_by_role("link",name=re.compile("Open scoped path details")).first
    trigger=link.get_attribute("id")
    link.focus()
    link.press("Enter")
    expect(page.locator("#atlas-detail-heading")).to_contain_text("State recovery")
    expect(page.locator("#atlas-detail-heading")).to_be_focused()
    expect(page.locator(".atlas-v2-detail")).to_contain_text("Eligible research jobs resume across Gateway restarts.")
    expect(page.locator(".atlas-v2-detail")).to_contain_text("Eligibility details not specified in release note.")
    expect(page.locator('.atlas-v2-detail a[href="https://docs.openclaw.ai/releases/2026.11.10"]').first).to_be_visible()
    expect(page.locator(".atlas-v2-detail")).to_contain_text("not runtime")
    overflow(page)
    page.get_by_role("link",name="← Back to agent profile").first.click()
    expect(page.locator('[id="'+trigger+'"]')).to_be_focused()
    page.go_back()
    expect(page.locator("#atlas-detail-heading")).to_contain_text("State recovery")
    page.go_forward()
    expect(page.locator(".atlas-v2-heading h3")).to_contain_text("OpenClaw")
    go(page,"#atlas-v2/compare")
    page.get_by_role("button",name="Reset all filters").click()
    selector(page,"Taxonomy").select_option("canonical")
    page.get_by_role("button",name="Clear selection",exact=True).click()
    for aid in ["openclaw","hermes","dots"]:
        page.get_by_role("checkbox",name=next(a["name"] for a in AGENTS if a["id"]==aid),exact=True).check()
    selector(page,"Capability").select_option(json.dumps(["legacy","state-recovery"],separators=(",",":")))
    table=page.get_by_role("region",name="Scrollable side-by-side capability comparison")
    expect(table.locator("tbody tr")).to_have_count(1)
    for aid,txt in [("openclaw","Deep Research recovery"),("hermes","Reviewed partial research"),("dots","Checked — no qualifying evidence")]:
        link=table.get_by_role("link",name=f"Open capability evidence: {aid} · state-recovery")
        expect(link.locator("..")).to_contain_text(txt)
    selector(page,"Taxonomy").select_option("granular")
    selector(page,"Capability").select_option(json.dumps(["v2-leaf","task-resumption"],separators=(",",":")))
    expect(table.locator("tbody tr")).to_have_count(1)
    for aid,txt in [("openclaw","Deep Research job resumption"),("hermes","Reviewed partial research"),("dots","Checked — no qualifying evidence")]:
        expect(table.get_by_role("link",name=f"Open capability evidence: {aid} · task-resumption").locator("..")).to_contain_text(txt)
    table.get_by_role("link",name="Open capability evidence: hermes · task-resumption").click()
    expect(page.locator(".atlas-v2-detail")).to_contain_text("does not establish resumption of interrupted task work")
    expect(page.locator(".atlas-v2-detail")).to_contain_text("Unknown is not unsupported")
    page.get_by_role("link",name="← Back to comparison").first.click()
    expect(selector(page,"Capability")).to_have_value(json.dumps(["v2-leaf","task-resumption"],separators=(",",":")))
    expect(table.locator("thead th")).to_have_count(4)
    overflow(page)
    return {"exactOfficialSource":"https://docs.openclaw.ai/releases/2026.11.10","legacyVsLeaf":True,"contextBack":True}
def legacy_routes(page):
    go(page,"#capability/persistent-memory")
    expect(page.locator("main h2.detail-heading")).to_contain_text("Persistent memory")
    go(page,"#openclaw")
    page.get_by_role("link",name=re.compile("Open OpenClaw scoped Capability Atlas")).click()
    expect(page.locator(".atlas-v2-heading h3")).to_contain_text("OpenClaw")
    go(page,"#openclaw")
    release=next(r for r in data("releases")["entries"] if r["agentId"]=="openclaw" and r["status"]!="planned")
    go(page,"#agent/openclaw/release/"+release["id"])
    expect(page.locator('[id="release-'+release["id"]+'"]')).to_be_visible()
    page.get_by_role("button",name="Explore reported use cases").click()
    expect(page.locator("main > section h3")).to_contain_text("OpenClaw")
    page.get_by_role("button",name="Official releases & capabilities").click()
    expect(page.locator("main h2.detail-heading")).to_contain_text("OpenClaw")
    nav=page.get_by_role("navigation",name="Intelligence views")
    nav.get_by_role("button",name="Workflow Explorer").click()
    expect(page.locator("main h2.detail-heading")).to_have_text("From capabilities to workflows")
    overflow(page)
    for bad in ["#atlas-v2/agent/unknown","#atlas-v2/%ZZ","#atlas-v2/agent/openclaw/state-recovery/path/unknown","#atlas-v2/agent/%2Fetc","#atlas-v2/controls/unknown/openclaw"]:
        go(page,bad)
        expect(page.locator(".atlas-v2-heading h3")).to_be_visible()
        expect(page.locator(".atlas-v2-detail")).to_have_count(0)
        overflow(page)
    return {"invalidFallbacks":5}
def age_policy(page):
    # Exercise the accepted real corpus, not temporally modified data. The
    # controlled Date clock is explicit test input, not an observed recheck.
    go(page,"#atlas-v2/agent/openclaw")
    page.get_by_role("button",name="Reset all filters").click()
    policy=selector(page,"Evidence age display policy")
    expect(policy).to_have_value("")
    expect(page.locator(".atlas-v2-age-status")).to_contain_text("No age cutoff")
    clock=datetime(2027,4,10,12,0,tzinfo=timezone.utc)
    page.clock.set_fixed_time(clock)
    expect(policy.locator("option")).to_have_count(4)
    for cutoff in ("7","30","90"):
        policy.select_option(cutoff)
        expect(page.locator(".atlas-v2-age-status")).to_contain_text(f"Display cutoff: {cutoff} days")
    snapshot="2027-04-10T12:00:00.000Z"
    expect(page.locator(".atlas-v2-age-status")).to_contain_text(snapshot)
    row=page.locator('[data-capability=state-recovery]')
    expect(row.locator('[data-mode=unverified]')).to_contain_text("stale")
    expect(row.locator('[data-mode=native]')).to_have_count(0)
    assert page.locator('[data-capability] [data-mode]:not([data-mode=unverified])').count()==0
    count=distribution(page,18)
    assert count["modeVisible"]=={m:18 if m=="unverified" else 0 for m in MODES}
    # Clock advances but nonambient snapshot stays fixed across UI transitions.
    page.clock.set_fixed_time(datetime(2027,4,11,12,0,tzinfo=timezone.utc))
    row.get_by_role("link",name=re.compile("Open capability evidence:")).click()
    expect(page.locator(".atlas-v2-age-status")).to_contain_text(snapshot)
    expect(page.locator(".atlas-v2-detail")).to_contain_text("stale")
    expect(page.locator(".atlas-v2-detail")).to_contain_text("Current released support not established")
    expect(page.locator(".atlas-v2-detail")).to_contain_text("Research follow-up recorded at check:")
    expect(page.locator(".atlas-v2-detail")).to_contain_text("The disposition was subsequently independently reviewed")
    expect(page.locator(".atlas-v2-detail")).to_contain_text("Last successful completed check:")
    expect(page.locator('.atlas-v2-detail a[href="https://docs.openclaw.ai/releases/2026.11.10"]').first).to_be_visible()
    if args.age_only:
        page.locator("#atlas-detail-heading").evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
        screenshot(page,f"{page.viewport_size['width']}-stale-detail")
    page.get_by_role("link",name="← Back to agent profile").first.click()
    expect(policy).to_have_value("90")
    nav=page.get_by_role("navigation",name="Capability Atlas views")
    nav.get_by_role("button",name="Browse by domain").click()
    expect(page.locator(".atlas-v2-age-status")).to_contain_text(snapshot)
    for d in TAX["domains"]:
        page.locator(".atlas-v2-domain-select").get_by_role("button",name=re.compile("^"+re.escape(d["name"])+r" \(")).click()
        assert page.locator('[data-capability] [data-mode]:not([data-mode=unverified])').count()==0
    page.locator(".atlas-v2-domain-select").get_by_role("button",name="Model / provider facet (1)",exact=True).click()
    assert page.locator('[data-capability] [data-mode]:not([data-mode=unverified])').count()==0
    nav.get_by_role("button",name="Compare",exact=True).click()
    page.get_by_role("button",name="Select all 21 agents").click()
    selector(page,"Taxonomy").select_option("canonical")
    table=page.get_by_role("region",name="Scrollable side-by-side capability comparison")
    expect(table.locator("thead th")).to_have_count(22)
    expect(table.locator("tbody tr")).to_have_count(18)
    assert table.locator('[data-mode]:not([data-mode=unverified])').count()==0
    selector(page,"Taxonomy").select_option("granular")
    expect(table.locator("tbody tr")).to_have_count(57)
    assert table.locator('[data-mode]:not([data-mode=unverified])').count()==0
    expect(page.locator(".atlas-v2-age-status")).to_contain_text(snapshot)
    nav.get_by_role("button",name="Controllability").click()
    controls_table=page.get_by_role("region",name="Scrollable control probe comparison")
    expect(controls_table.locator("thead th")).to_have_count(22)
    expect(controls_table.locator("tbody tr")).to_have_count(7)
    assert controls_table.locator('[data-mode]:not([data-mode=unverified])').count()==0
    expect(page.locator(".atlas-v2-age-status")).to_contain_text(snapshot)
    overflow(page)
    page.get_by_role("button",name="Reset path filters").click()
    expect(policy).to_have_value("")
    expect(page.locator(".atlas-v2-age-status")).to_contain_text("No age cutoff")
    assert controls_table.locator('[data-mode]:not([data-mode=unverified])').count()>0
    nav.get_by_role("button",name="Agents",exact=True).click()
    expect(policy).to_have_value("")
    return {"clockSnapshot":snapshot,"cutoffs":[7,30,90],"all21CanonicalGranularControl":True,"lastSuccessPreserved":True,"researchFollowupLabel":True,"resetRestoresDefault":True}
def conflict_fixture(page):
    go(page,"#atlas-v2/agent/openclaw")
    row=page.locator('[data-capability=state-recovery]')
    expect(row).to_contain_text("SYNTHETIC QA CONFLICT")
    expect(row.locator('[data-mode=unverified]')).to_contain_text("Conflicting")
    expect(row.locator('[data-mode=native]')).to_have_count(0)
    expect(row.locator('[data-mode=unsupported]')).to_have_count(0)
    row.get_by_role("link",name=re.compile("Open capability evidence:")).click()
    expect(page.locator(".atlas-v2-detail")).to_contain_text("Conflicting")
    expect(page.locator(".atlas-v2-detail")).to_contain_text("Current released support not established")
    expect(page.locator(".atlas-v2-detail")).to_contain_text("SYNTHETIC QA CONFLICT")
    overflow(page)
    return "Synthetic mutually contradictory scoped path only; no vendor fact"
with sync_playwright() as p:
    for w,h in WIDTHS:
        if args.width and args.width != w: continue
        browser=p.chromium.launch(executable_path=args.chromium,args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu","--single-process"])
        results["browserVersion"]=browser.version
        context=browser.new_context(viewport={"width":w,"height":h},device_scale_factor=1)
        page=context.new_page()
        page.set_default_timeout(5000)
        page.on("pageerror",lambda e:results["errors"].append(str(e)))
        page.on("console",lambda msg:results["errors"].append(msg.text) if msg.type=="error" else None)
        def route_request(route):
            if urlsplit(route.request.url).netloc==urlsplit(args.url).netloc: route.continue_()
            else:
                results["externalRequests"].append(route.request.url); route.abort()
        page.route("**/*",route_request)
        if args.age_only:
            check(f"{w}/age-display-policy",lambda:age_policy(page))
            context.close()
            browser.close()
            continue
        if args.conflict_fixture:
            check(f"{w}/synthetic-conflict",lambda:conflict_fixture(page))
            page.locator("#atlas-detail-heading").first.evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
            screenshot(page,f"{w}-SYNTHETIC-conflict")
            context.close()
            browser.close()
            continue
        for a in AGENTS:
            check(f"{w}/profile/{a['id']}",lambda a=a:profile(page,a))
        check(f"{w}/profile-filters",lambda:(profile(page,next(a for a in AGENTS if a["id"]=="openclaw")),filters(page)))
        check(f"{w}/domains",lambda:domains(page))
        check(f"{w}/comparison",lambda:comparison(page))
        check(f"{w}/controls",lambda:controls(page))
        check(f"{w}/continuity",lambda:continuity(page))
        check(f"{w}/legacy-routes",lambda:legacy_routes(page))
        check(f"{w}/age-display-policy",lambda:age_policy(page))
        for name,route in [("profile","#atlas-v2/agent/openclaw"),("domains","#atlas-v2/domains"),("compare","#atlas-v2/compare"),("controls","#atlas-v2/controls"),("detail","#atlas-v2/agent/openclaw/state-recovery")]:
            go(page,route)
            target = {"profile":".atlas-v2-heading","domains":".atlas-v2-domain-select","compare":".atlas-v2-table-wrap:not(.distribution-wrap)","controls":".atlas-v2-table-wrap:not(.distribution-wrap)","detail":"#atlas-detail-heading"}[name]
            page.locator(target).first.evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
            screenshot(page,f"{w}-{name}")
        print(f"Finished {w}x{h}",flush=True)
        context.close()
        browser.close()
results["summary"]=dict(Counter(x["result"] for x in results["checks"]))
Path(args.results).write_text(json.dumps(results,indent=2)+"\n")
print(results["summary"],flush=True)
assert not results["errors"], results["errors"]
assert not results["externalRequests"], results["externalRequests"]
assert not results["summary"].get("fail"), "See individual failures in results"
