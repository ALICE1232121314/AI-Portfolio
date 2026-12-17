from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, json, time, shutil, hashlib, os

folder = Path(__file__).resolve().parent
file = folder / "夕凪-实时漫游.html"
assert file.exists(), "Missing live viewer"
dest = Path(sys.argv[1])
dest.mkdir(exist_ok=True, parents=True)
pagefile = dest / "standalone.html"
shutil.copyfile(file, pagefile)
print(hashlib.sha256(pagefile.read_bytes()).hexdigest())
with sync_playwright() as pw:
    b = pw.chromium.launch(
        channel="msedge", headless=True, args=["--disable-background-timer-throttling"]
    )
    p = b.new_page(offline=True, viewport={"width": 1440, "height": 880}, accept_downloads=True)
    errors = []
    req = []
    p.on("pageerror", lambda e: errors.append(str(e)[:500]))
    p.on(
        "console",
        lambda msg: print(msg.type, msg.text[:950]) if msg.type in ["error", "warning"] else None,
    )
    p.on("request", lambda r: req.append(r.url[:60]) if r.url.startswith("http") else None)
    p.goto(pagefile.as_uri())
    p.set_default_timeout(7500)
    try:
        p.wait_for_function("window.room?.ready")
    except:
        print("Startup failed", errors, p.locator("body").inner_text()[:260])
        raise

    def S():
        return p.evaluate("room.status()")

    def cap(n):
        p.wait_for_timeout(220)
        p.screenshot(path=str(dest / (n + ".jpg")), quality=94)

    def tod(n):
        p.locator("#time").evaluate(
            '(e,n)=>{e.value=n;e.dispatchEvent(new Event("input",{bubbles:true}))}', n
        )
        p.wait_for_timeout(150)

    def weather(k):
        p.locator('[data-w="' + k + '"]').click()
        p.wait_for_timeout(740)
        assert S()["weather"] == k

    assert not p.locator("video").count()
    print("start", S())
    cap("start")
    a = S()
    p.keyboard.down("w")
    p.wait_for_timeout(395)
    p.keyboard.up("w")
    assert S()["z"] < a["z"] - 0.14, (S(), a)
    p.mouse.move(623, 332)
    p.mouse.down()
    p.mouse.move(874, 304, steps=9)
    p.mouse.up()
    assert abs(S()["yaw"] - a["yaw"]) > 0.15
    p.keyboard.press("r")
    cap("reset")
    assert abs(S()["z"] - a["z"]) < 0.01
    tod(720)
    cap("day")
    assert S()["time"] == 720
    tod(1390)
    cap("night")
    assert S()["time"] == 1390
    tod(523)
    weather("rain")
    cap("rain")
    p.keyboard.press("2")
    cap("window")
    p.keyboard.press("5")
    cap("back")
    weather("snow")
    p.keyboard.press("1")
    cap("snow")
    weather("cloud")
    cap("cloud")
    weather("clear")
    tod(1060)
    p.keyboard.press("3")
    cap("table")
    p.keyboard.press("4")
    cap("music")
    p.keyboard.press("1")
    p.locator("#run").click()
    p.wait_for_timeout(900)
    assert S()["time"] != 1060
    p.locator("#run").click()
    p.locator("#lamp").click()
    assert S()["lamp"] == True
    p.locator("#lamp").click()
    assert S()["lamp"] == False
    p.locator("#immersive").click()
    cap("clean")
    p.keyboard.press("h")
    p.locator("#full").click()
    p.wait_for_function("!!document.fullscreenElement")
    p.locator("#full").click()
    with p.expect_download() as d:
        p.locator("#save").click()
    d.value.save_as(str(dest / "capture.png"))
    p.set_viewport_size({"width": 491, "height": 833})
    cap("portrait")
    p.set_viewport_size({"width": 375, "height": 667})
    cap("narrow")
    p.set_viewport_size({"width": 1280, "height": 800})
    p.wait_for_timeout(850)
    print("end", S())
    print(errors, req)
    assert not errors and not req and S()["gl"] == 0
    b.close()
