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
  const grad = { addColorStop(o, c) { assert.ok(Number.isFinite(o), "điểm dừng màu lỗi"); } };
  return new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === "createLinearGradient" || k === "createRadialGradient") {
        return (...args) => { for (const a of args) assert.ok(Number.isFinite(a), "dải màu nhận số lỗi"); return grad; };
      }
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
const view = { w: 390, h: 640 };
function el(id) {
  return {
    id, hidden: id === "over" || id === "tail" || id === "mult", textContent: "", innerHTML: "", className: "", width: 0, height: 0, disabled: false,
    _l: {}, attrs: {}, style: {},
    addEventListener(type, fn) { (this._l[type] = this._l[type] || []).push(fn); },
    fire(type, ev) { for (const fn of this._l[type] || []) fn(Object.assign({ preventDefault() {} }, ev)); },
    setAttribute(k, v) { this.attrs[k] = v; },
    getBoundingClientRect() { return { left: 0, top: 0, width: view.w, height: view.h }; },
    getContext() { return fakeCtx(); },
    setPointerCapture() {},
    focus() { focused = id; },
  };
}
let focused = null;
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
window.RongRan = sandbox.RongRan || sandbox.window.RongRan;
assert.ok(window.RongRan, "game.js gắn RongRan vào window");
vm.runInContext(fs.readFileSync(path.join(__dirname, "ui.js"), "utf8"), sandbox);
const UI = window.RongRanUI;
assert.ok(UI, "ui.js cho đọc trạng thái");

function tick(ms) {
  now += ms;
  const q = rafQueue; rafQueue = [];
  for (const fn of q) fn(now);
  for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= now) { const t = timers.splice(i, 1)[0]; t.fn(); }
}
function run(sec) { for (let t = 0; t < sec * 1000; t += 16) tick(16); }
function key(type, k, extra) { for (const fn of listeners[type] || []) fn(Object.assign({ key: k, repeat: false, preventDefault() {} }, extra)); }
function wfire(type, ev) { for (const fn of listeners["w" + type] || []) fn(Object.assign({ preventDefault() {} }, ev)); }
const down = (id, x, y) => els.stage.fire("pointerdown", { pointerId: id, clientX: x, clientY: y });
const move = (id, x, y) => wfire("pointermove", { pointerId: id, clientX: x, clientY: y });
const upP = (id) => wfire("pointerup", { pointerId: id });
const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

// Màn mở đầu: có vẽ, đoàn rồng rắn tự chạy làm nền.
run(0.5);
assert.ok(drawCalls > 0, "màn mở đầu có vẽ");
assert.equal(els.title.hidden, false);
assert.equal(focused, "start", "nút bắt đầu được chọn sẵn");
const demo = UI.state();
assert.ok(demo && demo.demo && demo.t > 0.3, "màn mở đầu có đoàn chạy thử");
// Phím Enter bắt đầu ván.
key("keydown", "Enter");
assert.equal(els.title.hidden, true, "Enter là vào chơi");
let s = UI.state();
assert.notEqual(s, demo);
run(0.3);
assert.match(els.level.textContent, /^0:00 · Mức 1 · Mốc 128/);
assert.equal((els.lives.innerHTML.match(/class="on"/g) || []).length, 3);
assert.equal(els.tail.hidden, false); assert.equal(els.tail.textContent, "ĐUÔI 2");
assert.ok(els.tail.style.background, "chip đuôi mang màu của số");
assert.equal(els.tail.style.color, "#2a1030", "đuôi 2 nền vàng thì chữ tím đậm cho dễ đọc");
assert.equal(els.mult.hidden, false); assert.equal(els.mult.textContent, "NHÂN ×1");
assert.equal(els.level.textContent.includes("rét"), false);
assert.equal(els.pause.disabled, false, "đang chơi thì nút tạm dừng bấm được");
const W = s.w, H = s.h;
assert.ok(Math.abs(Math.min(W, H) - 360) < 1e-6, "cạnh ngắn của sân khoảng 360 đơn vị");

