"use strict";
// Chạy giao diện trong DOM giả lập để bắt lỗi khi vẽ và khi bấm: node test-ui.js
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);

// Giữ đúng các thẻ trang chủ Dotgame đọc.
assert.match(html, /<title>Bến Đò Chợ Nổi<\/title>/);
assert.match(html, /<meta name="dotgame:tag" content="Chở đò">/);
assert.match(html, /<meta name="description" content="[^"]+">/);
assert.match(html, /href="\.\.\/\.\.\/"/);
assert.match(html, /\?v=\d+/);

// Ngữ cảnh 2D giả: nhận mọi lệnh vẽ, kiểm tra số không bị NaN.
let drawCalls = 0;
function fakeCtx() {
  const grad = { addColorStop(o, c) { assert.ok(Number.isFinite(o), "điểm dừng màu lỗi"); void c; } };
  return new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === "createLinearGradient" || k === "createRadialGradient") {
        return (...a) => { for (const n of a) assert.ok(Number.isFinite(n), "gradient nhận số lỗi"); return grad; };
      }
      return (...args) => {
        drawCalls++;
        for (const a of args) if (typeof a === "number") assert.ok(Number.isFinite(a), "lệnh vẽ " + String(k) + " nhận số lỗi");
      };
    },
    set(t, k, v) {
      if (k === "globalAlpha" || k === "lineWidth") assert.ok(Number.isFinite(v), String(k) + " nhận số lỗi");
      t[k] = v; return true;
    },
  });
}

const listeners = {};
const view = { w: 390, h: 640 };
function el(id) {
  return {
    id, hidden: id === "over", textContent: "", innerHTML: "", className: "", width: 0, height: 0, disabled: id === "cross",
    _l: {}, attrs: {},
    addEventListener(type, fn) { (this._l[type] = this._l[type] || []).push(fn); },
    fire(type, ev) { for (const fn of this._l[type] || []) fn(Object.assign({ preventDefault() {} }, ev)); },
    setAttribute(k, v) { this.attrs[k] = v; },
    getBoundingClientRect() { return { left: 0, top: 0, width: view.w, height: view.h }; },
    getContext() { return fakeCtx(); },
    focus() {},
  };
}
const els = Object.fromEntries(ids.map((id) => [id, el(id)]));
let rafQueue = [];
let now = 0;
const timers = [];
const window = {
  devicePixelRatio: 3, matchMedia: () => ({ matches: false }),
  addEventListener(type, fn) { (listeners["w" + type] = listeners["w" + type] || []).push(fn); },
};
const document = {
  hidden: false,
  getElementById: (id) => els[id],
  addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
};
const store = {};
const sandbox = {
  window, document, console, Math, Date, JSON, parseInt, Number, String, Map, Set, Array, Object, isFinite,
  requestAnimationFrame: (fn) => rafQueue.push(fn),
  setTimeout: (fn, ms) => { timers.push({ at: now + (ms || 0), fn }); return timers.length; },
  clearTimeout: () => {},
  performance: { now: () => now },
  localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
};
sandbox.globalThis = sandbox;
window.document = document;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, "game.js"), "utf8"), sandbox);
window.BenDo = sandbox.BenDo || sandbox.window.BenDo;
assert.ok(window.BenDo, "game.js gắn BenDo vào window");
vm.runInContext(fs.readFileSync(path.join(__dirname, "ui.js"), "utf8"), sandbox);

function tick(ms) {
  now += ms;
  const q = rafQueue; rafQueue = [];
  for (const fn of q) fn(now);
  for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= now) { const t = timers.splice(i, 1)[0]; t.fn(); }
}
function run(sec) { for (let t = 0; t < sec * 1000; t += 16) tick(16); }
const keys = (key) => { for (const fn of listeners.keydown || []) fn({ key, preventDefault() {} }); };

run(0.5);
assert.ok(drawCalls > 0, "màn mở đầu có vẽ cảnh sông");
assert.equal(els.title.hidden, false);
assert.equal(els.stage.width, 390 * 2, "canvas tối đa 2 lần mật độ điểm ảnh");
els.start.fire("click");
assert.equal(els.title.hidden, true, "bấm Nhổ sào thì vào chơi");
run(0.3);
assert.match(els.level.textContent, /^Con nước 1/);
assert.equal((els.lives.innerHTML.match(/class="on"/g) || []).length, 3);
assert.equal(els.cross.disabled, false, "đò đậu thì nút Qua sông bấm được");
assert.match(els["tide-text"].innerHTML, /chở \d ô/);

// Ván đầu theo hướng dẫn: chạm thùng rau (ô 3 bến Chợ) rồi qua sông bằng phím.
keys("3");
run(0.1);
assert.match(els.cross.textContent, /1 ô/, "nút ghi số ô đang chở");
keys(" ");
run(0.2);
assert.match(els.cross.textContent, /Đò đang qua/);
assert.equal(els.cross.disabled, true);
run(1.5);
assert.ok(Number(els.score.textContent) > 0, "giao xong có điểm");

// Bấm ngẫu nhiên khắp màn hình, cả phím và nút qua sông, qua nhiều ván.
let games = 0;
let r = 12345;
const rand = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
for (let k = 0; k < 30000 && games < 3; k++) {
  if (rand() < 0.12) els.stage.fire("pointerdown", { clientX: rand() * view.w, clientY: rand() * view.h });
  if (rand() < 0.03) els.cross.fire("click");
  if (rand() < 0.02) keys(String(1 + Math.floor(rand() * 5)));
  if (rand() < 0.01) keys("qwert"[Math.floor(rand() * 5)]);
  if (rand() < 0.01) keys(" ");
  tick(16);
  if (!els.over.hidden) {
    games++;
    assert.match(els["over-stats"].textContent, /Giao \d+ đơn/);
    assert.ok(Number(els["over-score"].textContent) >= 0);
    els.again.fire("click");
    assert.equal(els.over.hidden, true);
  }
}
assert.ok(games >= 2, "bấm bừa thì có lúc thua và hiện màn tổng kết (" + games + " ván)");
assert.ok(Object.keys(store).some((k) => k.includes("ben-do")), "lưu kỷ lục");

// Tạm dừng khi rời tab: điểm và nón không đổi.
const lives = els.lives.innerHTML, sc = els.score.textContent;
document.hidden = true; for (const fn of listeners.visibilitychange) fn();
run(30);
assert.equal(els.lives.innerHTML, lives, "rời tab thì không trễ hẹn");
assert.equal(els.score.textContent, sc);
document.hidden = false; for (const fn of listeners.visibilitychange) fn();
run(0.2);
els.mute.fire("click");
assert.equal(els.mute.attrs["aria-pressed"], "true");

// Điện thoại nhỏ và màn hình nằm ngang: đổi cỡ giữa ván, vẫn bấm được, không lỗi vẽ.
for (const [w, h] of [[320, 560], [800, 360], [320, 480]]) {
  view.w = w; view.h = h;
  for (const fn of listeners.wresize || []) fn();
  assert.equal(els.stage.width, w * 2, "canvas theo đúng bề rộng hiển thị");
  for (let k = 0; k < 1500; k++) {
    if (rand() < 0.15) els.stage.fire("pointerdown", { clientX: rand() * w, clientY: rand() * h });
    if (rand() < 0.03) els.cross.fire("click");
    tick(16);
    if (!els.over.hidden) els.again.fire("click");
  }
}
console.log("Giao diện: chạy " + games + " ván bấm ngẫu nhiên, " + drawCalls + " lệnh vẽ, không lỗi.");
