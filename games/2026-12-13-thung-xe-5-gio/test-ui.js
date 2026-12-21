"use strict";
// Chạy giao diện trong DOM giả lập để bắt lỗi khi vẽ và khi thao tác: node test-ui.js
// Chạy hai lần: bản nhiều tệp (index.html + game.js + ui.js) và bản một tệp choi-ngay.html.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { build } = require("./build-choi-ngay.js");

const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");

function boot(html, scripts, label) {
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  let drawCalls = 0;
  function fakeCtx() {
    const grad = { addColorStop(o) { assert.ok(Number.isFinite(o)); } };
    return new Proxy({}, {
      get(t, k) {
        if (k in t) return t[k];
        if (k === "createLinearGradient" || k === "createRadialGradient") return (...a) => { for (const v of a) assert.ok(Number.isFinite(v), "gradient nhận số lỗi"); return grad; };
        return (...args) => {
          drawCalls++;
          for (const a of args) if (typeof a === "number") assert.ok(Number.isFinite(a), label + ": lệnh vẽ " + String(k) + " nhận số lỗi");
        };
      },
      set(t, k, v) { if (typeof v === "number") assert.ok(Number.isFinite(v), "gán " + String(k) + " số lỗi"); t[k] = v; return true; },
    });
  }
  const listeners = {};
  const view = { w: 390, h: 520 };
  function el(id) {
    return {
      id, hidden: id === "over", textContent: "", innerHTML: "", className: "", width: 0, height: 0, disabled: false,
      _l: {}, attrs: {},
      addEventListener(type, fn) { (this._l[type] = this._l[type] || []).push(fn); },
      fire(type, ev) { if (type === "click" && this.disabled) return; for (const fn of this._l[type] || []) fn(Object.assign({ preventDefault() {}, pointerType: "touch", pointerId: 1 }, ev)); },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getBoundingClientRect() { return { left: 0, top: 0, width: view.w, height: view.h }; },
      getContext() { return fakeCtx(); },
      focus() {},
    };
  }
  const els = Object.fromEntries(ids.map((id) => [id, el(id)]));
  let rafQueue = [], now = 0;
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
    window, document, console, Math, Date, JSON, parseInt, Number, String, Map, Set, Array, Object, Error, Proxy,
    requestAnimationFrame: (fn) => rafQueue.push(fn),
    setTimeout: (fn, ms) => { timers.push({ at: now + (ms || 0), fn }); return timers.length; },
    clearTimeout: () => {},
    performance: { now: () => now },
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
  };
  sandbox.globalThis = sandbox;
  window.document = document;
  vm.createContext(sandbox);
  for (const src of scripts) {
    vm.runInContext(src, sandbox);
    if (sandbox.ThungXe && !window.ThungXe) window.ThungXe = sandbox.ThungXe;
  }
  assert.ok(window.ThungXeUI, label + ": ui.js đã chạy");
  function tick(ms) {
    now += ms;
    const q = rafQueue; rafQueue = [];
    for (const fn of q) fn(now);
    for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= now) { const t = timers.splice(i, 1)[0]; t.fn(); }
  }
  const run = (sec) => { for (let t = 0; t < sec * 1000; t += 16) tick(16); };
  const key = (k, extra) => { for (const fn of listeners.keydown || []) fn(Object.assign({ key: k, preventDefault() {} }, extra)); };
  const resize = (w, h) => { view.w = w; view.h = h; for (const fn of listeners.wresize || []) fn(); };
  return { els, listeners, view, store, tick, run, key, resize, ui: window.ThungXeUI, G: window.ThungXe, draws: () => drawCalls, document };
}

