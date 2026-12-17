#!/usr/bin/env node
// 真实操作录屏：演示「转介绍人」条件字段在同一表单内的出现与消失。
//   默认（未选来源，非转介绍）→ 选「官网申请」→ 切「转介绍」→ 选在驻会员企业 → 切「电话进线」。
// 使用 Playwright Chromium 打开交付的单文件原型 prototype/sl-lead-new.html，以真实点击/键盘/鼠标事件驱动，
// 由 context.recordVideo 录下页面；页面状态全部来自原型自身 React 状态机，本脚本不写入任何业务状态。
// 录屏期间只向页面注入「字幕条 + 指针高亮 + 点击涟漪」的标注层（pointer-events:none），不修改原型源码，不进入交付产物。
// 产物：docs/recordings/lead-referral-toggle.webm（Playwright 原始录制，VP8）
//       docs/evidence/recording/recording-run.log（步骤、实测值、时间戳）
// 用法：npm ci && npx playwright install chromium && node scripts/record-referral-toggle.mjs
// 转 MP4（H.264 + yuv420p）的命令见 README「录屏」一节与 docs/evidence/recording/ffmpeg-transcode.log。
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PROTOTYPE = path.join(ROOT, "prototype", "sl-lead-new.html");
const OUT_WEBM = path.join(ROOT, "docs", "recordings", "lead-referral-toggle.webm");
const LOG_FILE = path.join(ROOT, "docs", "evidence", "recording", "recording-run.log");
const RAW_DIR = path.join(ROOT, "docs", "evidence", "recording", "raw-video");
const WIDTH = 1440;
const HEIGHT = 900;

fs.mkdirSync(path.dirname(OUT_WEBM), { recursive: true });
fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
fs.rmSync(RAW_DIR, { recursive: true, force: true });
fs.mkdirSync(RAW_DIR, { recursive: true });

const startedWall = new Date();
const log = [];
let t0 = Date.now();
const elapsed = () => ((Date.now() - t0) / 1000).toFixed(1).padStart(5, "0");
const logLine = (s) => { const line = "[t=" + elapsed() + "s] " + s; log.push(line); };
const wait = (ms) => page.waitForTimeout(ms);

