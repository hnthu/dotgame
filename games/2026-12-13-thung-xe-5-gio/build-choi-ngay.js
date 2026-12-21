"use strict";
// Tạo choi-ngay.html (bản một tệp, mở được không cần máy chủ) từ index.html, style.css, game.js, ui.js.
// Chạy: node build-choi-ngay.js
const fs = require("node:fs");
const path = require("node:path");

function read(name) { return fs.readFileSync(path.join(__dirname, name), "utf8"); }
const safe = (js) => js.replace(/<\/script/gi, "<\\/script");

function build() {
  let html = read("index.html");
  const css = read("style.css"), game = read("game.js"), ui = read("ui.js");
  const link = /<link rel="stylesheet" href="style\.css(\?v=\d+)?">/;
  if (!link.test(html)) throw new Error("index.html không có thẻ style.css");
  html = html.replace(link, () => "<style>\n" + css.trim() + "\n</style>");
  const tags = /<script src="(game|ui)\.js(\?v=\d+)?" defer><\/script>\n?/g;
  if ((html.match(tags) || []).length !== 2) throw new Error("index.html phải có đúng hai thẻ game.js và ui.js");
  html = html.replace(tags, "");
  // Mã chạy sau khi có đủ phần tử trang, giống defer.
  const inline = "<script>\n" + safe(game.trim()) + "\n</script>\n<script>\n" + safe(ui.trim()) + "\n</script>\n";
  html = html.replace("</body>", () => inline + "</body>");
  html = html.replace("<!doctype html>\n", "<!doctype html>\n<!-- Bản một tệp, tạo bằng node build-choi-ngay.js từ index.html, style.css, game.js, ui.js. Đừng sửa tay. -->\n");
  return html;
}

if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, "choi-ngay.html"), build());
  console.log("Đã tạo choi-ngay.html");
}
module.exports = { build };
