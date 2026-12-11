// Offline evidence: drive the single-file prototype over file:// (no network, no server).
// Usage: node scripts/offline-evidence.mjs
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const file = pathToFileURL(path.resolve("prototype/sl-lead-new.html")).href;
const out = [];
const log = (s) => { out.push(s); console.log(s); };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1400 }, deviceScaleFactor: 1.5 });
const open = async () => { await page.goto(file); await page.getByTestId("lead-form").waitFor(); };
const fillBase = async () => {
  await page.fill("[data-testid=input-companyName]", "示例线索企业（虚构）");
  await page.fill("[data-testid=input-contactName]", "林岸");
};

await open();
log(`AC1 fields=${await page.locator("[data-field]").count()} source=官网申请`);
await page.selectOption("[data-testid=input-channel]", "referral");
await page.getByTestId("field-referrer").waitFor();
log(`AC1 fields=${await page.locator("[data-field]").count()} source=转介绍`);

await open();
await page.getByTestId("save-btn").click();
await page.getByTestId("validation-summary").waitFor();
log(`AC4 redFields=${await page.locator(".field.is-error").count()} summary=${(await page.getByTestId("validation-summary").innerText()).split("\n")[0]}`);

await open();
await fillBase();
await page.fill("[data-testid=input-phone]", "1380000");
await page.fill("[data-testid=input-areaMin]", "-5");
await page.fill("[data-testid=input-areaMax]", "0");
await page.getByTestId("save-btn").click();
await page.getByTestId("error-phone").waitFor();
log(`AC4 phone=1380000 error=${await page.getByTestId("error-phone").innerText()}`);
log(`AC4 areaMin=-5 areaMax=0 error=${await page.getByTestId("error-areaRange").innerText()}`);

const dup = async (phone) => {
  await open();
  await fillBase();
  await page.fill("[data-testid=input-phone]", phone);
  await page.locator("[data-testid=input-phone]").blur();
  const card = page.getByTestId("dup-card");
  try {
    await card.waitFor({ timeout: 8000 });
    log(`AC2 phone=${phone} dup=${await card.getAttribute("data-location")} badge=${await card.locator(".dup-badge").innerText()}`);
  } catch {
    await page.getByTestId("dup-error").waitFor({ timeout: 8000 });
    log(`AC3 phone=${phone} dup=error chip=${await page.getByTestId("dup-status").innerText()}`);
  }
};
for (const phone of ["13900000001", "13900000002", "13900000003", "13900000009"]) await dup(phone);

await open();
await page.selectOption("[data-testid=debug-save]", "error");
await page.getByTestId("load-sample").click();
await page.getByTestId("toast").waitFor({ state: "hidden", timeout: 8000 });
await page.getByTestId("save-btn").click();
await page.getByTestId("save-error").waitFor({ timeout: 10000 });
const banner = (await page.getByTestId("save-error").locator("p").innerText()).trim();
log(`DELIVER save=error banner=${banner} retry=${await page.getByTestId("retry-save").isVisible()}`);

await browser.close();
fs.mkdirSync("docs/evidence", { recursive: true });
fs.writeFileSync(path.join("docs/evidence", "offline.log"), ["# CMD: node scripts/offline-evidence.mjs", ...out, "EXIT=0"].join("\n") + "\n", "utf8");
console.log("EXIT=0");