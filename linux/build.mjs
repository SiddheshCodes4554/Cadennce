import { build } from "vite";
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

// WebKit loads one local document. No HTTP server or cross-origin file access.
const { output } = await build({
  base: "./",
  build: {
    write: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const script = output.find(file => file.type === "chunk" && file.isEntry).code;
const css = output.filter(file => file.fileName.endsWith(".css"))
  .map(file => file.source).join("\n")
  .replace(/url\(["']?(?:\.{0,2}\/)*fonts\/([\w.-]+\.woff2)["']?\)/g,
    (_, name) => "url(data:font/woff2;base64," + readFileSync("public/fonts/" + name, "base64") + ")");
if (!css || /fonts\/.+?\.woff2/.test(css)) throw new Error("Unresolved fonts");
const html = '<!doctype html><html lang="en" class="dark"><meta charset="utf-8">' +
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; ' +
  'style-src \'unsafe-inline\'; connect-src https:; img-src data: https:; font-src data:; object-src \'none\'">' +
  '<title>Cadennce</title><style>' + css + '</style><body class="antialiased"><div id="root"></div>' +
  '<script type="module">' + script.replace(/<\/script/gi, "<\\/script") + '</script></body></html>';
const python = process.env.PYTHON || (process.platform === "win32" ? "python" : "python3");
const result = spawnSync(python, ["linux/package_deb.py"], {input: html, stdio: ["pipe", "inherit", "inherit"]});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
