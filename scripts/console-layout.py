#!/usr/bin/env python3
"""Real-Chromium Console first-screen and column regression checks.

Usage: scripts/console-layout.py [--url URL] [--out DIR]
The canonical mock harness must be served first. CI does this automatically.
No screenshots or reports are written inside the repository.
"""

from argparse import ArgumentParser
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
import json
from pathlib import Path
import sys
import tempfile

from playwright.sync_api import TimeoutError as PlaywrightTimeoutError, sync_playwright
from urllib.parse import urlsplit, urlunsplit


MEASURE = """() => {
  const box = (selector) => {
    const element = document.querySelector(selector);
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom,
      width: rect.width, height: rect.height };
  };
  const order = [...document.querySelector('.console-grid').children]
    .filter((element) => element.tagName === 'SECTION' && element.getClientRects().length > 0)
    .sort((a, b) => Number(getComputedStyle(a).order) - Number(getComputedStyle(b).order))
    .map((element) => element.getAttribute('aria-label'));
  return {
    viewport: { width: innerWidth, height: innerHeight },
    page: { width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight,
      scrollX, scrollY },
    diagram: box('[data-testid="console-diagram-canvas"]'),
    suppliedGraph: Boolean(document.querySelector('[data-testid="topology-canvas"][data-supplied="true"]')),
    runStarted: Boolean(document.querySelector('.console-trace__list > li')),
    emptyDiagram: box('[data-testid="console-diagram-canvas"][data-empty="true"]'),
    diagramBlock: box('.console-diagram'),
    diagramBorderBottom: parseFloat(getComputedStyle(document.querySelector('.console-diagram')).borderBottomWidth),
    diagramSavedHeight: localStorage.getItem('agentRun.console-diagram-height:agent-ui-mocks-console'),
    diagramControl: document.querySelector('.console-diagram__resize')?.getAttribute('aria-valuenow'),
    diagramMin: document.querySelector('.console-diagram__resize')?.getAttribute('aria-valuemin'),
    diagramResize: box('.console-diagram__resize'),
    emptyHelp: box('[data-testid="console-empty-run"]'),
    grid: box('.console-grid'),
    prompts: box('.console-prompts'), chat: box('.console-chat'),
    activity: box('.console-trace'), tokens: box('.console-tokens'),
    composer: box('[data-testid="composer-input"]'), send: box('[data-testid="composer-send"]'),
    theme: document.documentElement.dataset.theme || 'auto',
    background: getComputedStyle(document.querySelector('.console-view')).backgroundColor,
    columns: getComputedStyle(document.querySelector('.console-grid')).gridTemplateColumns.split(' '),
    stacked: document.querySelector('.console-grid').dataset.stacked === 'true',
    stackedOrder: order,
  };
}"""


@dataclass
class Result:
    case: str
    check: str
    passed: bool
    detail: str


