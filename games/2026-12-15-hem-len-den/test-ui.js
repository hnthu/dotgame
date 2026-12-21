"use strict";
// Chạy giao diện trong DOM giả lập để bắt lỗi khi vẽ và khi bấm: node test-ui.js
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
assert.match(html, /<title>Hẻm Lên Đèn<\/title>/);
assert.match(html, /<meta name="dotgame:tag" content="Chiếu đèn">/);
assert.match(html, /href="\.\.\/\.\.\/"/);
assert.match(html, /game\.js\?v=\d+/);

// Ngữ cảnh 2D giả: nhận mọi lệnh vẽ, kiểm tra số không bị NaN hay vô cực.
let drawCalls = 0;
function checkNums(name, args) {
  for (const a of args) if (typeof a === "number") assert.ok(Number.isFinite(a), "lệnh vẽ " + String(name) + " nhận số lỗi");
}
function fakeCtx() {
  const grad = { addColorStop(o) { assert.ok(Number.isFinite(o) && o >= 0 && o <= 1, "điểm màu ngoài 0–1"); } };
  return new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === "createLinearGradient" || k === "createRadialGradient") return (...a) => { checkNums(k, a); return grad; };
      return (...args) => { drawCalls++; checkNums(k, args); };
    },
    set(t, k, v) {
      if (typeof v === "number") assert.ok(Number.isFinite(v), "gán " + String(k) + " số lỗi");
      if (typeof v === "string" && (k === "fillStyle" || k === "strokeStyle")) assert.ok(!/NaN|undefined/.test(v), "màu lỗi: " + v);
      t[k] = v; return true;
    },
  });
}

const listeners = {};
const view = { w: 390, h: 640 };
function el(id) {
  return {
    id, hidden: id === "over", textContent: "", innerHTML: "", className: "", width: 0, height: 0, style: {},
    _l: {}, attrs: {},
    addEventListener(type, fn) { (this._l[type] = this._l[type] || []).push(fn); },
    fire(type, ev) { for (const fn of this._l[type] || []) fn(Object.assign({ preventDefault() {}, pointerId: 1 }, ev)); },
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
window.HemDen = sandbox.HemDen || sandbox.window.HemDen;
assert.ok(window.HemDen, "game.js gắn HemDen vào window");
vm.runInContext(fs.readFileSync(path.join(__dirname, "ui.js"), "utf8"), sandbox);

function tick(ms) {
  now += ms;
  const q = rafQueue; rafQueue = [];
  for (const fn of q) fn(now);
  for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= now) { const t = timers.splice(i, 1)[0]; t.fn(); }
}
function run(sec) { for (let t = 0; t < sec * 1000; t += 16) tick(16); }
function tap(x, y, dx, dy) {
  els.stage.fire("pointerdown", { clientX: x, clientY: y });
  els.stage.fire("pointerup", { clientX: x + (dx || 0), clientY: y + (dy || 0) });
}
const key = (k) => { for (const fn of listeners.keydown || []) fn({ key: k, preventDefault() {} }); };

run(2);
assert.ok(drawCalls > 0, "màn mở đầu có vẽ hẻm mẫu");
assert.equal(els.title.hidden, false);
assert.equal(els.stage.width, 390 * 2, "canvas tối đa 2 lần mật độ điểm ảnh");
els.start.fire("click");
assert.equal(els.title.hidden, true, "bấm Lên đèn thì vào chơi");
run(0.3);
assert.match(els.level.textContent, /^Hẻm 1 · 22:10/);
assert.equal((els.lives.innerHTML.match(/class="on"/g) || []).length, 3);
assert.equal(els["battery-text"].textContent, "100");

// Hẻm đầu: chưa bật đèn thì bé đứng đợi, không mất gì.
run(5);
assert.equal((els.lives.innerHTML.match(/class="on"/g) || []).length, 3);
// Phím 1 bật đèn số 1: pin bắt đầu hao.
key("1");
assert.match(els.level.textContent, /1 đèn đang bật/);
run(1);
assert.ok(Number(els["battery-text"].textContent) < 100, "đèn bật thì hao pin");
key("0");
assert.match(els.level.textContent, /đèn tắt/);
key("ArrowUp"); key("ArrowRight"); key("ArrowDown"); key("ArrowLeft"); key("9"); key(" ");

// Chạm và vuốt ngẫu nhiên khắp màn hình, cả phím, qua nhiều ván.
let games = 0;
let r = 12345;
const rand = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
for (let k = 0; k < 30000 && games < 4; k++) {
  if (rand() < 0.06) tap(rand() * view.w, rand() * view.h, rand() < 0.3 ? (rand() - 0.5) * 120 : 0, rand() < 0.3 ? (rand() - 0.5) * 120 : 0);
  if (rand() < 0.01) key(String(1 + Math.floor(rand() * 9)));
  if (rand() < 0.005) key(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "0"][Math.floor(rand() * 5)]);
  tick(16);
  if (!els.over.hidden) {
    games++;
    assert.match(els["over-stats"].textContent, /Về được \d+ hẻm/);
    assert.ok(els["over-reason"].textContent.length > 3);
    assert.ok(Number(els["over-score"].textContent) >= 0);
    els.again.fire("click");
    assert.equal(els.over.hidden, true);
  }
}
assert.ok(games >= 2, "bấm bừa thì có lúc thua và hiện màn tổng kết (" + games + " ván)");
assert.ok(Object.keys(store).some((k) => k.includes("hem-len-den")), "lưu kỷ lục");