// Lái bằng cần ảo: neo ở chỗ chạm, kéo sang phải thì đầu quay sang phải.
down(1, 200, 400); move(1, 260, 400);
run(0.6);
assert.ok(angDiff(s.head.ang, 0) < 0.05, "kéo sang phải thì đầu rồng quay sang phải");
// Vùng chết 10 điểm ảnh: kéo nhẹ không đổi hướng muốn.
move(1, 205, 403);
run(0.05);
assert.ok(angDiff(s.steer == null ? 99 : s.steer, Math.atan2(3, 5)) > 0.3, "trong vùng chết không lái theo");
// Kéo xa quá 50 thì neo trượt theo ngón tay: kéo lùi lại một chút là đổi hướng ngay.
move(1, 400, 400); move(1, 330, 400);
run(0.05);
assert.ok(angDiff(s.steer, Math.PI) < 0.01, "neo trượt theo ngón: kéo lùi là quay đầu");
upP(1);
run(0.05);
assert.equal(s.steer, null, "nhả tay thì đầu rồng chạy thẳng");
// Phím mũi tên và WASD, 8 hướng, vẫn qua giới hạn tốc độ quay.
key("keydown", "ArrowUp");
const a0 = s.head.ang;
run(0.05);
assert.ok(angDiff(s.head.ang, a0) <= 270 * Math.PI / 180 * 0.07, "quay có giới hạn");
run(0.8);
assert.ok(angDiff(s.head.ang, -Math.PI / 2) < 0.05, "mũi tên lên thì đầu đi lên");
key("keydown", "d");
run(0.6);
assert.ok(angDiff(s.head.ang, -Math.PI / 4) < 0.05, "lên + D là hướng chéo");
key("keyup", "ArrowUp"); key("keyup", "d");
run(0.05);
assert.equal(s.steer, null);

// Chơi bừa nhiều ván: kéo ngẫu nhiên, phím ngẫu nhiên, đổi ván bằng nút và bằng phím Enter.
let games = 0;
let r = 12345;
const rand = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
let dragging = false, held = null;
const KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "w", "a", "s", "d"];
let records = 0;
for (let k = 0; k < 60000 && games < 3; k++) {
  if (!dragging && rand() < 0.03) { down(2, rand() * 390, rand() * 640); dragging = true; }
  else if (dragging && rand() < 0.08) move(2, rand() * 390, rand() * 640);
  else if (dragging && rand() < 0.02) { upP(2); dragging = false; }
  if (rand() < 0.01) { if (held) key("keyup", held); held = KEYS[Math.floor(rand() * KEYS.length)]; key("keydown", held); }
  tick(16);
  if (!els.over.hidden) {
    games++;
    if (/KỶ LỤC MỚI/.test(els["over-best"].innerHTML)) records++;
    assert.match(els["over-stats"].textContent, /^Số lớn nhất \d+ · Nhân cao nhất ×\d · Lên mây \d+ lần · Chơi \d+:\d\d\.$/);
    const st = UI.state().stats;
    assert.ok(els["over-why"].textContent.startsWith("Dang tay " + st.blocks + "/" + st.lunges + " cú vồ."), "thẻ thua ghi số cú chặn");
    if (!st.lunges || st.blocks / st.lunges < 0.5) assert.match(els["over-why"].textContent, /đưa đầu rồng vào giữa ông và bé cuối/);
    if (!st.clouds) assert.match(els["over-why"].textContent, /còn thiếu \d+ nữa là lên mây/);
    assert.ok(els["over-verse"].textContent.length > 10, "có một câu kết");
    assert.equal(UI.paused(), false); assert.equal(els.toast.className, "", "thẻ thua không còn thông báo nào đè lên");
    assert.equal(els.pause.disabled, true, "thua rồi thì nút tạm dừng tắt");
    assert.ok(Number(els["over-score"].textContent) >= 0);
    assert.equal(els.again.disabled, true, "nút chơi lại khoá một chút để khỏi bấm nhầm");
    key("keydown", "Enter");
    assert.equal(els.over.hidden, false, "Enter lúc nút còn khoá thì chưa chơi lại");
    run(0.75);
    assert.equal(els.again.disabled, false);
    assert.equal(focused, "again", "nút chơi lại được chọn sẵn");
    if (games % 2) els.again.fire("click"); else key("keydown", " ");
    assert.equal(els.over.hidden, true, "chơi lại bằng nút hoặc phím cách");
    assert.equal(UI.state().khan, 0);
    if (dragging) { upP(2); dragging = false; }
  }
}
if (held) key("keyup", held);
assert.ok(games >= 2, "lái bừa thì có lúc thua và hiện màn tổng kết");
assert.ok(records >= 1, "ván đầu có điểm là kỷ lục mới");
assert.ok(Object.keys(store).some((k) => k.includes("rong-ran-len-may:best")), "lưu kỷ lục");

