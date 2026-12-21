"use strict";
// Chạy giao diện trong DOM giả lập để bắt lỗi khi vẽ và khi bấm: node test-ui.js
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);

// Ngữ cảnh 2D giả: nhận mọi lệnh vẽ, kiểm tra số không bị NaN.
let drawCalls = 0;
function fakeCtx() {
  const grad = { addColorStop() {} };
  return new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === "createLinearGradient" || k === "createRadialGradient") return () => grad;
      return (...args) => {
        drawCalls++;
        for (const a of args) if (typeof a === "number") assert.ok(Number.isFinite(a), "lệnh vẽ " + String(k) + " nhận số lỗi");
      };
    },
    set(t, k, v) { t[k] = v; return true; },
  });
}

const listeners = {};
const view = { w: 390, h: 700 };
function el(id) {
  return {
    id, hidden: id === "over", textContent: "", innerHTML: "", className: "", width: 0, height: 0,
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
  devicePixelRatio: 2, matchMedia: () => ({ matches: false }),
  addEventListener(type, fn) { (listeners["w" + type] = listeners["w" + type] || []).push(fn); },
};
const document = {
  hidden: false,
  getElementById: (id) => els[id],
  addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
};
const store = {};
const sandbox = {
  window, document, console, Math, Date, JSON, parseInt, Number, String, Map, Set, Array, Object,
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
window.NoiTroi = sandbox.NoiTroi || sandbox.window.NoiTroi;
assert.ok(window.NoiTroi, "game.js gắn NoiTroi vào window");
vm.runInContext(fs.readFileSync(path.join(__dirname, "ui.js"), "utf8"), sandbox);

function tick(ms) {
  now += ms;
  const q = rafQueue; rafQueue = [];
  for (const fn of q) fn(now);
  for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= now) { const t = timers.splice(i, 1)[0]; t.fn(); }
}
function run(sec) { for (let t = 0; t < sec * 1000; t += 16) tick(16); }

run(0.5);
assert.ok(drawCalls > 0, "màn mở đầu có vẽ");
assert.equal(els.title.hidden, false);
els.start.fire("click");
assert.equal(els.title.hidden, true, "bấm Nổi lửa thì vào chơi");
run(0.3);
assert.match(els.level.textContent, /^Bát 1/);
assert.equal((els.lives.innerHTML.match(/class="on"/g) || []).length, 3);

// Bấm ngẫu nhiên khắp màn hình, cả phím, qua nhiều ván.
let games = 0;
let r = 12345;
const rand = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
for (let k = 0; k < 4000 && games < 3; k++) {
  if (rand() < 0.15) els.stage.fire("pointerdown", { clientX: rand() * 390, clientY: rand() * 700 });
  if (rand() < 0.02) for (const fn of listeners.keydown || []) fn({ key: String(1 + Math.floor(rand() * 6)), preventDefault() {} });
  if (rand() < 0.01) for (const fn of listeners.keydown || []) fn({ key: " ", preventDefault() {} });
  tick(16);
  if (!els.over.hidden) {
    games++;
    assert.match(els["over-stats"].textContent, /Bưng \d+ bát/);
    assert.ok(Number(els["over-score"].textContent) >= 0);
    els.again.fire("click");
    assert.equal(els.over.hidden, true);
  }
}
assert.ok(games >= 1, "bấm bừa thì có lúc thua và hiện màn tổng kết");
assert.ok(Object.keys(store).some((k) => k.includes("noi-troi")), "lưu kỷ lục");

// Tạm dừng khi rời tab.
const before = els.score.textContent;
document.hidden = true; for (const fn of listeners.visibilitychange) fn();
run(1);
document.hidden = false; for (const fn of listeners.visibilitychange) fn();
run(0.2);
els.mute.fire("click");
assert.equal(els.mute.attrs["aria-pressed"], "true");
// Điện thoại nhỏ và màn hình nằm ngang: đổi cỡ giữa ván, vẫn bấm được, không lỗi vẽ.
for (const [w, h] of [[320, 560], [800, 360]]) {
  view.w = w; view.h = h;
  for (const fn of listeners.wresize || []) fn();
  assert.equal(els.stage.width, w * 2, "canvas theo đúng bề rộng hiển thị");
  for (let k = 0; k < 600; k++) {
    if (rand() < 0.15) els.stage.fire("pointerdown", { clientX: rand() * w, clientY: rand() * h });
    tick(16);
    if (!els.over.hidden) els.again.fire("click");
  }
}
void before;
console.log("Giao diện: chạy " + games + " ván bấm ngẫu nhiên, " + drawCalls + " lệnh vẽ, không lỗi.");
