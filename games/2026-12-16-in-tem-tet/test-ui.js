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
  const grad = { addColorStop(o) { assert.ok(Number.isFinite(o)); } };
  return new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === "createLinearGradient" || k === "createRadialGradient") return (...a) => { for (const v of a) assert.ok(Number.isFinite(v), "gradient nhận số lỗi"); return grad; };
      if (k === "measureText") return (txt) => ({ width: String(txt).length * 7 });
      return (...args) => {
        drawCalls++;
        for (const a of args) if (typeof a === "number") assert.ok(Number.isFinite(a), "lệnh vẽ " + String(k) + " nhận số lỗi");
      };
    },
    set(t, k, v) {
      if (typeof v === "number") assert.ok(Number.isFinite(v), "thuộc tính " + String(k) + " nhận số lỗi");
      t[k] = v; return true;
    },
  });
}

const listeners = {};
const view = { w: 390, h: 620 };
function el(id) {
  return {
    id, hidden: id === "over" || id === "quit", disabled: false, textContent: "", innerHTML: "", className: "", width: 0, height: 0,
    _l: {}, attrs: {},
    addEventListener(type, fn) { (this._l[type] = this._l[type] || []).push(fn); },
    fire(type, ev) { for (const fn of this._l[type] || []) fn(Object.assign({ preventDefault() {}, pointerId: 1, pointerType: "touch" }, ev)); },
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
  devicePixelRatio: 3, matchMedia: (q) => ({ matches: !!process.env.REDUCE && /reduce/.test(q) }),
  addEventListener(type, fn) { (listeners["w" + type] = listeners["w" + type] || []).push(fn); },
};
const document = {
  hidden: false,
  getElementById: (id) => els[id],
  addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
};
const store = {};
const sandbox = {
  window, document, console, Math, Date: { now: () => 424242 + Math.floor(now) }, JSON, parseInt, Number, String, Map, Set, Array, Object,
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
const G = sandbox.InTem || window.InTem;
assert.ok(G, "game.js gắn InTem vào window");
window.InTem = G;
// Bắt lấy ván đang chơi để biết lời giải khi lái bằng bàn phím.
let game = null;
const origNew = G.newGame;
G.newGame = (o) => (game = origNew(o));
vm.runInContext(fs.readFileSync(path.join(__dirname, "ui.js"), "utf8"), sandbox);
let stampCalls = 0;
const origStamp = G.stamp;
G.stamp = (...a) => { const ev = origStamp(...a); if (ev) stampCalls++; return ev; };

function tick(ms) {
  now += ms;
  const q = rafQueue; rafQueue = [];
  for (const fn of q) fn(now);
  for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= now) { const t = timers.splice(i, 1)[0]; t.fn(); }
}
function run(sec) { for (let t = 0; t < sec * 1000; t += 16) tick(16); }
function key(k) { for (const fn of listeners.keydown || []) fn({ key: k, preventDefault() {} }); }

run(0.4);
assert.ok(drawCalls > 0, "màn mở đầu có vẽ");
assert.equal(els.title.hidden, false);
assert.equal(els.stage.width, 390 * 2, "canvas tối đa gấp đôi mật độ điểm ảnh");
els.start.fire("click");
assert.equal(els.title.hidden, true, "bấm Vào ca in thì vào chơi");
run(0.3);
assert.match(els.level.textContent, /^Tờ 1/);
assert.equal(game.started, false, "đồng hồ chưa chạy khi chưa đóng khuôn");

// Lái bằng bàn phím theo lời giải: chọn khuôn, đưa con trỏ về góc, dời tới chỗ, Enter.
function solveSheetByKeys() {
  const sh = game.sheet;
  for (const p of sh.solution) {
    const shape = G.SHAPES[sh.tray[p.ti]];
    key(String(p.ti + 1));
    key("ArrowUp");
    for (let i = 0; i < sh.N; i++) { key("ArrowUp"); key("ArrowLeft"); }
    for (let i = 0; i < p.r0 + shape.ar; i++) key("ArrowDown");
    for (let i = 0; i < p.c0 + shape.ac; i++) key("ArrowRight");
    key("Enter");
    run(0.05);
  }
}
for (let k = 0; k < 5; k++) {
  const before = game.sheets;
  solveSheetByKeys();
  assert.equal(game.sheets, before + 1, "lái bằng phím in xong tờ " + (k + 1));
  run(1.4);
  assert.equal(game.trans, 0);
}
assert.equal(String(els.sheets.textContent), "5");
assert.ok(game.streak === 5 && Number(els.score.textContent) > 0, "năm tờ sạch liên tiếp");
assert.match(els.level.textContent, /Chuỗi sạch 5/);

// Chạm vào ô không phải ô neo của bóng gợi ý thì vẫn đóng đúng chỗ gợi ý.
{
  const evHint = G.hint(game);
  run(0.05);
  assert.ok(evHint.place);
  const sh = game.sheet, shape = G.SHAPES[sh.tray[evHint.place.ti]];
  const [dr, dc] = shape.cells[shape.cells.length - 1];
  const p = window.InTemView.cellCenter(evHint.place.r0 + dr, evHint.place.c0 + dc);
  const n0 = game.placed.length;
  els.stage.fire("pointerdown", { clientX: p.x, clientY: p.y });
  els.stage.fire("pointerup", { clientX: p.x, clientY: p.y });
  run(0.05);
  const last = game.placed[game.placed.length - 1];
  assert.equal(game.placed.length, n0 + 1, "chạm bóng gợi ý thì đóng");
  assert.deepEqual([last.ti, last.r0, last.c0], [evHint.place.ti, evHint.place.r0, evHint.place.c0], "đóng đúng chỗ gợi ý");
  // Chạm thẳng một ô (không có bóng) thì đóng khuôn đang chọn lấy ô đó làm tâm.
  const s0 = stampCalls;
  const q = window.InTemView.cellCenter(0, 0);
  els.stage.fire("pointerdown", { clientX: q.x, clientY: q.y });
  els.stage.fire("pointerup", { clientX: q.x, clientY: q.y });
  if (!game.trans) assert.equal(stampCalls, s0 + 1, "chạm một ô thì đóng khuôn");
  run(1.3);
}
// Gỡ và gợi ý qua nút.
key(String(game.sheet.solution[0].ti + 1)); key("ArrowUp"); key("Enter"); run(0.3);
const h0 = game.hints;
els.hint.fire("click"); run(0.2);
assert.equal(game.hints, h0 + 1);
els.clear.fire("click"); run(0.2);
els.undo.fire("click"); run(0.2);

// Bấm ngẫu nhiên khắp màn hình (khay, giấy, ngoài), cả phím, qua nhiều ván.
let games = 0;
const stampsBefore = stampCalls;
let r = 12345;
const rand = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const keys = ["1", "2", "3", "4", "5", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", " ", "z", "h"];
for (let k = 0; k < 9000 && games < 3; k++) {
  if (rand() < 0.12) {
    const x = rand() * view.w, y = rand() * view.h;
    els.stage.fire("pointerdown", { clientX: x, clientY: y });
    if (rand() < 0.5) els.stage.fire("pointermove", { clientX: x + (rand() - 0.5) * 60, clientY: y + (rand() - 0.5) * 60 });
    els.stage.fire("pointerup", { clientX: x, clientY: y });
  }
  if (rand() < 0.03) els.stage.fire("pointermove", { clientX: rand() * view.w, clientY: rand() * view.h, pointerType: "mouse" });
  if (rand() < 0.03) key(keys[Math.floor(rand() * keys.length)]);
  if (rand() < 0.004) els.undo.fire("click");
  tick(16);
  if (!els.over.hidden) {
    games++;
    assert.match(els["over-stats"].textContent, /tờ sạch/);
    assert.ok(Number(els["over-score"].textContent) >= 0);
    els.again.fire("click");
    assert.equal(els.over.hidden, true);
  }
}
assert.ok(games >= 1, "bấm bừa thì có lúc hết ca và hiện màn tổng kết");
assert.ok(stampCalls - stampsBefore > 20, "chạm lên giấy có đóng khuôn: " + (stampCalls - stampsBefore));
assert.ok(Object.keys(store).some((k) => k.includes("in-tem-tet")), "lưu kỷ lục");

// Chế độ thong thả: không hết giờ, có nút nghỉ tay.
els.again.fire("click"); run(0.1);
key("1"); key("ArrowUp"); key("Enter"); run(0.2);
assert.ok(game.started);
run(65);
assert.equal(els.over.hidden, false, "để đồng hồ chạy hết thì hết ca");
els.menu.fire("click");
assert.equal(els.title.hidden, false);
els["start-free"].fire("click"); run(0.2);
assert.equal(game.mode, "free");
assert.equal(els.quit.hidden, false);
assert.equal(els["score-label"].textContent, "Chuỗi sạch");
solveSheetByKeys(); run(1.2);
run(70);
assert.equal(els.over.hidden, true, "thong thả không hết giờ");
els.quit.fire("click"); run(1);
assert.equal(els.over.hidden, false);
assert.match(els["over-score"].textContent, /tờ/);
els.again.fire("click"); run(0.2);

// Tạm dừng khi rời tab.
els.start.fire("click");
key("1"); key("ArrowUp"); key("Enter"); run(0.2);
const c0 = game.clock;
document.hidden = true; for (const fn of listeners.visibilitychange) fn();
run(2);
assert.equal(game.clock, c0, "rời tab thì đồng hồ dừng");
document.hidden = false; for (const fn of listeners.visibilitychange) fn();
run(0.2);
els.mute.fire("click");
assert.equal(els.mute.attrs["aria-pressed"], "true");

// Điện thoại nhỏ và màn hình nằm ngang: đổi cỡ giữa ván, vẫn bấm được, không lỗi vẽ.
for (const [w, h] of [[320, 560], [320, 440], [800, 360], [1200, 700]]) {
  view.w = w; view.h = h;
  for (const fn of listeners.wresize || []) fn();
  assert.equal(els.stage.width, w * 2, "canvas theo đúng bề rộng hiển thị");
  for (let k = 0; k < 700; k++) {
    if (rand() < 0.15) {
      const x = rand() * w, y = rand() * h;
      els.stage.fire("pointerdown", { clientX: x, clientY: y });
      els.stage.fire("pointerup", { clientX: x, clientY: y });
    }
    if (rand() < 0.02) key(keys[Math.floor(rand() * keys.length)]);
    tick(16);
    if (!els.over.hidden) els.again.fire("click");
  }
  // Ván mới ở cỡ này vẫn lái được tới xong tờ.
  els.again.fire("click"); if (!els.title.hidden) els.start.fire("click");
  run(0.1);
  solveSheetByKeys();
  assert.equal(game.sheets, 1, "xong tờ ở cỡ " + w + "×" + h);
  run(1.2);
}

if (process.env.REDUCE) {
  console.log("Giảm chuyển động: chạy lại toàn bộ, không lỗi.");
} else {
  // Chạy lại toàn bộ với cài đặt giảm chuyển động.
  const out = require("node:child_process").execFileSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { REDUCE: "1" }) });
  process.stdout.write(out);
  console.log("Giao diện: chạy " + games + " ván bấm ngẫu nhiên, " + drawCalls + " lệnh vẽ, không lỗi.");
}