let page;
let context;
let browser;
let video;
let failed = false;
try {
  browser = await chromium.launch({ headless: true });
  context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 1,
    locale: "zh-CN",
    timezoneId: "Asia/Shanghai",
    recordVideo: { dir: RAW_DIR, size: { width: WIDTH, height: HEIGHT } },
  });
  page = await context.newPage();
  video = page.video();
  t0 = Date.now();
  logLine("# 真实操作录屏：来源渠道 官网申请 -> 转介绍（选在驻会员企业）-> 电话进线");
  logLine("# 录制方式: Playwright Chromium context.recordVideo；输入为真实鼠标移动/点击与键盘事件");
  logLine("# 原型: prototype/sl-lead-new.html（file://，单文件离线原型）");
  logLine("# 浏览器: " + browser.version() + "；viewport " + WIDTH + "x" + HEIGHT + "；deviceScaleFactor 1；locale zh-CN");
  logLine("# 录屏标注: 仅注入字幕条、指针高亮与点击涟漪（pointer-events:none），不写入业务状态、不修改原型文件");
  logLine("# started_at: " + startedWall.toISOString());

  await page.goto(pathToFileURL(PROTOTYPE).href);
  await page.waitForLoadState("load");

  // 录屏标注层：字幕条 + 指针高亮 + 点击涟漪。仅存在于本次录屏会话的 DOM 中。
  await page.evaluate(() => {
    const style = document.createElement("style");
    style.id = "rec-overlay-style";
    style.textContent =
      "#rec-caption{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:2147483647;" +
      "display:flex;align-items:center;gap:12px;max-width:1360px;white-space:nowrap;background:rgba(15,23,42,.92);" +
      "color:#fff;border:1px solid rgba(125,211,252,.45);border-radius:12px;padding:10px 22px;" +
      "font:600 18px/1.5 'Microsoft YaHei','PingFang SC','Noto Sans CJK SC',sans-serif;" +
      "box-shadow:0 10px 28px rgba(15,23,42,.3);pointer-events:none}" +
      "#rec-step{color:#7dd3fc;font-weight:700}" +
      "#rec-cursor{position:fixed;left:-100px;top:-100px;width:24px;height:24px;z-index:2147483646;pointer-events:none;" +
      "transition:transform .08s ease-out;filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))}" +
      "#rec-cursor.down{transform:scale(.86)}" +
      "#rec-click{position:fixed;left:-100px;top:-100px;width:44px;height:44px;margin:-22px 0 0 -22px;border:3px solid #2563eb;" +
      "border-radius:50%;z-index:2147483646;pointer-events:none;opacity:0}" +
      "#rec-click.on{animation:rec-ping .55s ease-out both}" +
      "@keyframes rec-ping{0%{opacity:.95;transform:scale(.25)}100%{opacity:0;transform:scale(1.5)}}";
    document.head.appendChild(style);

    const caption = document.createElement("div");
    caption.id = "rec-caption";
    caption.setAttribute("data-rec-overlay", "1");
    caption.innerHTML = '<span id="rec-step"></span><span id="rec-text"></span>';
    document.body.appendChild(caption);
    window.__recCaption = (step, text) => {
      document.getElementById("rec-step").textContent = step || "";
      document.getElementById("rec-text").textContent = text || "";
    };

    const cursor = document.createElement("div");
    cursor.id = "rec-cursor";
    cursor.setAttribute("data-rec-overlay", "1");
    cursor.innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">' +
      '<path d="M3.5 2.2 20 12.1l-7.6 1.1 4.3 7.6-3.1 1.7-4.2-7.6-5.9 4.9z" fill="#111827" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.body.appendChild(cursor);
    const ring = document.createElement("div");
    ring.id = "rec-click";
    ring.setAttribute("data-rec-overlay", "1");
    document.body.appendChild(ring);

    window.addEventListener("mousemove", (e) => {
      cursor.style.left = e.clientX + "px";
      cursor.style.top = e.clientY + "px";
    }, true);
    window.addEventListener("mousedown", (e) => {
      cursor.classList.add("down");
      ring.style.left = e.clientX + "px";
      ring.style.top = e.clientY + "px";
      ring.classList.remove("on");
      void ring.offsetWidth;
      ring.classList.add("on");
    }, true);
    window.addEventListener("mouseup", () => cursor.classList.remove("down"), true);
  });

  const say = async (step, text, hold) => {
    await page.evaluate(([s, t]) => window.__recCaption(s, t), [step, text]);
    logLine("CAPTION " + step + " " + text);
    if (hold) await wait(hold);
  };
  const assert = async (name, actual, expected) => {
    const a = JSON.stringify(actual);
    const e = JSON.stringify(expected);
    const ok = a === e;
    logLine("ASSERT " + name + " expected=" + e + " actual=" + a + " " + (ok ? "PASS" : "FAIL"));
    if (!ok) throw new Error("assertion failed: " + name + " expected " + e + " got " + a);
  };
  const state = async () => page.evaluate(() => {
    const badge = [...document.querySelectorAll("*")].find((el) => el.children.length === 0 && /^可见 \d+ \/ 规格 13$/.test(el.textContent.trim()));
    const channel = document.querySelector('[data-testid="input-channel"]');
    const referrer = document.querySelector('[data-testid="referrer-input"]');
    return {
      channelValue: channel ? channel.value : null,
      channelText: channel ? channel.options[channel.selectedIndex].textContent : null,
      referralFieldCount: document.querySelectorAll('[data-testid="field-referrer"]').length,
      referrerValue: referrer ? referrer.value : null,
      fieldCount: document.querySelectorAll("[data-field]").length,
      badge: badge ? badge.textContent.trim() : null,
      scrollY: Math.round(window.scrollY),
    };
  });

  // 相机位置：把「来源渠道 / 转介绍人」滚到画面中部，底部留给字幕条（仅滚动视口，不改表单值）。
  await page.mouse.move(720, 470);
  await page.mouse.wheel(0, 250);
  await wait(500);
  logLine("VIEW scrollY=" + (await page.evaluate(() => Math.round(window.scrollY))) + "（页面滚动，使条件字段位于画面中部，字幕条不遮挡字段）");

  // 0) 开场
  await say("实机录屏", "新建线索表单 · 来源渠道 → 转介绍人字段的出现与消失（Playwright Chromium 真实操作）", 1800);

  // 1) 默认态：来源未选（非转介绍），无转介绍人字段
  await say("① 默认态", "来源未选（非转介绍）：没有「转介绍人」字段，可见 12 / 规格 13", 2400);
  let s = await state();
  await assert("default.channelValue", s.channelValue, "");
  await assert("default.referralFieldCount", s.referralFieldCount, 0);
  await assert("default.fieldCount", s.fieldCount, 12);
  await assert("default.badge", s.badge, "可见 12 / 规格 13");

  // 2) 先把来源选为一个普通渠道「官网申请」
  const channelSelect = page.locator('[data-testid="input-channel"]');
  let box = await channelSelect.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 24 });
  await wait(450);
  await channelSelect.click();
  await wait(350);
  await page.screenshot({ path: path.join(RAW_DIR, "check-select-open.png") });
  await page.keyboard.press("ArrowDown");
  await wait(250);
  await page.keyboard.press("Enter");
  await wait(550);
  s = await state();
  await assert("afterPick.website.channelValue", s.channelValue, "website");
  await assert("afterPick.website.channelText", s.channelText, "官网申请");
  await assert("afterPick.website.referralFieldCount", s.referralFieldCount, 0);
  await assert("afterPick.website.fieldCount", s.fieldCount, 12);
  await assert("afterPick.website.badge", s.badge, "可见 12 / 规格 13");
  await say("② 非转介绍渠道", "来源选「官网申请」：仍没有「转介绍人」字段，可见 12 / 规格 13", 2700);

  // 3) 切到「转介绍」：转介绍人字段出现
  box = await channelSelect.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 16 });
  await wait(350);
  await channelSelect.click();
  await wait(300);
  await page.keyboard.press("ArrowDown");
  await wait(250);
  await page.keyboard.press("ArrowDown");
  await wait(250);
  await page.keyboard.press("Enter");
  await wait(500);
  s = await state();
  await assert("afterSwitch.referral.channelValue", s.channelValue, "referral");
  await assert("afterSwitch.referral.channelText", s.channelText, "转介绍");
  await assert("afterSwitch.referral.referralFieldCount", s.referralFieldCount, 1);
  await assert("afterSwitch.referral.fieldCount", s.fieldCount, 13);
  await assert("afterSwitch.referral.badge", s.badge, "可见 13 / 规格 13");
  const tagText = await page.locator('[data-testid="field-referrer"] .field-tag').innerText();
  await assert("afterSwitch.referral.tag", tagText.trim(), "来源为转介绍时出现");
  const reqMark = await page.locator('[data-testid="field-referrer"] .req').count();
  await assert("afterSwitch.referral.requiredMark", reqMark, 1);
  await say("③ 来源切为「转介绍」", "「转介绍人」字段出现（必填）：可见 13 / 规格 13", 3000);

  // 4) 打开转介绍人在驻会员企业候选，选一家
  const referrerInput = page.locator('[data-testid="referrer-input"]');
  box = await referrerInput.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 20 });
  await wait(400);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await wait(500);
  const list = page.locator('[data-testid="referrer-list"]');
  await list.waitFor({ state: "visible" });
  const options = await list.locator("button").allInnerTexts();
  await assert("referrer.options", options.map((t) => t.replace(/\s+/g, " ").trim()), [
    "云栖文创（虚构） A 座 8F", "青梧科技（虚构） A 座 11F", "恒石建工（虚构） B 座 3F",
    "澄海数据（虚构） B 座 9F", "南屿设计（虚构） C 座 2F", "拾光教育（虚构） C 座 6F",
  ]);
  await say("④ 选择转介绍人", "点击「转介绍人」：弹出在驻会员企业候选 6 家", 2100);
  const target = list.locator("button").filter({ hasText: "云栖文创（虚构）" }).first();
  const tbox = await target.boundingBox();
  await page.mouse.move(tbox.x + tbox.width / 2, tbox.y + tbox.height / 2, { steps: 22 });
  await wait(500);
  await page.mouse.click(tbox.x + tbox.width / 2, tbox.y + tbox.height / 2);
  await wait(650);
  s = await state();
  await assert("afterPick.referrerValue", s.referrerValue, "云栖文创（虚构）");
  await assert("afterPick.listClosed", await list.count(), 0);
  await say("④ 已选转介绍人", "已选「云栖文创（虚构）」：来自在驻会员企业候选，必填项已填", 3000);

  // 5) 改回另一个渠道「电话进线」：转介绍人字段消失
  box = await channelSelect.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 20 });
  await wait(400);
  await channelSelect.click();
  await wait(300);
  await page.keyboard.press("ArrowDown");
  await wait(250);
  await page.keyboard.press("Enter");
  await wait(550);
  s = await state();
  await assert("afterSwitchBack.call.channelValue", s.channelValue, "call");
  await assert("afterSwitchBack.call.channelText", s.channelText, "电话进线");
  await assert("afterSwitchBack.call.referralFieldCount", s.referralFieldCount, 0);
  await assert("afterSwitchBack.call.fieldCount", s.fieldCount, 12);
  await assert("afterSwitchBack.call.badge", s.badge, "可见 12 / 规格 13");
  await say("⑤ 切回其他渠道", "来源改回「电话进线」：「转介绍人」字段消失，可见 12 / 规格 13", 3800);
  await wait(300);
} catch (err) {
  failed = true;
  logLine("ERROR " + (err && err.stack ? err.stack : String(err)));
  process.exitCode = 1;
} finally {
  // 先关 context（触发 Playwright 落盘 webm），再 saveAs；最后才关 browser。
  if (context) await context.close().catch(() => {});
  if (video) {
    try {
      await video.saveAs(OUT_WEBM);
      logLine("SAVED docs/recordings/lead-referral-toggle.webm (Playwright 原始录制 VP9) bytes=" + fs.statSync(OUT_WEBM).size);
    } catch (e) {
      failed = true;
      logLine("SAVE_ERROR " + String(e));
      process.exitCode = 1;
    }
  }
  if (browser) await browser.close().catch(() => {});
  for (const name of fs.existsSync(RAW_DIR) ? fs.readdirSync(RAW_DIR) : []) {
    if (/\.png$/i.test(name)) {
      // 仅保留一张用于检查的选择框截图在 evidence，其余中间帧不属于交付物
      if (name === "check-select-open.png" && fs.existsSync(OUT_WEBM)) {
        fs.copyFileSync(path.join(RAW_DIR, name), path.join(ROOT, "docs", "evidence", "recording", "check-select-open.png"));
      }
    }
  }
  fs.rmSync(RAW_DIR, { recursive: true, force: true });
  logLine("finished_at: " + new Date().toISOString());
  logLine("RESULT " + (failed ? "FAILED" : "EXIT=0"));
  fs.writeFileSync(LOG_FILE, log.join("\n") + "\n", "utf8");
  console.log("RESULT " + (failed ? "FAILED" : "OK"));
}