// Người chơi máy qua giao diện: kéo từng món theo lời giải (có xoay bằng nút Xoay).
function waitIdle(h) {
  for (let k = 0; k < 300; k++) {
    const s = h.ui.state();
    if (!s || s.over || (s.phase === "play" && h.ui.geom().truck === "idle")) return;
    h.tick(16);
  }
}
function playTripByDrag(h, touch) {
  waitIdle(h);
  const s = h.ui.state(), pz = s.pz, trip = s.trip;
  // Bấm bừa có thể đã để lại món sai chỗ: nhấc hết bằng nút Nhấc lại.
  for (let k = 0; k < 8 && Object.keys(s.placed).length; k++) h.els.undo.fire("click");
  assert.equal(Object.keys(s.placed).length, 0, "nút Nhấc lại nhấc được hết món");
  for (const it of pz.items) {
    if (s.placed[it.id]) continue;
    const want = pz.solution[it.id];
    h.key(String(it.id + 1));
    let guard = 0;
    while (s.rot[it.id] !== want.rot && guard++ < 4) h.els.rotate.fire("click");
    assert.equal(s.rot[it.id], want.rot, "nút Xoay xoay món");
    const g = h.ui.geom(), slot = g.slots[it.id];
    const sh = h.G.rotate(it.shape, want.rot), dm = h.G.dims(sh);
    const lift = touch ? g.cell * 1.1 : 0;
    const tx = g.bed.x + (want.x + dm.w / 2) * g.cell, ty = g.bed.y + (want.y + dm.h / 2) * g.cell + lift;
    const pt = touch ? "touch" : "mouse";
    h.els.stage.fire("pointerdown", { clientX: slot.x + slot.w / 2, clientY: slot.y + slot.h / 2, pointerType: pt });
    for (let k = 1; k <= 5; k++) {
      h.els.stage.fire("pointermove", { clientX: slot.x + slot.w / 2 + (tx - slot.x - slot.w / 2) * k / 5, clientY: slot.y + slot.h / 2 + (ty - slot.y - slot.h / 2) * k / 5, pointerType: pt });
      h.tick(16);
    }
    h.els.stage.fire("pointerup", { clientX: tx, clientY: ty, pointerType: pt });
    h.tick(16);
    assert.ok(s.placed[it.id] || s.trip !== trip || s.phase !== "play", "kéo thả đặt được " + it.name + " ở chuyến " + trip);
  }
  assert.ok(s.phase === "done" || s.trip > trip || s.over, "xong chuyến bằng kéo thả");
}

function randomMess(h, n, w, ht) {
  let r = 99;
  const rand = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let k = 0; k < n; k++) {
    const x = rand() * w, y = rand() * ht, pt = rand() < 0.5 ? "touch" : "mouse";
    h.els.stage.fire("pointerdown", { clientX: x, clientY: y, pointerType: pt });
    if (rand() < 0.6) for (let m = 0; m < 3; m++) { h.els.stage.fire("pointermove", { clientX: x + (rand() - 0.5) * 200, clientY: y + (rand() - 0.5) * 200, pointerType: pt }); h.tick(16); }
    h.els.stage.fire("pointerup", { clientX: x + (rand() - 0.5) * 100, clientY: y + (rand() - 0.5) * 100, pointerType: pt });
    if (rand() < 0.08) h.key(String(1 + Math.floor(rand() * 6)));
    if (rand() < 0.05) h.key(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", "r", "z", "Escape"][Math.floor(rand() * 8)]);
    if (rand() < 0.03) h.els.rotate.fire("click");
    if (rand() < 0.02) h.els.undo.fire("click");
    if (rand() < 0.01) h.els.hint.fire("click");
    h.tick(16);
    if (!h.els.over.hidden) h.els.again.fire("click");
  }
}

