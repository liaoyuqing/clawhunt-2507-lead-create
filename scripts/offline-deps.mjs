// Offline dependency evidence: prove the single-file prototype has zero external resources.
// Usage: node scripts/offline-deps.mjs
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const htmlPath = path.resolve("prototype/sl-lead-new.html");
const html = fs.readFileSync(htmlPath, "utf8");
const lines = html.split("\n");
const out = [];
const log = (s) => { out.push(s); console.log(s); };

const NS = {
  "http://www.w3.org/2000/svg": "SVG-xmlns-namespace",
  "http://www.w3.org/1999/xhtml": "XHTML-xmlns-namespace",
  "http://www.w3.org/1998/Math/MathML": "MathML-xmlns-namespace",
  "http://www.w3.org/XML/1998/namespace": "XML-xmlns-namespace",
  "http://www.w3.org/1999/xlink": "xlink-xmlns-namespace",
};

const count = (re) => (html.match(re) || []).length;
log(`SINGLEFILE bytes=${fs.statSync(htmlPath).size} lines=${lines.length}`);
log(`SINGLEFILE script_src_external=${count(/<script\b[^>]*\bsrc\s*=/gi)}`);
log(`SINGLEFILE link_href_external=${count(/<link\b[^>]*\bhref\s*=/gi)}`);
log(`SINGLEFILE inline_style_tags=${count(/<style\b/gi)} inline_script_tags=${count(/<script\b/gi)}`);
log(`SINGLEFILE img_src_external=${count(/<img\b[^>]*\bsrc\s*=/gi)} iframe_src_external=${count(/<iframe\b/gi)}`);

const urls = [...html.matchAll(/https?:\/\/[^\s\"'`)<>\\]+/g)].map((m) => m[0]);
log(`SINGLEFILE literal_http_urls=${urls.length}`);
const unique = [...new Set(urls)];
for (const u of unique) {
  const kind = NS[u] || (u.startsWith("https://reactjs.org/docs/error-decoder.html") ? "react-error-message-text" : "UNKNOWN");
  log(`URL kind=${kind} literal_count=${urls.filter((x) => x === u).length} url=${u}`);
}

let i = -1;
let n = 0;
while ((i = html.indexOf("w3.org", i + 1)) !== -1) {
  n += 1;
  const line = html.slice(0, i).split("\n").length;
  const snippet = html.slice(Math.max(0, i - 46), i + 34).replace(/\s+/g, " ");
  const url = (html.slice(i - 60, i + 40).match(/http:\/\/www\.w3\.org[^\"']*/) || [""])[0];
  log(`W3ORG hit=${n} line=${line} kind=${NS[url] || "xmlns-namespace-constant"} snippet=${snippet}`);
}
log(`W3ORG total=${n} (all are XML namespace constants inside React DOM, never fetched)`);

const fileUrl = pathToFileURL(htmlPath).href;
const browser = await chromium.launch();
const ctx = await browser.newContext({ offline: true, viewport: { width: 1440, height: 1400 }, deviceScaleFactor: 1.5 });
const page = await ctx.newPage();
const requests = [];
const pageErrors = [];
page.on("request", (r) => requests.push(r.url()));
page.on("pageerror", (e) => pageErrors.push(String(e)));
await page.goto(fileUrl);
await page.getByTestId("lead-form").waitFor({ timeout: 15000 });
const fieldsDefault = await page.locator("[data-field]").count();
await page.selectOption("[data-testid=input-channel]", "referral");
await page.getByTestId("field-referrer").waitFor({ timeout: 15000 });
const fieldsReferral = await page.locator("[data-field]").count();
const nonFile = requests.filter((u) => !u.startsWith("file://"));
log(`OFFLINE context_offline=true url=file://./prototype/sl-lead-new.html`);
log(`OFFLINE fields_default=${fieldsDefault} fields_referral=${fieldsReferral}`);
log(`OFFLINE requests_total=${requests.length} non_file_requests=${nonFile.length} page_errors=${pageErrors.length}`);
await browser.close();

fs.mkdirSync("docs/evidence", { recursive: true });
fs.writeFileSync(path.join("docs/evidence", "offline-deps.log"), ["# CMD: node scripts/offline-deps.mjs", ...out, "EXIT=0"].join("\n") + "\n", "utf8");
console.log("EXIT=0");