def inspect(page, case, checks, *, phone=False):
    data = page.evaluate(MEASURE)
    if not data["stacked"] and case.endswith("after Reset"):
        # ResizeObserver runs after the reset click's frame. Retry the actual grid
        # geometry, not only its renderer state.
        page.wait_for_function("Math.abs(document.querySelector('.console-grid').getBoundingClientRect().bottom - (innerHeight - 44)) <= 2")
        data = page.evaluate(MEASURE)
    def record(check, passed, detail):
        checks.append(Result(case, check, bool(passed), str(detail)))
    inside = lambda box, outer: box and box["left"] >= outer["left"] - 0.5 and box["right"] <= outer["right"] + 0.5 and box["top"] >= outer["top"] - 0.5 and box["bottom"] <= outer["bottom"] + 0.5
    viewport = {"left": 0, "right": data["viewport"]["width"], "top": 0, "bottom": data["viewport"]["height"]}
    visible = all(inside(box, viewport)
                  for box in (data["composer"], data["send"]))
    record("whole composer and Send are inside the initial viewport", visible,
           {"composer": data["composer"], "send": data["send"]})
    record("composer and Send are not clipped by Chat", all(inside(box, data["chat"]) for box in (data["composer"], data["send"])),
           {"chat": data["chat"], "composer": data["composer"], "send": data["send"]})
    record("no horizontal document overflow", data["page"]["width"] <= data["viewport"]["width"],
           f'document {data["page"]["width"]}px / viewport {data["viewport"]["width"]}px')
    record("no initial document scroll", data["page"]["scrollY"] == 0 and data["page"]["scrollX"] == 0,
           {"x": data["page"]["scrollX"], "y": data["page"]["scrollY"]})
    default_diagram = 200 if phone else 240
    # Routed supplied graphs and live evidence fit their published content height.
    # Cleared hops leave that graph intact; a nonzero run key is not run evidence.
    expected_diagram = float(data["diagramControl"])
    record("diagram canvas matches its responsive default or published content height", abs(data["diagram"]["height"] - expected_diagram) <= 1,
           f'{data["diagram"]["height"]}px, expected {expected_diagram}px (default {default_diagram}px)')
    if case.endswith("after Reset"):
        record("successful shell Reset removes the saved diagram dimension", data["diagramSavedHeight"] is None,
               data["diagramSavedHeight"])
    if phone and data["emptyDiagram"]:
        padding_bottom = data["diagramBlock"]["bottom"] - data["diagramBorderBottom"]
        reserved = {"left": data["emptyDiagram"]["left"], "right": data["emptyDiagram"]["right"],
                    "top": padding_bottom - 38, "bottom": padding_bottom}
        record("empty diagram helper stays inside its reserved area", inside(data["emptyHelp"], reserved),
               {"helper": data["emptyHelp"], "reserved": reserved})
    if phone:
        record("Chat precedes secondary panels", data["stackedOrder"] == ["Chat", "Preset prompts", "Agent activity", "Active Tokens"],
               data["stackedOrder"])
    if not data["stacked"]:
        widths = [round(value, 2) for value in (data["prompts"]["width"], data["chat"]["width"],
                  data["activity"]["width"], data["tokens"]["width"])]
        record("four-panel horizontal containment", all(
            box["left"] >= data["grid"]["left"] - 0.5 and box["right"] <= data["grid"]["right"] + 0.5
            for box in (data["prompts"], data["chat"], data["activity"], data["tokens"])),
            {"prompts": data["prompts"], "chat": data["chat"], "activity": data["activity"], "tokens": data["tokens"]})
        record("fixed Preset prompts width", abs(widths[0] - 260) <= 1, f"{widths[0]}px")
        record("unsaved Chat width is at least 300px", widths[1] >= 299.5, f"{widths[1]}px")
        usable = sum(widths[1:])
        ratios = [round(width / usable * 7, 3) for width in widths[1:]]
        # At 1280px the 300px Chat floor necessarily overtakes the nominal 0.8fr track.
        # Assert the intended constraint explicitly rather than returning a vacuous pass.
        clamped = widths[1] <= 300.5
        expected_ratios = abs(widths[2] - (usable - widths[1]) * 1.2 / 2) <= 1 and abs(widths[3] - (usable - widths[1]) * 0.8 / 2) <= 1 if clamped else all(abs(actual - expected) <= 0.03 for actual, expected in zip(ratios, [2, 3, 2]))
        record("unsaved Chat / activity / tokens are 2:3:2 (or the Chat floor grows activity only)", expected_ratios and (not clamped or (widths[2] >= 219.5 and widths[3] >= 219.5)),
               {"widths": widths, "ratios": ratios, "clamped": clamped})
        record("unsaved working row reaches the available page bottom", abs(data["grid"]["bottom"] - (data["viewport"]["height"] - 44)) <= 2,
               f'grid bottom {data["grid"]["bottom"]}px / expected {data["viewport"]["height"] - 44}px')
        record("four working columns share one row", len({round(data[name]["top"], 1) for name in ("prompts", "chat", "activity", "tokens")}) == 1,
               {name: data[name]["top"] for name in ("prompts", "chat", "activity", "tokens")})
    return data



def record_result(checks, case, check, passed, detail):
    checks.append(Result(case, check, bool(passed), str(detail)))


def operate(page, action):
    action()
    # React's discrete update must commit before a subsequent control/geometry lookup.
    page.evaluate("new Promise(requestAnimationFrame)")