function suite(h, label) {
  h.run(0.5);
  assert.ok(h.draws() > 0, label + ": màn mở đầu có vẽ");
  assert.equal(h.els.title.hidden, false);
  h.els.start.fire("click");
  assert.equal(h.els.title.hidden, true, "bấm Vào ca thì vào chơi");
  h.run(0.6);
  assert.match(h.els.level.textContent, /^Chuyến 1/);
  assert.match(h.els.clock.textContent, /^16:0\d$/);
  assert.equal(h.els.stage.width, 390 * 2, "canvas tối đa 2 lần mật độ điểm ảnh");

  // Chơi bằng kéo thả cảm ứng ba chuyến liền, rồi kiểm tra điểm, chuỗi và giờ thưởng.
  for (let k = 0; k < 3; k++) playTripByDrag(h, true);
  h.run(1.6);
  const s = h.ui.state();
  assert.equal(s.trips, 3); assert.equal(s.trip, 4);
  assert.ok(Number(h.els.score.textContent) > 0);
  assert.match(h.els.level.textContent, /Gọn liên tiếp ×3/);
  // Đặt sai bằng chạm: bị từ chối, hiện lời nhắc.
  waitIdle(h);
  const g = h.ui.geom(), blocked = s.pz.blocked[0];
  h.key("1");
  h.els.stage.fire("pointerdown", { clientX: g.bed.x + (blocked % s.pz.cols + 0.5) * g.cell, clientY: g.bed.y + (Math.floor(blocked / s.pz.cols) + 0.5) * g.cell });
  h.els.stage.fire("pointerup", {});
  // Nhấc lại, gợi ý, phím tắt.
  h.els.hint.fire("click"); h.tick(16);
  assert.ok(h.els.toast.textContent.length > 0, "gợi ý có lời nhắc");
  h.key("ArrowDown"); h.key("ArrowRight"); h.key("Enter"); h.key("r"); h.key("z");
  playTripByDrag(h, false);
  h.run(1.6);

  // Tạm dừng khi rời tab: đồng hồ không chạy.
  waitIdle(h);
  const c0 = h.ui.state().clock;
  h.document.hidden = true; for (const fn of h.listeners.visibilitychange) fn();
  h.run(2);
  assert.equal(h.ui.state().clock, c0, "rời tab thì đồng hồ dừng");
  h.document.hidden = false; for (const fn of h.listeners.visibilitychange) fn();
  h.els.mute.fire("click");
  assert.equal(h.els.mute.attrs["aria-pressed"], "true");

  // Bấm bừa nhiều ván cho tới hết giờ.
  let games = 0;
  for (let k = 0; k < 9000 && games < 2; k++) {
    randomMess(h, 1, h.view.w, h.view.h);
    if (h.ui.state().over) { h.run(1.5); if (!h.els.over.hidden) { games++; assert.match(h.els["over-stats"].textContent, /Giao \d+ chuyến/); h.els.again.fire("click"); } }
  }
  assert.ok(games >= 1, "bấm bừa rồi cũng hết giờ và hiện màn tổng kết");
  assert.ok(Object.keys(h.store).some((k) => k.includes("thung-xe-5-gio")), "lưu kỷ lục");

  // Điện thoại 320 px và màn nằm ngang: đổi cỡ giữa ván, kéo thả vẫn trúng, không lỗi vẽ.
  for (const [w, ht] of [[320, 460], [800, 300], [320, 560]]) {
    h.resize(w, ht);
    h.tick(16);
    assert.equal(h.els.stage.width, w * 2);
    const geo = h.ui.geom();
    assert.ok(geo.cell >= 24, "ô đủ to để chạm (" + w + "×" + ht + ": " + geo.cell.toFixed(1) + " px)");
    assert.ok(geo.slots.every((r) => r.w >= 40 && r.h >= 40), "ô phiếu giao đủ to để chạm");
    if (h.ui.state().over) { h.run(1.5); h.els.again.fire("click"); }
    playTripByDrag(h, true);
    h.run(1.6);
    randomMess(h, 300, w, ht);
  }

  // Thong thả: không tính giờ, Kết ca hiện tổng kết.
  if (h.els.over.hidden) { h.els.quit.fire("click"); h.run(1.6); }
  assert.equal(h.els.over.hidden, false);
  h.els.menu.fire("click");
  assert.equal(h.els.title.hidden, false);
  h.els.zen.fire("click");
  h.run(0.5);
  assert.equal(h.els.clock.textContent, "—");
  playTripByDrag(h, false);
  h.run(5);
  assert.equal(h.ui.state().over, false, "thong thả không hết giờ");
  h.els.quit.fire("click"); h.run(0.5);
  assert.equal(h.els.over.hidden, false);
  assert.match(h.els["over-best"].textContent, /Kỷ lục/);
  return games;
}

// Bản nhiều tệp.
const html = read("index.html");
assert.match(html, /<title>Thùng Xe 5 Giờ<\/title>/);
assert.match(html, /<meta name="dotgame:tag" content="Xếp đồ">/);
assert.match(html, /href="\.\.\/\.\.\/"/);
assert.match(html, /game\.js\?v=\d+/); assert.match(html, /ui\.js\?v=\d+/); assert.match(html, /style\.css\?v=\d+/);
const a = boot(html, [read("game.js"), read("ui.js")], "index.html");
const gamesA = suite(a, "index.html");

// Bản một tệp: phải đúng là bản dựng mới nhất, không gọi tệp ngoài, và chơi được.
const single = read("choi-ngay.html");
assert.equal(single, build(), "choi-ngay.html cũ, hãy chạy: node build-choi-ngay.js");
assert.doesNotMatch(single, /<script[^>]+src=/, "không tải script ngoài");
assert.doesNotMatch(single, /<link[^>]+stylesheet/, "không tải css ngoài");
assert.match(single, /<title>Thùng Xe 5 Giờ<\/title>/);
const inline = [...single.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map((m) => m[1]);
assert.equal(inline.length, 2);
const b = boot(single, inline, "choi-ngay.html");
const gamesB = suite(b, "choi-ngay.html");

console.log("Giao diện: " + (gamesA + gamesB) + " ván bấm bừa, " + (a.draws() + b.draws()) + " lệnh vẽ, kéo thả và phím chạy đúng ở 390×520, 320×460, 800×300, 320×560, cả bản một tệp. Không lỗi.");
