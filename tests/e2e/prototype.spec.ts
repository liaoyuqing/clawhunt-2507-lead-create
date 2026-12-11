import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const SHOT_DIR = "docs/screenshots";
const EVID_DIR = "docs/evidence";
const rows: string[] = [];
let consoleErrors: string[] = [];

test.beforeAll(() => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  fs.mkdirSync(EVID_DIR, { recursive: true });
});

test.beforeEach(({ page }) => {
  consoleErrors = [];
  page.on("pageerror", (e) => consoleErrors.push("pageerror: " + String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push("console: " + m.text());
  });
});

test.afterEach(() => {
  expect(consoleErrors, "浏览器控制台不应有错误").toEqual([]);
});

test.afterAll(() => {
  const header = "# 字段：AC 编号 | 状态项 | 期望 | 实测 | 证据文件";
  fs.writeFileSync(path.join(EVID_DIR, "ac-states.log"), [header, ...rows].join("\n") + "\n", "utf8");
  const shots = fs
    .readdirSync(SHOT_DIR)
    .filter((f) => f.endsWith(".png"))
    .sort()
    .map((f) => {
      const st = fs.statSync(path.join(SHOT_DIR, f));
      return `${f} | ${st.size} bytes`;
    });
  fs.writeFileSync(path.join(EVID_DIR, "screenshots.txt"), ["# 文件名 | 字节数", ...shots].join("\n") + "\n", "utf8");
});

async function shot(page: Page, name: string) {
  await page.screenshot({ path: path.join(SHOT_DIR, name), fullPage: false });
  return `docs/screenshots/${name}`;
}

function record(ac: string, item: string, expected: string, actual: string, file: string) {
  const clean = actual.replace(/\s+/g, " ").trim();
  rows.push(`${ac} | ${item} | ${expected} | ${clean} | ${file}`);
  expect(clean, `${ac} ${item}`).toBe(expected);
}

function recordRe(ac: string, item: string, pattern: RegExp, actual: string, file: string) {
  const clean = actual.replace(/\s+/g, " ").trim();
  rows.push(`${ac} | ${item} | ${pattern.source} | ${clean} | ${file}`);
  expect(clean, `${ac} ${item}`).toMatch(pattern);
}

async function fillRequired(page: Page) {
  await page.fill("[data-testid=input-contactName]", "林岸");
  await page.selectOption("[data-testid=input-channel]", "website");
  await page.selectOption("[data-testid=input-spaceType]", "office");
  await page.fill("[data-testid=input-areaMin]", "120");
  await page.fill("[data-testid=input-areaMax]", "180");
  await page.fill("[data-testid=input-moveInDate]", "2027-03");
  await page.selectOption("[data-testid=input-budgetRange]", "30to50");
}

async function checkPhone(page: Page, phone: string) {
  await page.fill("[data-testid=input-companyName]", "示例线索企业（虚构）");
  await page.fill("[data-testid=input-phone]", phone);
  await page.locator("[data-testid=input-phone]").blur();
}