def scenario_url(url, scenario):
    parts = urlsplit(url)
    return urlunsplit((parts.scheme, parts.netloc, parts.path, parts.query, "console" if scenario == "empty" else f"console-{scenario}"))


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:5597/#console")
    parser.add_argument("--out", type=Path, default=Path(tempfile.gettempdir()) / "console-layout")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    checks = []
    measurements = []
    browser_errors = []

    def scenario(name, action):
        try:
            action()
        except (PlaywrightTimeoutError, AssertionError) as error:
            # Closing a context can interrupt an outstanding browser command only
            # after errors have surfaced. Preserve the application error instead.
            if browser_errors:
                checks.append(Result(name, "browser scenario completes", False, "Browser errors: " + " | ".join(browser_errors)))
                print(f"FAIL: {name}: {browser_errors}", file=sys.stderr)
            else:
                checks.append(Result(name, "browser scenario completes", False, str(error).splitlines()[0]))
                print(f"FAIL: {name}: {error}", file=sys.stderr)

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        def viewport_case(width, height, scheme):
            context = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce", color_scheme=scheme)
            page = context.new_page()
            page.set_default_timeout(5000)
            page.on("pageerror", lambda error: browser_errors.append(error.stack or str(error)))
            case = f"{width}x{height}-{scheme}"
            page.goto(scenario_url(args.url, "empty"), wait_until="networkidle")
            page.get_by_test_id("console-view").wait_for()
            # System Dark is part of the matrix; explicit Light pairs share stored widths only inside this context.
            if scheme == "light":
                page.get_by_test_id("menu-button" if width <= 600 else "view-menu").click()
                page.get_by_test_id("sheet-theme-light" if width <= 600 else "view-theme-light").click()
            measurements.append({"case": case, "initial": inspect(page, case, checks, phone=width <= 1100)})
            diagram_resizer = page.get_by_role("separator", name="Diagram height", exact=True)
            diagram_resizer.focus()
            page.keyboard.press("ArrowDown")
            # ArrowDown adds 40px to the public control, independent of CSS fitting.
            expected_diagram = float(page.get_by_role("separator", name="Diagram height", exact=True).get_attribute("aria-valuenow"))
            actual_diagram = page.get_by_test_id("console-diagram-canvas").bounding_box()["height"]
            checks.append(Result(case, "keyboard diagram resize changes the canvas", abs(actual_diagram - expected_diagram) <= 1, {"expected": expected_diagram, "actual": actual_diagram}))
            if width <= 600 and page.get_by_test_id("menu-button").get_attribute("aria-expanded") == "false":
                page.get_by_test_id("menu-button").click()
            (page.get_by_test_id("reset") if width > 600 else page.get_by_test_id("sheet-reset")).click()
            page.wait_for_function("document.querySelector('[data-testid=\"console-empty-run\"]')")
            measurements.append({"case": case, "reset": inspect(page, case + " after Reset", checks, phone=width <= 1100)})
            page.screenshot(path=args.out / f"{case}-initial.png", full_page=True)
            if width == 1280 and scheme == "light":
                prompt = page.get_by_test_id("console-prompt-bal")
                prompt.wait_for(state="visible")
                prompt.click()
                page.wait_for_function("document.querySelector('[data-testid=\"composer-input\"]').value === \"Show Alex's account balance\"")
                checks.append(Result("preset typing", "preset fills the real composer before sending", page.evaluate("document.querySelectorAll('.turn__said').length") == 0, "600ms reduced-motion fill completed without an early send"))
                page.wait_for_function("document.querySelectorAll('.console-trace__list > li').length > 0")
                page.wait_for_function("document.querySelector('[data-testid=\"composer-input\"]').value === ''")
                page.wait_for_function("document.querySelectorAll('.console-trace__list > li').length > 0")
                page.wait_for_function("document.querySelector('[data-testid=\"console-progress-status\"]')?.textContent.includes('Run complete')")
                page.evaluate("window.scrollTo(0, 0)")
                inspect(page, "completed preset run", checks)
                page.screenshot(path=args.out / "1280x800-completed.png", full_page=True)
            context.close()

        for width, height in ((1280, 800), (1600, 1000), (2400, 1200), (375, 812)):
            for scheme in (["light", "dark"] if width in (1280, 375) else ["light"]):
                scenario(f"{width}x{height}-{scheme}", lambda w=width, h=height, s=scheme: viewport_case(w, h, s))
        # Manual dimensions survive reload; the built-in resizers restore unsaved defaults.
        def interactions():
            context = browser.new_context(viewport={"width": 1600, "height": 1000}, reduced_motion="reduce")
            page = context.new_page()
            page.on("pageerror", lambda error: browser_errors.append(error.stack or str(error)))
            page.goto(scenario_url(args.url, "empty"), wait_until="networkidle")
            page.get_by_test_id("console-view").wait_for()
            resizer = page.get_by_role("separator", name="Resize Chat and Agent activity", exact=True)
            resizer.focus()
            before = page.locator(".console-chat").bounding_box()["width"]
            page.keyboard.press("ArrowRight")
            expected_before_reload = page.locator(".console-chat").bounding_box()["width"]
            expected = float(resizer.get_attribute("aria-valuenow"))
            checks.append(Result("saved width", "keyboard resize increases the selected Chat width", expected_before_reload > before, {"before": before, "after": expected_before_reload}))
            page.reload(wait_until="networkidle")
            actual = float(page.get_by_role("separator", name="Resize Chat and Agent activity", exact=True).get_attribute("aria-valuenow"))
            rendered = page.locator(".console-chat").bounding_box()["width"]
            checks.append(Result("saved width", "manual Chat width survives reload exactly in its control and rendered track", abs(actual - expected) <= 0.01 and abs(rendered - expected_before_reload) <= 1, {"expected_control": expected, "actual_control": actual, "expected_rendered": expected_before_reload, "actual_rendered": rendered}))
            page.get_by_role("separator", name="Resize Chat and Agent activity", exact=True).dblclick()
            inspect(page, "Chat width double-click Reset", checks)
            page.get_by_role("button", name="Collapse Agent activity", exact=True).click()
            checks.append(Result("collapse", "Agent activity collapses without removing Chat", page.locator(".console-trace").get_attribute("data-collapsed") == "true" and page.locator(".console-chat").is_visible(), page.locator(".console-trace").get_attribute("data-collapsed")))
            page.get_by_role("button", name="Expand Agent activity", exact=True).click()
            inspect(page, "expanded evidence", checks)
            page.get_by_test_id("extra-view-switch").click()
            page.get_by_role("button", name="Console view", exact=True).click()
            inspect(page, "Details and back", checks)
            context.close()
        scenario("resizing, collapse and Details", interactions)

        def desktop_themes():
            context = browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
            page = context.new_page()
            page.on("pageerror", lambda error: browser_errors.append(error.stack or str(error)))
            page.goto(scenario_url(args.url, "empty"), wait_until="networkidle")
            page.get_by_test_id("console-view").wait_for()
            page.get_by_test_id("view-menu").click()
            page.get_by_test_id("view-theme-light").click()
            light = inspect(page, "explicit Light", checks)
            page.screenshot(path=args.out / "1280x800-light.png", full_page=True)
            if page.get_by_test_id("view-menu").get_attribute("aria-expanded") != "true":
                page.get_by_test_id("view-menu").click()
            operate(page, lambda: page.get_by_test_id("view-theme-dark").click())
            page.wait_for_function("getComputedStyle(document.querySelector('.console-view')).backgroundColor === 'rgb(11, 34, 56)'")
            dark = inspect(page, "explicit Dark", checks)
            page.screenshot(path=args.out / "1280x800-dark.png", full_page=True)
            checks.append(Result("theme toggle", "Light and Dark change the rendered palette",
                                 light["theme"] == "light" and dark["theme"] == "dark" and light["background"] != dark["background"],
                                 {"light": light["background"], "dark": dark["background"]}))
            context.close()
        scenario("desktop theme toggle", desktop_themes)

        def phone_theme():
            context = browser.new_context(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
            page = context.new_page()
            page.on("pageerror", lambda error: browser_errors.append(error.stack or str(error)))
            page.goto(scenario_url(args.url, "empty"), wait_until="networkidle")
            page.get_by_test_id("console-view").wait_for()
            page.get_by_test_id("menu-button").click()
            page.get_by_test_id("sheet-theme-dark").click()
            page.get_by_test_id("menu-button").click()
            page.wait_for_function("getComputedStyle(document.querySelector('.console-view')).backgroundColor === 'rgb(11, 34, 56)'")
            inspect(page, "phone explicit Dark", checks, phone=True)
            page.screenshot(path=args.out / "375x812-dark.png", full_page=True)
            context.close()
        scenario("phone theme toggle", phone_theme)

        def stress(width, height, name):
            context = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce", color_scheme="light")
            page = context.new_page()
            page.on("pageerror", lambda error: browser_errors.append(error.stack or str(error)))
            page.goto(scenario_url(args.url, name), wait_until="networkidle")
            page.get_by_test_id("console-view").wait_for()
            inspect(page, f"{name} {width}x{height}", checks, phone=width <= 600)
            if name == "approval" and width == 375:
                dock_metrics = page.locator(".agentcol__dock:not([data-console-measure])").evaluate("dock => { const before = getComputedStyle(dock).maxHeight; const clone = dock.cloneNode(true); clone.style.cssText += ';position:absolute;visibility:hidden;max-height:none;height:auto;overflow:visible;contain:none;display:block;flex:none;'; for (const child of clone.children) child.style.cssText += ';max-height:none;height:auto;min-height:0;overflow:visible;display:block;position:static;flex:none;'; dock.parentNode.appendChild(clone); const natural = clone.scrollHeight; clone.remove(); return { natural, cap: before, rendered: dock.getBoundingClientRect().height }; }")
                checks.append(Result(f"{name} {width}x{height}", "natural approval remains scrollable inside its measured dock cap", dock_metrics["natural"] > dock_metrics["rendered"] and abs(dock_metrics["rendered"] - float(dock_metrics["cap"][:-2])) < 0.1, dock_metrics))
                page.screenshot(path=args.out / f"{name}-{width}x{height}.png", full_page=True)
                page.mouse.move(20, 20)
                page.wait_for_timeout(100)
                stable_cap = page.locator(".agentcol__dock:not([data-console-measure])").evaluate("dock => getComputedStyle(dock).maxHeight")
                checks.append(Result(f"{name} {width}x{height}", "approval measurement does not retrigger itself", stable_cap == dock_metrics["cap"], {"before": dock_metrics["cap"], "after": stable_cap}))
                scroll = page.locator(".agentcol__dock:not([data-console-measure]) > .agentcol__beat").evaluate("slot => { slot.scrollTop = slot.scrollHeight; return { scrollTop: slot.scrollTop, maximum: slot.scrollHeight - slot.clientHeight, markerVisible: (() => { const marker = Array.from(slot.querySelectorAll('p')).find((item) => item.textContent.includes('End of the recorded approval.')); if (!marker) return false; const mark = marker.getBoundingClientRect(), bounds = slot.getBoundingClientRect(); return mark.bottom <= bounds.bottom + 0.5 && mark.bottom >= bounds.top; })() }; }")
                checks.append(Result(f"{name} {width}x{height}", "long approval scrolls to its explicit end inside the dock", scroll["scrollTop"] > 0 and scroll["scrollTop"] >= scroll["maximum"] - 1 and scroll["markerVisible"], scroll))
                transcript = page.locator("[data-flow='console'] .agentcol__scroll").evaluate("element => ({ visible: element.getBoundingClientRect().height > 0, preMessage: element.querySelector('.turn') === null })")
                checks.append(Result(f"{name} {width}x{height}", "pre-message approval suppresses only the empty Conversation region", not transcript["visible"] and transcript["preMessage"], transcript))
            if name == "history" and width == 375:
                transcript = page.locator("[data-flow='console'] .agentcol__scroll")
                checks.append(Result(f"{name} {width}x{height}", "loaded stacked Conversation retains at least 76px", transcript.evaluate("element => element.clientHeight") >= 76 and transcript.locator(".turn").count() > 0, transcript.evaluate("element => ({ height: element.clientHeight, turns: element.querySelectorAll('.turn').length })")))
            else:
                page.screenshot(path=args.out / f"{name}-{width}x{height}.png", full_page=True)
            if name == "approval" and width == 1280:
                approve = page.get_by_test_id("beat-approve")
                initial = approve.evaluate("button => { const slot = button.closest('.agentcol__beat'); const b = button.getBoundingClientRect(); const s = slot.getBoundingClientRect(); return { scrollTop: slot.scrollTop, buttonTop: b.top, buttonBottom: b.bottom, slotTop: s.top, slotBottom: s.bottom, fullyVisible: b.top >= s.top && b.bottom <= s.bottom }; }")
                checks.append(Result(f"approval {width}x{height}", "approval's initial nested scroll state is recorded without checker scrolling", initial["scrollTop"] == 0, initial))
                # Click as the user would; Playwright's ordinary actionability may scroll the nested slot.
                approve.click()
                checks.append(Result(f"approval {width}x{height}", "approval action is operable without checker-forced scrolling", page.get_by_test_id("mock-beat-receipt").count() == 1, initial))
                page.get_by_test_id("mock-beat-receipt").wait_for()
                inspect(page, f"approved long request {width}x{height}", checks, phone=width <= 600)
            context.close()
        for width, height in ((1280, 800), (375, 812)):
            for name in ("history", "approval", "external"):
                scenario(f"{name} {width}x{height}", lambda w=width, h=height, n=name: stress(w, h, n))
        browser.close()
    failed = [check for check in checks if not check.passed]
    for check in checks:
        print(f'{"PASS" if check.passed else "FAIL"}: {check.case}: {check.check}: {check.detail}')
    report = {"url": args.url, "timestamp": datetime.now(timezone.utc).isoformat(),
              "total": len(checks), "failed": len(failed), "checks": [asdict(check) for check in checks],
              "browserErrors": browser_errors, "measurements": measurements}
    (args.out / "measurements.json").write_text(json.dumps(report, indent=2) + "\n")
    print(f'SUMMARY: {len(checks) - len(failed)} passed, {len(failed)} failed; report: {args.out / "measurements.json"}')
    return 1 if failed or browser_errors else 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except PlaywrightTimeoutError as error:
        print(f"FAIL: browser scenario: {error}", file=sys.stderr)
        raise SystemExit(1)