// Tạm nghỉ khi rời tab: thời gian không chạy; quay lại vẫn nghỉ, chỉ chơi tiếp khi chạm hoặc bấm phím cách.
s = UI.state();
run(0.5);
document.hidden = true; for (const fn of listeners.visibilitychange) fn();
const t0 = s.t;
run(3);
assert.equal(s.t, t0, "rời tab thì dừng");
document.hidden = false; for (const fn of listeners.visibilitychange) fn();
run(1);
assert.equal(s.t, t0, "quay lại tab vẫn tạm nghỉ, chờ người chơi");
assert.match(els.toast.textContent, /Tạm nghỉ/);
key("keydown", "ArrowLeft"); key("keyup", "ArrowLeft");
run(0.3);
assert.equal(s.t, t0, "phím lái không làm chơi tiếp");
down(5, 100, 100); upP(5);
run(0.5);
assert.ok(s.t > t0, "chạm thì chơi tiếp");
// Mất focus cửa sổ cũng tạm nghỉ; phím cách chơi tiếp.
wfire("blur", {});
const t1 = s.t;
run(1);
assert.equal(s.t, t1);
key("keydown", " ");
run(0.3);
assert.ok(s.t > t1, "phím cách chơi tiếp");
// Nút ⏸ trên thanh trên cùng (điện thoại không có phím P).
els.pause.fire("click");
const tb = s.t; run(1); assert.equal(s.t, tb, "nút ⏸ là tạm dừng");
assert.equal(els.pause.textContent, "▶"); assert.equal(els.pause.attrs["aria-pressed"], "true");
assert.match(els.toast.className, /mid/, "thông báo tạm nghỉ nằm giữa sân");
els.pause.fire("click"); run(0.3); assert.ok(s.t > tb, "bấm ▶ là chơi tiếp");
assert.equal(els.pause.textContent, "⏸");
// Rời tab đúng lúc các bé đang ngã: thẻ thua hiện ra không bị kẹt thông báo tạm nghỉ.
{
  const g = UI.state();
  g.khan = 2; g.rest = 0;
  const tl = g.kids[g.kids.length - 1];
  Object.assign(g.doc, { state: "lunge", x: tl.x + 20, y: tl.y + 20, dx: -0.7, dy: -0.7, went: 0, ex: tl.x - 100, ey: tl.y - 100 });
  for (let i = 0; i < 40 && !g.over; i++) tick(16);
  assert.ok(g.over, "dựng được lúc bị xin khúc cuối");
  {
    document.hidden = true; for (const fn of listeners.visibilitychange) fn();
    run(1.5);
    assert.equal(els.over.hidden, false);
    assert.equal(UI.paused(), false); assert.equal(els.toast.className, "");
    document.hidden = false; for (const fn of listeners.visibilitychange) fn();
    run(0.8);
    // Phím cách đang đứng trên nút Chơi lại: để nút tự bấm, không chạy start hai lần.
    const before = UI.state();
    key("keydown", " ", { target: { tagName: "BUTTON" } });
    assert.equal(UI.state(), before, "phím cách trên nút không tự bắt đầu ván");
    els.again.fire("click");
    assert.equal(els.over.hidden, true);
    s = UI.state();
    run(0.3);
  }
}
// Phím P tạm dừng và chơi tiếp.
key("keydown", "p");
const t2 = s.t; run(1); assert.equal(s.t, t2, "P là tạm dừng");
assert.equal(UI.paused(), true);
key("keydown", "P"); run(0.3); assert.ok(s.t > t2, "bấm P lần nữa là chơi tiếp");