test.describe.serial("SL-LEAD-NEW 可点击原型", () => {
  test("AC1 13 个字段齐全，转介绍人为条件字段", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("lead-form")).toBeVisible();
    await page.getByTestId("load-sample").click();
    await expect(page.getByTestId("toast")).toContainText("已载入");
    await expect(page.getByTestId("toast")).toBeHidden({ timeout: 6000 });

    const visible = await page.locator("[data-field]").count();
    record("AC-1", "默认可见字段数（来源=官网申请）", "12", String(visible), "docs/screenshots/01-form-default.png");
    const chip = await page.getByTestId("field-count").innerText();
    record("AC-1", "字段计数徽标", "可见 12 / 规格 13", chip, "docs/screenshots/01-form-default.png");
    const referrerCount = await page.getByTestId("field-referrer").count();
    record("AC-1", "非转介绍来源时转介绍人字段数量", "0", String(referrerCount), "docs/screenshots/01-form-default.png");
    await shot(page, "01-form-default.png");

    await page.selectOption("[data-testid=input-channel]", "referral");
    await expect(page.getByTestId("field-referrer")).toBeVisible();
    const visibleReferral = await page.locator("[data-field]").count();
    record("AC-1", "来源=转介绍时可见字段数", "13", String(visibleReferral), "docs/screenshots/02-form-referral.png");

    await page.getByTestId("referrer-input").click();
    await page
      .locator("[data-testid=referrer-list] button")
      .filter({ hasText: "云栖文创" })
      .click();
    const referrerValue = await page.getByTestId("referrer-input").inputValue();
    record("AC-1", "转介绍人选中值", "云栖文创（虚构）", referrerValue, "docs/screenshots/02-form-referral.png");
    await page.getByTestId("referrer-input").click();
    await expect(page.getByTestId("referrer-list")).toBeVisible();
    await shot(page, "02-form-referral.png");
  });

  test("AC2-公海 命中后显示疑似重复卡片并提供直接领取", async ({ page }) => {
    await page.goto("/");
    await checkPhone(page, "13900000001");
    await expect(page.getByTestId("dup-checking")).toBeVisible();
    const file03 = await shot(page, "03-dup-checking.png");
    record("AC-2", "查重请求中状态", "true", "true", file03);

    const card = page.getByTestId("dup-card");
    await expect(card).toHaveAttribute("data-location", "public");
    const badge = await card.locator(".dup-badge").innerText();
    record("AC-2", "公海命中标签", "公海", badge, "docs/screenshots/04-dup-public.png");
    const owner = await card.locator(".dup-rows dd").first().innerText();
    record("AC-2", "公海命中当前负责人", "未分配", owner, "docs/screenshots/04-dup-public.png");
    const claimVisible = await page.getByTestId("action-claim").isVisible();
    record("AC-2", "公海处理方式按钮", "true", String(claimVisible), "docs/screenshots/04-dup-public.png");
    await shot(page, "04-dup-public.png");

    await page.getByTestId("action-claim").click();
    await expect(page.getByTestId("action-claim")).toHaveText("已领取");
    const toast = await page.getByTestId("toast").innerText();
    record("AC-2", "直接领取后提示", "已领取该线索，当前负责人变更为我", toast, "docs/screenshots/05-dup-claimed.png");
    await shot(page, "05-dup-claimed.png");
  });

  test("AC2-私海 命中后提示已有负责人并可申请协同", async ({ page }) => {
    await page.goto("/");
    await checkPhone(page, "13900000002");
    const card = page.getByTestId("dup-card");
    await expect(card).toHaveAttribute("data-location", "private", { timeout: 6000 });
    const badge = await card.locator(".dup-badge").innerText();
    record("AC-2", "私海命中标签", "他人私海", badge, "docs/screenshots/06-dup-private.png");
    const owner = await card.locator(".dup-rows dd").first().innerText();
    record("AC-2", "私海命中当前负责人", "周野", owner, "docs/screenshots/06-dup-private.png");
    const note = await card.locator(".dup-note").first().innerText();
    record("AC-2", "私海处理提示", "已有负责人，可申请协同，由负责人确认后共同跟进。", note, "docs/screenshots/06-dup-private.png");
    await shot(page, "06-dup-private.png");

    await page.getByTestId("action-collab").click();
    await expect(page.getByTestId("collab-modal")).toBeVisible();
    await shot(page, "07-dup-collab.png");
    await page.getByTestId("collab-submit").click();
    await expect(page.getByTestId("action-collab")).toHaveText("协同申请已提交");
    const toast = await page.getByTestId("toast").innerText();
    record("AC-2", "协同申请提交提示", "协同申请已提交，等待负责人确认", toast, "docs/screenshots/07-dup-collab.png");
  });

  test("AC2-会员 命中后提示转到会员 360", async ({ page }) => {
    await page.goto("/");
    await checkPhone(page, "13900000003");
    const card = page.getByTestId("dup-card");
    await expect(card).toHaveAttribute("data-location", "member", { timeout: 6000 });
    const badge = await card.locator(".dup-badge").innerText();
    record("AC-2", "会员命中标签", "已签约会员", badge, "docs/screenshots/08-dup-member.png");
    const button = await page.getByTestId("action-member").innerText();
    record("AC-2", "会员处理方式按钮", "转到会员 360", button, "docs/screenshots/08-dup-member.png");
    await shot(page, "08-dup-member.png");
    await page.getByTestId("action-member").click();
    await expect(page.getByTestId("member-modal")).toBeVisible();
    await shot(page, "09-member-modal.png");
    await page.getByTestId("member-confirm").click();
    const toast = await page.getByTestId("toast").innerText();
    record("AC-2", "会员 360 跳转提示", "已转到会员 360（原型以弹窗代替页面跳转）", toast, "docs/screenshots/09-member-modal.png");
  });

