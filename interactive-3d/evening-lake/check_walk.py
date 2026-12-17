from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, time, hashlib, shutil, json

root = Path(__file__).resolve().parent
dest = Path(sys.argv[1])
source = root / "夕凪-实时漫游.html"
errors = []
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="msedge", headless=True)
    p = b.new_page(offline=True, viewport={"width": 1366, "height": 820}, has_touch=False)
    p.on("pageerror", lambda e: errors.append(str(e)[:320]))
    p.goto(source.as_uri())
    p.wait_for_function("room.ready")
    p.set_default_timeout(4000)

    def S():
        return p.evaluate("room.status()")

    def goto(t):
        p.locator("#time").evaluate('(e,k)=>{e.value=k;e.dispatchEvent(new Event("input"))}', t)
        p.wait_for_timeout(230)
        assert S()["time"] == t

    def screen(name):
        p.screenshot(path=str(dest / (name + ".jpg")), quality=94)

    def press(key, ms):
        p.keyboard.down(key)
        p.wait_for_timeout(ms)
        p.keyboard.up(key)

    def we(s):
        p.locator("[data-w=" + s + "]").click()
        p.wait_for_timeout(840)

    assert "WASD" in p.locator("#tip").text_content(), "desktop tip should be keyboard"
    p.keyboard.press("h")
    p.wait_for_timeout(1000)
    assert float(p.locator("#restore").evaluate("e=>getComputedStyle(e).opacity")) <= 0.05, (
        "immersion should hide entire UI"
    )
    p.keyboard.press("h")
    p.wait_for_timeout(310)
    goto(1420)
    p.keyboard.press("Space")
    p.wait_for_timeout(2330)
    p.keyboard.press("Space")
    assert S()["time"] < 40 and not S()["running"]
    print("midnight OK", S())
    p.locator("#help").click()
    screen("help")
    p.locator("#hot button").nth(1).click()
    assert abs(S()["z"] - 0.9) < 0.01
    goto(1330)
    screen("lakeNight")
    we("rain")
    screen("rainNight")
    we("snow")
    p.keyboard.press("1")
    screen("snowNight")
    p.keyboard.press("5")
    screen("lampNight")
    p.keyboard.press("l")
    p.wait_for_timeout(685)
    screen("unlit")
    p.locator("#lamp").dblclick()
    p.wait_for_timeout(510)
    assert S()["lamp"] is None and S()["light"] > 0.9
    we("clear")
    goto(372)
    p.keyboard.press("r")
    screen("dawn")
    goto(1150)
    screen("after")
    goto(1055)
    press("d", 900)
    press("w", 1900)
    a = S()
    print("walkway", a)
    assert a["x"] > 1.01 and a["z"] < 2.76
    screen("walkway")
    press("a", 900)
    press("w", 1590)
    assert 0.37 < S()["z"] < 1.2, S()
    print("to window", S())
    screen("walkToLake")
    p.keyboard.press("r")
    press("q", 380)
    assert S()["y"] < 1.15
    press("e", 600)
    assert S()["y"] > 1.46
    p.mouse.move(660, 320)
    p.mouse.wheel(0, -235)
    p.wait_for_timeout(100)
    assert S()["zoom"] < 0.90
    p.keyboard.press("r")
    p.locator("#collapse").click()
    assert not p.locator("#panel").is_visible()
    p.locator("#expand").click()
    assert p.locator("#panel").is_visible()
    p.mouse.dblclick(587, 346)
    p.wait_for_timeout(200)
    lock = p.evaluate("!!document.pointerLockElement")
    print("pointer lock:", lock)
    p.evaluate("document.exitPointerLock()")
    p.close()
    p = b.new_page(offline=True, viewport={"width": 390, "height": 780}, has_touch=True, is_mobile=True)
    p.on("pageerror", lambda e: errors.append(str(e)[:320]))
    p.goto(source.as_uri())
    p.wait_for_function("room.ready")
    bb = p.locator("#stick").bounding_box()
    assert bb
    old = S()
    cdp = p.context.new_cdp_session(p)

    def finger(i, x, y):
        return {"x": x, "y": y, "id": i}

    def touch(t, points):
        cdp.send("Input.dispatchTouchEvent", {"type": t, "touchPoints": points})

    x = bb["x"] + bb["width"] / 2
    y = bb["y"] + bb["height"] / 2
    touch("touchStart", [finger(1, x, y)])
    touch("touchStart", [finger(1, x, y), finger(2, 280, 293)])
    touch("touchMove", [finger(1, x, y - 37), finger(2, 187, 312)])
    p.wait_for_timeout(390)
    touch("touchEnd", [])
    p.wait_for_timeout(120)
    s = S()
    assert s["z"] < old["z"] - 0.12 and abs(s["yaw"] - old["yaw"]) > 0.12, (s, old)
    p.wait_for_timeout(330)
    assert abs(S()["z"] - s["z"]) < 0.02
    print("simultaneous touch movement + look and release OK", s["yaw"], s["z"])
    screen("touched")
    assert not errors, errors
    b.close()