// Chơi khéo bằng cách chạm và vuốt đúng chỗ đèn trên màn hình: bé về được nhiều hẻm, có hiệu ứng về nhà.
{
  const UI = window.HemDenUI, G = window.HemDen;
  els.again.fire("click"); els.start.fire("click");
  let arrived = 0, lastN = -1, swipes = 0, taps = 0;
  for (let k = 0; k < 6000 && els.over.hidden; k++) {
    const s = UI.state();
    if (s.n !== lastN) { if (lastN >= 0) arrived++; lastN = s.n; }
    if (k % 6 === 0 && s.phase !== "home") {
      const w = s.walker, lv = s.lv, need = [];
      for (let j = 1; j <= 2; j++) if (w.i + j < lv.path.length - 1) need.push(lv.path[w.i + j]);
      let done = false;
      for (const c of need) {
        if (G.isLit(s, c) || done) continue;
        lv.lamps.forEach((lk, i) => {
          if (done) return;
          for (const d of lv.useful[i]) {
            if (!lv.rays[i][d].includes(c) || G.unsafe(s, i, d) || s.dirs[i] === d) continue;
            const p = UI.at(lk), cs = UI.cell(), [dx, dy] = G.DIRS[d];
            tap(p.x, p.y, dx * cs * 0.6, dy * cs * 0.6); swipes++; done = true; return;
          }
        });
      }
      if (!done) lv.lamps.forEach((lk, i) => {
        if (done || s.dirs[i] < 0) return;
        if (!need.some((c) => lv.rays[i][s.dirs[i]].includes(c))) {
          const p = UI.at(lk), cs = UI.cell(), [dx, dy] = G.DIRS[s.dirs[i]];
          tap(p.x, p.y, dx * cs * 0.6, dy * cs * 0.6); swipes++; done = true; // vuốt lại hướng đang bật để tắt
        }
      });
      if (!done && k % 300 === 0) { const p = UI.at(lv.lamps[0]); tap(p.x, p.y); tap(p.x, p.y); taps += 2; }
    }
    tick(16);
  }
  assert.ok(arrived >= 4, "chơi khéo bằng chạm về được ít nhất 4 hẻm, được " + arrived);
  assert.ok(Number(els.score.textContent) > 400, "điểm tăng khi về nhà");
  console.log("Chơi khéo bằng vuốt: về " + arrived + " hẻm, " + swipes + " lần vuốt, điểm " + els.score.textContent + ".");
  if (!els.over.hidden) els.again.fire("click");
}

// Tạm dừng khi rời tab: pin không hao.
key("1"); key("2");
run(0.2);
const bat = els["battery-text"].textContent;
document.hidden = true; for (const fn of listeners.visibilitychange) fn();
run(2);
assert.equal(els["battery-text"].textContent, bat, "rời tab thì pin không hao");
document.hidden = false; for (const fn of listeners.visibilitychange) fn();
run(0.2);
els.mute.fire("click");
assert.equal(els.mute.attrs["aria-pressed"], "true");

// Điện thoại nhỏ và màn hình nằm ngang: đổi cỡ giữa ván, vẫn bấm được, không lỗi vẽ.
for (const [w, h] of [[320, 560], [800, 360], [320, 480]]) {
  view.w = w; view.h = h;
  for (const fn of listeners.wresize || []) fn();
  assert.equal(els.stage.width, w * 2, "canvas theo đúng bề rộng hiển thị");
  for (let k = 0; k < 2500; k++) {
    if (rand() < 0.08) tap(rand() * w, rand() * h, rand() < 0.3 ? (rand() - 0.5) * 100 : 0, 0);
    tick(16);
    if (!els.over.hidden) { games++; els.again.fire("click"); }
  }
}
console.log("Giao diện: chạy " + games + " ván chạm, vuốt và phím ngẫu nhiên, " + drawCalls + " lệnh vẽ, không lỗi.");
