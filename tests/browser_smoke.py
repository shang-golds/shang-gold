from playwright.sync_api import sync_playwright
import os

ROOT = os.environ.get("SHANG_TEST_URL", "http://127.0.0.1:3100")
with sync_playwright() as p:
  browser = p.chromium.launch(executable_path=os.environ.get("SHANG_CHROMIUM_PATH"), args=["--no-sandbox", "--disable-dev-shm-usage"])
  for device, settings in [("desktop", {"viewport": {"width": 1440, "height": 1000}}), ("iphone", p.devices["iPhone 13"])]:
    errors = []
    context = browser.new_context(**settings)
    page = context.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    assert context.request.get(ROOT+"/api/dashboard").status == 401
    assert context.request.get(ROOT+"/api/transactions").status == 401
    page.goto(ROOT)
    page.get_by_role("heading", name="Welcome back.").wait_for()
    assert "Sample preview only" in page.locator("body").inner_text()
    page.get_by_label("Investor number").fill("9001")
    page.get_by_label("PIN", exact=True).fill("9999")
    page.get_by_role("button", name="Sign in").click()
    page.get_by_role("alert").get_by_text("Invalid investor number or PIN.").wait_for()
    page.get_by_label("PIN", exact=True).fill("2468")
    page.get_by_role("button", name="Sign in").click()
    page.get_by_role("heading", name="Portfolio overview").wait_for()
    for value in ["231.00 g", "$22,273.02", "$96.42", "3.60 g"]:
      page.get_by_text(value, exact=(value != "$96.42")).first.wait_for()
    page.get_by_role("img", name="Gold balance by month").wait_for()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert page.locator('link[rel="manifest"]').get_attribute("href") == "/manifest.json"
    manifest = context.request.get(ROOT+"/manifest.json").json()
    assert manifest["display"] == "standalone" and manifest["start_url"] == "/"
    assert all(context.request.get(ROOT+icon["src"]).ok for icon in manifest["icons"])
    assert context.request.get(ROOT+"/logo.png").ok
    page.screenshot(path=f"/tmp/shang-{device}.png", full_page=True, animations="disabled")
    page.get_by_role("button", name="Performance").click()
    page.get_by_role("heading", name="Portfolio performance").wait_for()
    page.get_by_role("button", name="Profits").click()
    page.get_by_role("img", name="Monthly profit credits").wait_for()
    page.get_by_role("button", name="3M", exact=True).click()
    assert page.get_by_role("button", name="3M", exact=True).get_attribute("aria-pressed") == "true"
    month = page.get_by_label("Inspect month")
    assert month.locator("option").count() == 3
    month.select_option(index=0)
    page.get_by_role("button", name="Activity", exact=True).click()
    page.get_by_role("heading", name="All transactions").wait_for()
    for value,count in [("all",10),("deposit",4),("withdrawal",1),("profit",5),("other",0)]:
      page.get_by_label("Filter by type").select_option(value)
      assert page.get_by_role("listitem").count() == count, value
    page.get_by_role("button", name="Refresh account").click()
    page.get_by_role("button", name="Refresh account").wait_for()
    page.get_by_role("button", name="Profile").click()
    page.get_by_text("Alex Morgan", exact=True).wait_for()
    page.get_by_role("button", name="Sign out").click()
    page.get_by_role("heading", name="Welcome back.").wait_for()
    assert context.request.get(ROOT+"/api/dashboard").status == 401
    assert context.request.get(ROOT+"/api/transactions").status == 401
    assert not errors, errors
    context.close()
    print(device, "login, invalid PIN, four tabs, balances, price, profit, chart controls, filters, refresh, logout, manifest and icons passed")
  browser.close()