test("AC2 命中后修改字段清除旧提示", async ({ page }) => {
    await page.goto("/");
    await checkPhone(page, "13900000001");
    const card = page.getByTestId("dup-card");
    await expect(card).toHaveAttribute("data-location", "public");
    const before = await card.count();
    await page.fill("[data-testid=input-phone]", "13900000002");
    await expect(card).toHaveCount(0);
    const summary = await page.getByTestId("dup-status").innerText();
    record("AC-2", "修改已命中字段后旧提示清除", "卡片=0 摘要=未查重", `卡片=${await card.count()} 摘要=${summary}`, "docs/screenshots/18-dup-cleared.png");
    expect(before, "触发前应有疑似重复卡片").toBe(1);
    await shot(page, "18-dup-cleared.png");
  });

  test("AC3 查重失败仍可保存并标记未完成查重", async ({ page }) => {
    await page.goto("/");
    await checkPhone(page, "13900000009");
    await expect(page.getByTestId("dup-error")).toBeVisible({ timeout: 6000 });
    const chip = await page.getByTestId("dup-status").innerText();
    record("AC-3", "查重失败时顶部标记", "未完成查重", chip, "docs/screenshots/10-dup-failed.png");
    const bannerText = await page.getByTestId("dup-failed-banner").innerText();
    recordRe("AC-3", "查重失败提示", /可继续保存/, bannerText, "docs/screenshots/10-dup-failed.png");
    const saveEnabled = await page.getByTestId("save-btn").isEnabled();
    record("AC-3", "查重失败时保存按钮可用", "true", String(saveEnabled), "docs/screenshots/10-dup-failed.png");
    await shot(page, "10-dup-failed.png");

    await fillRequired(page);
    await page.getByTestId("save-btn").click();
    await expect(page.getByTestId("detail-view")).toBeVisible({ timeout: 8000 });
    const flag = await page.getByTestId("detail-dup-flag").innerText();
    record("AC-3", "详情页未完成查重标记", "未完成查重", flag, "docs/screenshots/11-detail-unchecked.png");
    await expect(page.getByTestId("toast")).toBeHidden({ timeout: 8000 });
    const alertText = await page.getByTestId("detail-dup-alert").innerText();
    recordRe("AC-3", "详情页补查提示", /24 小时内补查/, alertText, "docs/screenshots/11-detail-unchecked.png");
    await shot(page, "11-detail-unchecked.png");
  });

  test("AC4 必填项缺失与手机号格式错误显示红框", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("save-btn").click();
    const summary = page.getByTestId("validation-summary");
    await expect(summary).toBeVisible();
    const summaryText = (await summary.innerText()).split("\n")[0];
    record("AC-4", "校验汇总条数（面积区间两个输入合并计一项）", "共 8 项需要修正", summaryText, "docs/screenshots/12-validation-required.png");
    await expect(page.getByTestId("toast")).toBeHidden({ timeout: 8000 });
    const redFields = await page.locator(".field.is-error").count();
    record("AC-4", "必填缺失时红框字段数", "8", String(redFields), "docs/screenshots/12-validation-required.png");
    const errorLines = await page.locator(".field-error").count();
    record("AC-4", "必填缺失时错误文案条数（线索类型有默认值）", "8", String(errorLines), "docs/screenshots/12-validation-required.png");
    await shot(page, "12-validation-required.png");

    await page.fill("[data-testid=input-companyName]", "示例企业甲（虚构）");
    await page.fill("[data-testid=input-contactName]", "林岸");
    await page.fill("[data-testid=input-phone]", "1380000");
    await page.fill("[data-testid=input-areaMin]", "-5");
    await page.fill("[data-testid=input-areaMax]", "0");
    await page.getByTestId("save-btn").click();
    await expect(page.getByTestId("error-phone")).toBeVisible();
    await expect(page.getByTestId("toast")).toBeHidden({ timeout: 8000 });
    const phoneError = await page.getByTestId("error-phone").innerText();
    record("AC-4", "手机号格式错误文案", "手机号应为 11 位数字，且以 13-19 开头", phoneError, "docs/screenshots/13-validation-phone.png");
    const areaError = await page.getByTestId("error-areaRange").innerText();
    record("AC-4", "面积非正整数错误文案", "意向面积须为正整数（单位 ㎡）", areaError, "docs/screenshots/13-validation-phone.png");
    await shot(page, "13-validation-phone.png");
  });

