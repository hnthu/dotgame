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
window.TungCoc = sandbox.TungCoc || sandbox.window.TungCoc;
assert.ok(window.TungCoc, "game.js gắn TungCoc vào window");
vm.runInContext(fs.readFileSync(path.join(__dirname, "ui.js"), "utf8"), sandbox);

function tick(ms) {
  now += ms;
  const q = rafQueue; rafQueue = [];
  for (const fn of q) fn(now);
  for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= now) { const t = timers.splice(i, 1)[0]; t.fn(); }
}
function run(sec) { for (let t = 0; t < sec * 1000; t += 16) tick(16); }

function key(type, k, repeat) { for (const fn of listeners[type] || []) fn({ key: k, repeat: !!repeat, preventDefault() {} }); }
function wfire(type, ev) { for (const fn of listeners["w" + type] || []) fn(Object.assign({ preventDefault() {} }, ev)); }

run(0.5);
assert.ok(drawCalls > 0, "màn mở đầu có vẽ");
assert.equal(els.title.hidden, false);
els.start.fire("click");
assert.equal(els.title.hidden, true, "bấm Rót trà thì vào chơi");
run(0.3);
assert.match(els.level.textContent, /^0:00 · Sưởi ấm 0 khách/);
assert.equal((els.lives.innerHTML.match(/class="on"/g) || []).length, 3);

// Giữ rồi thả bằng chạm: có cốc bay ra.
// Khách đầu ngồi ghế thứ hai: giữ khoảng 0,61 giây là đáp đúng tâm.
els.stage.fire("pointerdown", { pointerId: 1, clientX: 200, clientY: 500 });
run(0.61);
wfire("pointerup", { pointerId: 1 });
run(1.2);
assert.ok(Number(els.score.textContent) > 0, "tung đúng lực thì có điểm");

// Phím cách: giữ, lặp phím không tung hai lần, nhả là tung.
key("keydown", " "); key("keydown", " ", true); run(0.5); key("keyup", " "); run(1);

// Bấm, giữ ngẫu nhiên khắp màn hình, qua nhiều ván.
let games = 0;
let r = 12345;
const rand = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
let holding = false;
for (let k = 0; k < 20000 && games < 3; k++) {
  if (!holding && rand() < 0.05) { els.stage.fire("pointerdown", { pointerId: 2, clientX: rand() * 390, clientY: rand() * 700 }); holding = true; }
  else if (holding && rand() < 0.04) { wfire("pointerup", { pointerId: 2 }); holding = false; }
  if (rand() < 0.003) { key("keydown", " "); key("keyup", " "); }
  tick(16);
  if (!els.over.hidden) {
    games++;
    assert.match(els["over-stats"].textContent, /Sưởi ấm \d+ khách/);
    assert.match(els["over-why"].textContent, /Lượt cuối mất vì: .+/);
    assert.ok(Number(els["over-score"].textContent) >= 0);
    els.again.fire("click");
    assert.equal(els.over.hidden, true);
    holding = false;
  }
}
assert.ok(games >= 1, "bấm bừa thì có lúc thua và hiện màn tổng kết");
assert.ok(Object.keys(store).some((k) => k.includes("tung-coc")), "lưu kỷ lục");

// Tạm dừng khi rời tab: thời gian không chạy, lực bị huỷ.
els.stage.fire("pointerdown", { pointerId: 3, clientX: 100, clientY: 100 });
document.hidden = true; for (const fn of listeners.visibilitychange) fn();
const lv = els.level.textContent;
run(3);
assert.equal(els.level.textContent, lv, "rời tab thì dừng");
document.hidden = false; for (const fn of listeners.visibilitychange) fn();
run(1);
assert.equal(els.level.textContent, lv, "quay lại tab vẫn tạm nghỉ, chờ người chơi chạm");
assert.match(els.toast.textContent, /Tạm nghỉ/);
wfire("pointerup", { pointerId: 3 });
els.stage.fire("pointerdown", { pointerId: 5, clientX: 100, clientY: 100 });
wfire("pointerup", { pointerId: 5 });
run(1.2);
assert.notEqual(els.level.textContent, lv, "chạm thì chơi tiếp");
// Mất focus cửa sổ giữa lúc giữ: lực bị huỷ, lần chạm sau giữ lại từ đầu.
els.stage.fire("pointerdown", { pointerId: 6, clientX: 100, clientY: 100 });
run(0.3);
wfire("blur", {});
run(2);
els.stage.fire("pointerdown", { pointerId: 7, clientX: 100, clientY: 100 });
run(0.1);
wfire("pointerup", { pointerId: 7 });
run(0.2);
els.mute.fire("click");
assert.equal(els.mute.attrs["aria-pressed"], "true");
key("keydown", "m");
assert.equal(els.mute.attrs["aria-pressed"], "false", "phím M bật lại âm");

// Điện thoại nhỏ và màn hình nằm ngang: đổi cỡ giữa ván, vẫn chơi được, không lỗi vẽ.
for (const [w, h] of [[320, 560], [800, 360]]) {
  view.w = w; view.h = h;
  for (const fn of listeners.wresize || []) fn();
  assert.equal(els.stage.width, w * 2, "canvas theo đúng bề rộng hiển thị");
  for (let k = 0; k < 900; k++) {
    if (k % 60 === 0) els.stage.fire("pointerdown", { pointerId: 4, clientX: rand() * w, clientY: rand() * h });
    if (k % 60 === 30) wfire("pointerup", { pointerId: 4 });
    tick(16);
    if (!els.over.hidden) els.again.fire("click");
  }
}
console.log("Giao diện: chạy " + games + " ván bấm ngẫu nhiên, " + drawCalls + " lệnh vẽ, không lỗi.");
