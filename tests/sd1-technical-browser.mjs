import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox"],
});

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto(base + "/engineering");
  await page.getByRole("heading", { name: "Engineering Design", exact: true }).waitFor();
  const topic = page.getByRole("button", { name: "CAD drawings and models", exact: true });
  await topic.click();
  assert.equal(await topic.getAttribute("aria-pressed"), "true");
  const design = page.getByRole("region", { name: "Current SolidWorks assembly", exact: true });
  assert.equal(await design.locator("img").count(), 4);
  const all = page.getByRole("button", { name: "All design records", exact: true });
  await all.click();
  await page.getByRole("button", { name: "Design specifications", exact: true }).click();
  const specification = page.locator(".knowledge-card").filter({ hasText: /25,000 lbf|25 kips/ }).first();
  await specification.getByRole("link", { name: "Open technical record" }).click();
  await page.getByText(/25,000 lbf|25 kips/).first().waitFor();

  await page.goto(base + "/calculations");
  await page.getByRole("heading", { name: "Engineering Calculations", exact: true }).waitFor();
  const calculator = page.locator(".wheel-calculator").first();
  await calculator.getByRole("combobox").selectOption("metric");
  await calculator.getByLabel("Vehicle speed (km/h)", { exact: true }).fill("160");
  await calculator.getByLabel("Effective wheel diameter (mm)", { exact: true }).fill("915");
  await page.getByText("927.68 RPM", { exact: false }).waitFor();
  await page.getByRole("link", { name: /hydraulic cylinder/i }).first().click();
  await page.getByText(/650 psi/).first().waitFor();
  await page.getByText(/487 psi/).first().waitFor();

  await page.goto(base + "/progress");
  await page.getByRole("heading", { name: "Project Timeline", exact: true }).waitFor();
  await page.locator(".progress-milestones").getByText("Dec 7, 2026", { exact: true }).waitFor();
  const roadmap = page.locator("#progress-roadmap");
  assert.equal(await roadmap.locator("article").count(), 6);
  await roadmap.getByText("Planned work", { exact: true }).first().click();
  assert.ok(await roadmap.getByRole("list").first().isVisible());

  await page.goto(base + "/testers");
  await page.getByRole("link", { name: "UTCRS freight bearing research", exact: true }).click();
  await page.waitForURL("**/testers/sd1-freight-test-context");
  await page.getByRole("heading", { name: "UTCRS freight bearing research", exact: true }).waitFor();

  await page.setViewportSize({ width: 390, height: 844 });
  for (const [url, heading] of [
    ["/engineering", "Engineering Design"],
    ["/calculations", "Engineering Calculations"],
    ["/progress", "Project Progress"],
    ["/bearings", "Passenger Bearing Research"],
    ["/suspension", "Primary Suspension Research"],
    ["/testers", "Passenger bearing testers"],
    ["/resources", "Documents & image gallery"],
  ]) {
    await page.goto(base + url);
    await page.getByRole("heading", { name: heading, exact: true }).waitFor();
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `${url} fits the mobile viewport`,
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS: design topic filters, source CAD views, technical and test equipment detail routes, metric shaft speed, updated pressure cases, December timeline, six roadmap stages, and mobile technical pages.",
  );
} finally {
  await browser.close();
}
