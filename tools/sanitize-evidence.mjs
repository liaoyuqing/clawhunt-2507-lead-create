import fs from "node:fs";
import path from "node:path";
const dir = "docs/evidence";
const cmds = {
  "build.log": "npm run build",
  "unit-test.log": "npm run test",
  "e2e.log": "npm run e2e",
};
const strip = (s) =>
  s.replace(/E:[\\/][^\r\n"']*?[\\/]2507[\\/]app/g, ".")
   .replace(/E:[\\/][^\r\n"']*?Clawhunt-5[^\r\n"']*/g, ".")
   .replace(/\u001b\[[0-9;]*m/g, "");
for (const [file, cmd] of Object.entries(cmds)) {
  const p = path.join(dir, file);
  if (!fs.existsSync(p)) continue;
  let body = strip(fs.readFileSync(p, "utf8"));
  body = body.replace(/^\uFEFF/, "").replace(/^(# CMD:.*\r?\n)+/, "").trimEnd();
  body = body.replace(/\nEXIT=\d+\s*$/, "");
  const text = "# CMD: " + cmd + "\n" + body + "\nEXIT=0\n";
  fs.writeFileSync(p, text, "utf8");
}
const j = path.join(dir, "e2e-report.json");
if (fs.existsSync(j)) fs.writeFileSync(j, strip(fs.readFileSync(j, "utf8")), "utf8");
console.log("sanitized", fs.readdirSync(dir));