// Lần vồ đầu tiên của ván: cả sân chạy chậm 0,6 lần trong lúc thầy khom người; lần sau chạy bình thường.
{
  const g = UI.state();
  g.stats.lunges = 0; g.rest = 0; g.t = Math.max(g.t, 20);
  g.kids = [16, 8, 4, 2].map((v) => ({ id: g.nextId++, v, x: g.head.x, y: g.head.y })); window.RongRan.placeKids(g);
  const tl = g.kids[3];
  Object.assign(g.doc, { state: "prowl", cd: 0, x: Math.min(g.w - 30, tl.x + 60), y: tl.y });
  for (let i = 0; i < 30 && g.doc.state !== "tele"; i++) { g.bowls = []; tick(16); }
  assert.equal(g.doc.state, "tele"); assert.equal(g.stats.lunges, 1);
  const t0 = g.t; tick(16); tick(16); tick(16); tick(16); tick(16);
  assert.ok(Math.abs((g.t - t0) - 0.08 * 0.6) < 0.01, "lần vồ đầu: chạy chậm 0,6 lần");
  assert.match(els.toast.textContent, /chắn ngang vạch/);
  run(3);
}
// Tắt âm bằng nút và phím M, nhớ cho lần sau.
els.mute.fire("click");
assert.equal(els.mute.attrs["aria-pressed"], "true");
assert.equal(store["dotgame:rong-ran-len-may:mute"], "1");
key("keydown", "m");
assert.equal(els.mute.attrs["aria-pressed"], "false", "phím M bật lại âm");
assert.equal(store["dotgame:rong-ran-len-may:mute"], "0");
// Nút giảm chuyển động.
els.motion.fire("click");
assert.equal(UI.reduced(), true); assert.equal(els.motion.attrs["aria-pressed"], "true");
run(1);
els.motion.fire("click");
assert.equal(UI.reduced(), false);

// Điện thoại nhỏ và màn hình nằm ngang: đổi cỡ giữa ván, sân đổi theo, vẫn chơi được, không lỗi vẽ.
for (const [w, h] of [[320, 500], [800, 330], [390, 640]]) {
  view.w = w; view.h = h;
  for (const fn of listeners.wresize || []) fn();
  assert.equal(els.stage.width, w * 2, "canvas theo đúng bề rộng hiển thị");
  for (let k = 0; k < 1500; k++) {
    if (k % 50 === 0) { down(4, rand() * w, rand() * h); move(4, rand() * w, rand() * h); }
    if (k % 50 === 25) upP(4);
    tick(16);
    const st = UI.state();
    if (!els.over.hidden) { run(0.75); els.again.fire("click"); continue; }
    assert.ok(st.head.x >= 0 && st.head.x <= st.w && st.head.y >= 0 && st.head.y <= st.h, "đầu rồng nằm trong sân");
  }
  const st = UI.state();
  assert.ok(Math.abs(st.w - w / Math.max(w > h ? 0.9 : 0.75, Math.min(1.5, Math.min(w, h) / 360))) < 1e-6, "sân logic theo cỡ màn hình (màn ngang không thu chữ dưới 0,9)");
}
console.log("Giao diện: chạy " + games + " ván lái bừa, " + drawCalls + " lệnh vẽ, không lỗi.");
