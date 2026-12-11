import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");
const entry = path.join(dist, "index.html");

if (!fs.existsSync(entry)) {
  console.error("dist/index.html 不存在，先运行 vite build");
  process.exit(1);
}

let html = fs.readFileSync(entry, "utf8");
let cssCount = 0;
let jsCount = 0;

html = html.replace(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_m, href) => {
  const file = path.join(dist, href.replace(/^\.?\//, ""));
  const css = fs.readFileSync(file, "utf8");
  cssCount += 1;
  return "<style>\n" + css + "\n</style>";
});

html = html.replace(/<script([^>]*?)src="([^"]+)"([^>]*)><\/script>/g, (_m, pre, src, post) => {
  const file = path.join(dist, src.replace(/^\.?\//, ""));
  const js = fs.readFileSync(file, "utf8").replace(/<\/script/gi, "<\\/script");
  jsCount += 1;
  const attr = (pre + post).includes("module") ? " type=\"module\"" : "";
  return "<script" + attr + ">\n" + js + "\n<\/script>";
});

if (/<link[^>]+stylesheet/.test(html) || /<script[^>]+src=/.test(html)) {
  console.error("仍有外链资源未内联，单文件构建失败");
  process.exit(1);
}

fs.writeFileSync(entry, html, "utf8");
const outDir = path.join(root, "prototype");
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, "sl-lead-new.html");
fs.writeFileSync(outFile, html, "utf8");

const kb = (p) => (fs.statSync(p).size / 1024).toFixed(1) + " KB";
console.log("[inline] css=" + cssCount + " js=" + jsCount);
console.log("[inline] dist/index.html " + kb(entry));
console.log("[inline] prototype/sl-lead-new.html " + kb(outFile) + " (可直接双击打开)");