test("AC4 面积非法：非正整数与上限小于下限", async ({ page }) => {
    await page.goto("/");
    await page.fill("[data-testid=input-companyName]", "示例线索企业（虚构）");
    await page.fill("[data-testid=input-contactName]", "林岸");
    await page.fill("[data-testid=input-phone]", "13800138000");
    await page.selectOption("[data-testid=input-channel]", "website");
    await page.selectOption("[data-testid=input-spaceType]", "office");
    await page.fill("[data-testid=input-moveInDate]", "2027-03");
    await page.selectOption("[data-testid=input-budgetRange]", "30to50");
    await page.fill("[data-testid=input-areaMin]", "-1");
    await page.fill("[data-testid=input-areaMax]", "0");
    await page.getByTestId("save-btn").click();
    await expect(page.getByTestId("error-areaRange")).toBeVisible();
    await expect(page.getByTestId("toast")).toBeHidden({ timeout: 8000 });
    const summary = page.getByTestId("validation-summary");
    record("AC-4", "仅面积非法时汇总条数（两个输入合并计一项）", "共 1 项需要修正", (await summary.innerText()).split("\n")[0], "docs/screenshots/16-validation-area.png");
    const redArea = await page.locator('[data-field="areaRange"].is-error input').count();
    record("AC-4", "面积非法时红框输入框数", "2", String(redArea), "docs/screenshots/16-validation-area.png");
    const areaMsg = await page.getByTestId("error-areaRange").innerText();
    record("AC-4", "面积非正整数错误文案", "意向面积须为正整数（单位 ㎡）", areaMsg, "docs/screenshots/16-validation-area.png");
    await shot(page, "16-validation-area.png");

    await page.fill("[data-testid=input-areaMin]", "200");
    await page.fill("[data-testid=input-areaMax]", "100");
    await page.getByTestId("save-btn").click();
    await expect(page.getByTestId("error-areaRange")).toHaveText("区间上限不能小于下限");
    await expect(page.getByTestId("toast")).toBeHidden({ timeout: 8000 });
    record("AC-4", "上限小于下限错误文案", "区间上限不能小于下限", await page.getByTestId("error-areaRange").innerText(), "docs/screenshots/17-validation-area-range.png");
    await shot(page, "17-validation-area-range.png");
  });

  test("交付物 保存成功跳转线索详情", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("load-sample").click();
    await expect(page.getByTestId("toast")).toBeHidden({ timeout: 6000 });
    await page.getByTestId("input-companyName").click();
    await page.getByTestId("input-companyName").blur();
    await expect(page.getByTestId("dup-clean")).toBeVisible({ timeout: 6000 });
    await page.getByTestId("save-btn").click();
    await expect(page.getByTestId("detail-view")).toBeVisible({ timeout: 8000 });
    const id = await page.getByTestId("detail-id").innerText();
    const cleanChip = await page.locator(".chip-ok").innerText();
    record("交付物", "查重通过后详情页标记", "查重通过", cleanChip, "docs/screenshots/14-save-success.png");
    recordRe("交付物", "保存成功线索编号", /^LEAD-2026-\d{4}$/, id, "docs/screenshots/14-save-success.png");
    const kvCount = await page.locator(".kv").count();
    record("交付物", "详情页字段行数（来源=官网申请，无转介绍人）", "12", String(kvCount), "docs/screenshots/14-save-success.png");
    await shot(page, "14-save-success.png");
    await page.getByTestId("back-to-form").click();
    await expect(page.getByTestId("lead-form")).toBeVisible();
  });


  test("离线断网：单文件 file:// 仍渲染 13 字段且无外部请求", async ({ browser }) => {
    const ctx = await browser.newContext({ offline: true, viewport: { width: 1440, height: 1400 }, deviceScaleFactor: 1.5 });
    const off = await ctx.newPage();
    const reqs: string[] = [];
    off.on("request", (r) => reqs.push(r.url()));
    const fileUrl = pathToFileURL(path.resolve("prototype/sl-lead-new.html")).href;
    await off.goto(fileUrl);
    await off.getByTestId("lead-form").waitFor({ timeout: 15000 });
    const n1 = await off.locator("[data-field]").count();
    record("OFFLINE", "断网单文件渲染字段数（来源=官网申请）", "12", String(n1), "docs/evidence/offline-deps.log");
    await off.selectOption("[data-testid=input-channel]", "referral");
    await off.getByTestId("field-referrer").waitFor({ timeout: 15000 });
    const n2 = await off.locator("[data-field]").count();
    record("OFFLINE", "断网单文件渲染字段数（来源=转介绍）", "13", String(n2), "docs/evidence/offline-deps.log");
    const external = reqs.filter((u) => !u.startsWith("file://"));
    record("OFFLINE", "断网下非 file:// 请求数", "0", String(external.length), "docs/evidence/offline-deps.log");
    await ctx.close();
  });
  test("交付物 保存报错可重试", async ({ page }) => {
    await page.goto("/");
    await page.selectOption("[data-testid=debug-save]", "error");
    await page.getByTestId("load-sample").click();
    await expect(page.getByTestId("toast")).toBeHidden({ timeout: 6000 });
    await page.getByTestId("save-btn").click();
    const banner = page.getByTestId("save-error");
    await expect(banner).toBeVisible({ timeout: 8000 });
    recordRe("交付物", "保存报错文案", /保存失败/, await banner.innerText(), "docs/screenshots/15-save-error.png");
    const retry = await page.getByTestId("retry-save").isVisible();
    record("交付物", "保存报错后可重试", "true", String(retry), "docs/screenshots/15-save-error.png");
    await expect(page.getByTestId("toast")).toBeHidden({ timeout: 8000 });
    await shot(page, "15-save-error.png");

    await page.selectOption("[data-testid=debug-save]", "auto");
    await page.getByTestId("retry-save").click();
    await expect(page.getByTestId("detail-view")).toBeVisible({ timeout: 8000 });
    record("交付物", "重试后保存成功", "true", "true", "docs/screenshots/15-save-error.png");
  });
});